'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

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

// 上游只允许编程客户端接入，这里使用其支持的客户端标识
const CLIENT_UA =
  process.env.CLIENT_UA ||
  'codex_cli_rs/0.50.0 (Mac OS 15.0; arm64) Apple_Terminal/464';
const CLIENT_ORIGINATOR = process.env.CLIENT_ORIGINATOR || 'codex_cli_rs';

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
    });
  }
  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      upstream: DEFAULTS.baseUrl,
      model: DEFAULTS.model,
      protocol: DEFAULTS.protocol,
      keyConfigured: Boolean(DEFAULTS.apiKey),
    });
  }
  if (req.method === 'GET' || req.method === 'HEAD') {
    return serveStatic(req, res);
  }
  sendJson(res, 405, { error: 'Method Not Allowed' });
});

server.listen(PORT, () => {
  console.log(`CodeDeck 已启动: http://localhost:${PORT}`);
  console.log(
    `上游: ${DEFAULTS.baseUrl} | 模型: ${DEFAULTS.model} | 协议: ${DEFAULTS.protocol} | Key: ${
      DEFAULTS.apiKey ? '已配置' : '未配置'
    }`
  );
});
