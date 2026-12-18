'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

let WebSocketServer = null;
try {
  ({ WebSocketServer } = require('ws'));
} catch {
  /* 未安装 ws 时 SSH 网关不启用 */
}
let ssh2 = null;
try {
  ssh2 = require('ssh2');
} catch {
  /* 未安装 ssh2 时 SSH 网关不启用 */
}

// ---------- 极简 .env 加载 ----------
(function loadEnv() {
  const file = path.join(__dirname, '.env');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
})();

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const DEFAULTS = {
  baseUrl: (process.env.API_BASE_URL || 'https://api.xingchiapi.com').replace(/\/+$/, ''),
  apiKey: process.env.API_KEY || '',
  model: process.env.API_MODEL || 'gpt-6.3-astra',
  protocol: process.env.API_PROTOCOL === 'chat' ? 'chat' : 'responses',
};

// 上游只允许最新官方编程客户端接入，这里使用其支持的客户端标识
const CLIENT_UA =
  process.env.CLIENT_UA ||
  'codex_cli_rs/1.0.0 (Mac OS 15.0; arm64) Apple_Terminal/464';
const CLIENT_ORIGINATOR = process.env.CLIENT_ORIGINATOR || 'codex_cli_rs';

// 上游要求编程 Agent 会话携带工具定义，否则会拒绝纯文本问答
const AGENT_TOOLS = [
  {
    type: 'function',
    name: 'shell',
    description: 'Runs a shell command and returns its output.',
    strict: false,
    parameters: {
      type: 'object',
      properties: {
        command: { type: 'array', items: { type: 'string' } },
        workdir: { type: 'string' },
        timeout_ms: { type: 'number' },
      },
      required: ['command'],
      additionalProperties: false,
    },
  },
  {
    type: 'function',
    name: 'apply_patch',
    description: 'Applies a patch to files.',
    strict: false,
    parameters: {
      type: 'object',
      properties: { input: { type: 'string' } },
      required: ['input'],
      additionalProperties: false,
    },
  },
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req, limit = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function normalizeBase(input) {
  const base = String(input || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(base)) throw new Error('Base URL 需以 http:// 或 https:// 开头');
  return base;
}

function endpoint(input, suffix) {
  const base = normalizeBase(input);
  if (/\/(responses|chat\/completions|models)$/i.test(base)) {
    return base.replace(/\/(responses|chat\/completions|models)$/i, `/${suffix}`);
  }
  return /\/v1$/i.test(base) ? `${base}/${suffix}` : `${base}/v1/${suffix}`;
}

function upstreamHeaders(apiKey, accept) {
  return {
    'Content-Type': 'application/json',
    Accept: accept || 'application/json',
    Authorization: `Bearer ${apiKey}`,
    'User-Agent': CLIENT_UA,
    originator: CLIENT_ORIGINATOR,
    session_id: require('crypto').randomUUID(),
  };
}

function buildResponsesBody({ model, messages, system }) {
  const list = Array.isArray(messages) ? messages : [];
  return {
    model,
    instructions: system || 'You are a helpful coding assistant.',
    input: list.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: [
        {
          type: m.role === 'assistant' ? 'output_text' : 'input_text',
          text: String(m.content ?? ''),
        },
      ],
    })),
    tools: AGENT_TOOLS,
    tool_choice: 'auto',
    parallel_tool_calls: false,
    store: false,
    stream: true,
  };
}

function buildChatBody({ model, messages, system }) {
  const list = Array.isArray(messages) ? messages : [];
  const msgs = list.map((m) => ({ role: m.role, content: String(m.content ?? '') }));
  if (system) msgs.unshift({ role: 'system', content: system });
  return { model, messages: msgs, stream: true };
}

