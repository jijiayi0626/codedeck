const DEFAULT_BASE = 'https://api.xingchiapi.com';
const DEFAULT_MODEL = 'gpt-6.3-astra';
const DEFAULT_UA = 'codex_cli_rs/1.0.0 (Mac OS 15.0; arm64) Apple_Terminal/464';
const DEFAULT_ORIGINATOR = 'codex_cli_rs';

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

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function config(env) {
  return {
    baseUrl: (env.API_BASE_URL || DEFAULT_BASE).replace(/\/+$/, ''),
    apiKey: env.API_KEY || '',
    model: env.API_MODEL || DEFAULT_MODEL,
    protocol: env.API_PROTOCOL === 'chat' ? 'chat' : 'responses',
    clientUa: env.CLIENT_UA || DEFAULT_UA,
    originator: env.CLIENT_ORIGINATOR || DEFAULT_ORIGINATOR,
  };
}

function endpoint(baseInput, suffix) {
  const base = String(baseInput || '').trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(base)) throw new Error('Base URL 需以 http:// 或 https:// 开头');
  if (/\/(responses|chat\/completions|models)$/i.test(base)) {
    return base.replace(/\/(responses|chat\/completions|models)$/i, `/${suffix}`);
  }
  return /\/v1$/i.test(base) ? `${base}/${suffix}` : `${base}/v1/${suffix}`;
}

function upstreamHeaders(cfg, accept) {
  return {
    'Content-Type': 'application/json',
    Accept: accept || 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
    'User-Agent': cfg.clientUa,
    originator: cfg.originator,
    session_id: crypto.randomUUID(),
  };
}

function responsesBody(cfg, { model, messages, system }) {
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

function chatBody(cfg, { model, messages, system }) {
  const list = Array.isArray(messages) ? messages : [];
  const msgs = list.map((m) => ({ role: m.role, content: String(m.content ?? '') }));
  if (system) msgs.unshift({ role: 'system', content: system });
  return { model, messages: msgs, stream: true };
}

async function handleChat(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch (err) {
    return json({ error: `无法解析请求: ${err.message}` }, 400);
  }

  const cfg = config(env);
  const apiKey = String(payload.apiKey || cfg.apiKey || '').trim();
  if (!apiKey) return json({ error: '未配置 API Key：请在页面设置里填写，或配置 Worker Secret' }, 400);

  const protocol = payload.protocol === 'chat' ? 'chat' : 'responses';
  const model = String(payload.model || cfg.model).trim();
  const system = String(payload.system || '').trim();
  const input = { model, messages: payload.messages, system };
  const body = protocol === 'chat' ? chatBody(cfg, input) : responsesBody(cfg, input);
  const url = endpoint(payload.baseUrl || cfg.baseUrl, protocol === 'chat' ? 'chat/completions' : 'responses');

  try {
    const upstream = await fetch(url, {
      method: 'POST',
      headers: upstreamHeaders({ ...cfg, apiKey }, 'text/event-stream'),
      body: JSON.stringify(body),
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (err) {
    return json({ error: `请求上游接口失败: ${err.message}` }, 502);
  }
}

async function handleModels(request, env) {
  const cfg = config(env);
  let overrides = {};
  if (request.method === 'POST') {
    try {
      overrides = await request.json();
    } catch {
      overrides = {};
    }
  }
  const apiKey = String(overrides.apiKey || cfg.apiKey || '').trim();
  if (!apiKey) return json({ error: '未配置 API Key' }, 400);

  try {
    const url = endpoint(overrides.baseUrl || cfg.baseUrl, 'models');
    const upstream = await fetch(url, { headers: upstreamHeaders({ ...cfg, apiKey }) });
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return json({ error: `获取模型列表失败: ${err.message}` }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/chat') {
      if (request.method !== 'POST') return json({ error: 'Method Not Allowed' }, 405);
      return handleChat(request, env);
    }
    if (path === '/api/models') {
      if (request.method !== 'GET' && request.method !== 'POST') {
        return json({ error: 'Method Not Allowed' }, 405);
      }
      return handleModels(request, env);
    }
    if (path === '/api/config') {
      const cfg = config(env);
      return json({
        baseUrl: cfg.baseUrl,
        model: cfg.model,
        protocol: cfg.protocol,
        hasApiKey: Boolean(cfg.apiKey),
        ssh: false,
        sshGateway: '',
      });
    }
    if (path === '/api/health') {
      const cfg = config(env);
      return json({
        ok: true,
        upstream: cfg.baseUrl,
        model: cfg.model,
        protocol: cfg.protocol,
        keyConfigured: Boolean(cfg.apiKey),
      });
    }

    return env.ASSETS.fetch(request);
  },
};