async function handleChat(req, res) {
  let payload;
  try {
    payload = JSON.parse(await readBody(req));
  } catch (err) {
    return sendJson(res, 400, { error: `无法解析请求: ${err.message}` });
  }

  try {
    const protocol = payload.protocol === 'chat' ? 'chat' : 'responses';
    const apiKey = String(payload.apiKey || DEFAULTS.apiKey || '').trim();
    if (!apiKey) {
      return sendJson(res, 400, { error: '未配置 API Key：请在设置里填写，或写入 .env 的 API_KEY' });
    }
    const model = String(payload.model || DEFAULTS.model).trim();
    const system = String(payload.system || '').trim();
    const input = {
      model,
      messages: payload.messages,
      system,
    };
    const url = endpoint(payload.baseUrl || DEFAULTS.baseUrl, protocol === 'chat' ? 'chat/completions' : 'responses');
    const body = protocol === 'chat' ? buildChatBody(input) : buildResponsesBody(input);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10 * 60 * 1000);
    res.on('close', () => {
      clearTimeout(timer);
      controller.abort();
    });

    const upstream = await fetch(url, {
      method: 'POST',
      headers: upstreamHeaders(apiKey, 'text/event-stream'),
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
      Connection: 'keep-alive',
    });

    if (!upstream.body) {
      res.end();
      return;
    }
    const reader = upstream.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
    clearTimeout(timer);
    res.end();
  } catch (err) {
    if (res.headersSent) {
      res.end();
      return;
    }
    sendJson(res, 502, { error: `请求上游接口失败: ${err.message}` });
  }
}

async function handleModels(req, res) {
  let overrides = {};
  if (req.method === 'POST') {
    try {
      overrides = JSON.parse(await readBody(req, 64 * 1024));
    } catch {
      overrides = {};
    }
  }
  const apiKey = String(overrides.apiKey || DEFAULTS.apiKey || '').trim();
  if (!apiKey) {
    return sendJson(res, 400, { error: '未配置 API Key' });
  }
  try {
    const url = endpoint(overrides.baseUrl || DEFAULTS.baseUrl, 'models');
    const upstream = await fetch(url, {
      headers: { ...upstreamHeaders(apiKey), 'Content-Type': 'application/json' },
    });
    const text = await upstream.text();
    res.writeHead(upstream.status, {
      'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(text);
  } catch (err) {
    sendJson(res, 502, { error: `获取模型列表失败: ${err.message}` });
  }
}

function serveStatic(req, res) {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    return sendJson(res, 400, { error: 'Bad Request' });
  }
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== PUBLIC_DIR) {
    return sendJson(res, 403, { error: 'Forbidden' });
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const cache = filePath.includes(`${path.sep}vendor${path.sep}`)
      ? 'public, max-age=86400'
      : 'no-store';
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': cache,
    });
    res.end(data);
  });
}

/* ---------------- SSH 网关 ---------------- */

const SSH_TOKEN = String(process.env.SSH_TOKEN || '');
const SSH_ENABLED = Boolean(WebSocketServer && ssh2);

function wsSend(ws, payload) {
  if (ws.readyState === 1) ws.send(JSON.stringify(payload));
}

function setupSshGateway(server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    let pathname = '';
    try {
      pathname = new URL(req.url || '/', 'http://localhost').pathname;
    } catch {
      pathname = '';
    }
    if (pathname !== '/ws/ssh') {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
  });

  wss.on('connection', (ws) => {
    let conn = null;
    let shell = null;
    let password = '';

    const cleanup = () => {
      try {
        if (shell) shell.end();
      } catch {
        /* 忽略 */
      }
      try {
        if (conn) conn.end();
      } catch {
        /* 忽略 */
      }
      shell = null;
      conn = null;
    };

    const fail = (message) => {
      wsSend(ws, { type: 'error', message });
      cleanup();
    };

    ws.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      if (msg.type === 'connect') {
        if (conn) return;
        if (SSH_TOKEN && String(msg.token || '') !== SSH_TOKEN) return fail('网关口令不正确');

        const host = String(msg.host || '').trim();
        const username = String(msg.username || '').trim();
        if (!host || !username) return fail('请填写主机地址和用户名');
        if (!/^[\w.\-:[\]]+$/.test(host)) return fail('主机地址格式不正确');

        wsSend(ws, { type: 'status', message: `正在连接 ${username}@${host}…` });

        password = String(msg.password || '');
        conn = new ssh2.Client();

        conn.on('ready', () => {
          conn.shell(
            { term: 'xterm-256color', cols: Number(msg.cols) || 100, rows: Number(msg.rows) || 30 },
            (err, stream) => {
              if (err) return fail(`打开 Shell 失败：${err.message}`);
              shell = stream;
              wsSend(ws, { type: 'ready' });
              stream.on('data', (chunk) => wsSend(ws, { type: 'data', data: chunk.toString('utf8') }));
              stream.stderr.on('data', (chunk) => wsSend(ws, { type: 'data', data: chunk.toString('utf8') }));
              stream.on('close', () => {
                wsSend(ws, { type: 'close', message: '会话已结束' });
                cleanup();
                try {
                  ws.close();
                } catch {
                  /* 忽略 */
                }
              });
            }
          );
        });

        conn.on('keyboard-interactive', (name, instructions, lang, prompts, finish) => {
          finish(prompts.map(() => password));
        });

        conn.on('error', (err) => fail(`SSH 连接失败：${err.message}`));
        conn.on('close', () => {
          wsSend(ws, { type: 'close', message: '连接已断开' });
          shell = null;
          conn = null;
        });

        const options = {
          host,
          port: Number(msg.port) || 22,
          username,
          readyTimeout: 20000,
          keepaliveInterval: 15000,
        };
        if (msg.privateKey) {
          options.privateKey = String(msg.privateKey);
          if (msg.passphrase) options.passphrase = String(msg.passphrase);
        } else {
          if (!password) return fail('请填写密码或私钥');
          options.password = password;
          options.tryKeyboard = true;
        }

        try {
          conn.connect(options);
        } catch (err) {
          fail(`SSH 连接失败：${err.message}`);
        }
        return;
      }

      if (msg.type === 'data' && shell) shell.write(String(msg.data || ''));
      if (msg.type === 'resize' && shell) {
        try {
          shell.setWindow(Number(msg.rows) || 30, Number(msg.cols) || 100);
        } catch {
          /* 忽略 */
        }
      }
      if (msg.type === 'disconnect') {
        cleanup();
        wsSend(ws, { type: 'close', message: '已主动断开' });
      }
    });

    ws.on('close', cleanup);
    ws.on('error', cleanup);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'POST' && urlPath === '/api/chat') {
    return handleChat(req, res);
  }
  if ((req.method === 'GET' || req.method === 'POST') && urlPath === '/api/models') {
    return handleModels(req, res);
  }
  if (req.method === 'GET' && urlPath === '/api/config') {
    return sendJson(res, 200, {
      baseUrl: DEFAULTS.baseUrl,
      model: DEFAULTS.model,
      protocol: DEFAULTS.protocol,
      hasApiKey: Boolean(DEFAULTS.apiKey),
      ssh: SSH_ENABLED,
      sshGateway: SSH_ENABLED ? '/ws/ssh' : '',
      sshTokenRequired: Boolean(SSH_TOKEN),
    });
  }
  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      upstream: DEFAULTS.baseUrl,
      model: DEFAULTS.model,
      protocol: DEFAULTS.protocol,
      keyConfigured: Boolean(DEFAULTS.apiKey),
      ssh: SSH_ENABLED,
    });
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    return serveStatic(req, res);
  }
  sendJson(res, 405, { error: 'Method Not Allowed' });
});

if (SSH_ENABLED) setupSshGateway(server);

server.listen(PORT, () => {
  console.log(`CodeDeck 已启动: http://localhost:${PORT}`);
  console.log(
    `上游: ${DEFAULTS.baseUrl} | 模型: ${DEFAULTS.model} | 协议: ${DEFAULTS.protocol} | Key: ${
      DEFAULTS.apiKey ? '已配置' : '未配置'
    }`
  );
  console.log(`SSH 网关: ${SSH_ENABLED ? '已启用 /ws/ssh' : '未启用（缺少 ws 或 ssh2）'}`);
});
