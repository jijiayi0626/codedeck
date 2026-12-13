'use strict';

/* ---------------- 常量 ---------------- */

const LS = {
  settings: 'codedeck.settings',
  files: 'codedeck.files',
  current: 'codedeck.current',
  tabs: 'codedeck.tabs',
  messages: 'codedeck.messages',
  theme: 'codedeck.theme',
  project: 'codedeck.project',
};

const DEFAULT_SYSTEM = [
  '你是一名资深软件工程师，正在和用户一起编辑一个前端小项目。',
  '规则：',
  '1. 使用中文回答，代码注释也用中文。',
  '2. 修改代码时，直接给出该文件的完整内容，放在带语言标记的代码块里。',
  '3. 先给代码，再用一两句话说明改动点，不要长篇解释。',
].join('\n');

const DEFAULT_FILES = {
  'index.html': `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>待办清单</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <main class="app">
    <h1>待办清单</h1>
    <form id="todoForm">
      <input id="todoInput" placeholder="添加一件事…" autocomplete="off" />
      <button type="submit">添加</button>
    </form>
    <ul id="todoList"></ul>
  </main>
  <script src="app.js"></script>
</body>
</html>
`,
  'styles.css': `* { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #f5f6f8;
  color: #1f2430;
  font-family: system-ui, sans-serif;
}

.app {
  width: min(480px, 90vw);
  padding: 28px;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 32px rgba(20, 30, 60, 0.12);
}

h1 { margin: 0 0 18px; font-size: 22px; }

form { display: flex; gap: 8px; margin-bottom: 16px; }

input {
  flex: 1;
  padding: 10px 12px;
  border: 1px solid #dfe3ea;
  border-radius: 9px;
  font: inherit;
  outline: none;
}

input:focus { border-color: #6f8cff; }

button {
  padding: 10px 16px;
  border: 0;
  border-radius: 9px;
  background: #4d6bfe;
  color: #fff;
  font: inherit;
  cursor: pointer;
}

ul { margin: 0; padding: 0; list-style: none; }

li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 4px;
  border-bottom: 1px solid #eef1f6;
}

li.done span { color: #9aa3b5; text-decoration: line-through; }

li button {
  padding: 4px 10px;
  background: transparent;
  color: #d9534f;
}
`,
  'app.js': `const form = document.getElementById('todoForm');
const input = document.getElementById('todoInput');
const list = document.getElementById('todoList');

let todos = [];

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos.push({ id: Date.now(), text: text, done: false });
  input.value = '';
  render();
});

function render() {
  list.innerHTML = '';
  for (const todo of todos) {
    const li = document.createElement('li');
    if (todo.done) li.classList.add('done');

    const span = document.createElement('span');
    span.textContent = todo.text;
    span.addEventListener('click', () => {
      todo.done = !todo.done;
      render();
    });

    const del = document.createElement('button');
    del.textContent = '删除';
    del.addEventListener('click', () => {
      todos = todos.filter((item) => item.id !== todo.id);
      render();
    });

    li.append(span, del);
    list.appendChild(li);
  }
}

render();
`,
};

const EXT_LANG = {
  html: 'html',
  htm: 'html',
  css: 'css',
  scss: 'css',
  less: 'css',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  json: 'json',
  md: 'markdown',
  py: 'python',
  sh: 'shell',
  bash: 'shell',
  txt: 'text',
};

const EXT_ICON = {
  json: 'file-json',
  css: 'palette',
  scss: 'palette',
  less: 'palette',
  html: 'file-code',
  htm: 'file-code',
  js: 'file-code',
  mjs: 'file-code',
  jsx: 'file-code',
  ts: 'file-code',
  tsx: 'file-code',
  py: 'file-code',
  sh: 'file-code',
  md: 'file-text',
};

/* ---------------- DOM ---------------- */

const $ = (id) => document.getElementById(id);
const el = {
  editor: $('editor'),
  tabbar: $('tabbar'),
  fileList: $('fileList'),
  fileFilter: $('fileFilter'),
  fileCount: $('fileCount'),
  cursorPos: $('cursorPos'),
  langLabel: $('langLabel'),
  saveState: $('saveState'),
  charCount: $('charCount'),
  previewWrap: $('previewWrap'),
  previewFrame: $('previewFrame'),
  previewBtn: $('previewBtn'),
  chatLog: $('chatLog'),
  chatEmpty: $('chatEmpty'),
  composer: $('composerInput'),
  sendBtn: $('sendBtn'),
  stopBtn: $('stopBtn'),
  attachFile: $('attachFile'),
  usageLabel: $('usageLabel'),
  modelChip: $('modelChip'),
  connStatus: $('connStatus'),
  connText: $('connText'),
  settingsDialog: $('settingsDialog'),
  settingsForm: $('settingsForm'),
  setProtocol: $('setProtocol'),
  setBaseUrl: $('setBaseUrl'),
  setApiKey: $('setApiKey'),
  setModel: $('setModel'),
  setSystem: $('setSystem'),
  modelOptions: $('modelOptions'),
  testConnBtn: $('testConnBtn'),
  testResult: $('testResult'),
  helpDialog: $('helpDialog'),
  toast: $('toast'),
  uploadInput: $('uploadInput'),
  projectNameBtn: $('projectNameBtn'),
  newFileBtn: $('newFileBtn'),
  uploadBtn: $('uploadBtn'),
  exportBtn: $('exportBtn'),
  renameFileBtn: $('renameFileBtn'),
  downloadFileBtn: $('downloadFileBtn'),
  deleteFileBtn: $('deleteFileBtn'),
};

const state = {
  files: {},
  current: '',
  openTabs: [],
  dirty: new Set(),
  messages: [],
  settings: {},
  server: { baseUrl: '', model: '', protocol: 'responses', hasApiKey: false },
  models: [],
  projectName: '我的项目',
  theme: 'dark',
  preview: false,
  sending: false,
  abort: null,
  lastUsage: null,
};

let cm = null;
let saveTimer = null;
let previewTimer = null;

/* ---------------- 工具 ---------------- */

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function refreshIcons() {
  if (!window.lucide) return;
  try {
    window.lucide.createIcons();
  } catch {
    /* 忽略图标刷新失败 */
  }
}

let toastTimer;
function toast(message) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1900);
}

function extOf(name) {
  return (String(name).split('.').pop() || '').toLowerCase();
}

function langOf(name) {
  return EXT_LANG[extOf(name)] || extOf(name) || 'text';
}

function modeOf(name) {
  const lang = langOf(name);
  if (lang === 'html') return 'htmlmixed';
  if (lang === 'markdown') return 'markdown';
  if (lang === 'python') return 'python';
  if (lang === 'shell') return 'shell';
  if (lang === 'json' || lang === 'javascript' || lang === 'typescript') return 'javascript';
  if (lang === 'css') return 'css';
  if (lang === 'text') return null;
  return 'javascript';
}

function iconFor(name) {
  return EXT_ICON[extOf(name)] || 'file-text';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制');
  } catch {
    toast('复制失败，请手动选择');
  }
}

/* ---------------- 主题 ---------------- */

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(LS.theme, JSON.stringify(theme));
  if (cm) cm.setOption('theme', theme === 'dark' ? 'dracula' : 'default');
}

/* ---------------- 文件与标签 ---------------- */

function persistFiles() {
  const ok = saveJSON(LS.files, state.files);
  saveJSON(LS.tabs, state.openTabs);
  saveJSON(LS.current, state.current);
  if (!ok) toast('本地存储失败，文件可能过大');
  state.dirty.clear();
  setSaveState(false);
  renderTabs();
}

function setSaveState(dirty) {
  el.saveState.textContent = dirty ? '未保存' : '已保存';
  el.saveState.className = dirty ? 'dirty' : 'saved';
}

function markDirty() {
  state.dirty.add(state.current);
  setSaveState(true);
  const tab = [...el.tabbar.querySelectorAll('.tab')].find((t) => t.dataset.name === state.current);
  if (tab && !tab.querySelector('.dirty-dot')) {
    const dot = document.createElement('span');
    dot.className = 'dirty-dot';
    tab.insertBefore(dot, tab.querySelector('.tab-name'));
  }
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persistFiles, 500);
}

function renderFiles() {
  const filter = el.fileFilter.value.trim().toLowerCase();
  const names = Object.keys(state.files).filter((n) => n.toLowerCase().includes(filter));
  el.fileList.innerHTML = '';

  if (!names.length) {
    const li = document.createElement('li');
    li.className = 'file-empty';
    li.textContent = filter ? '没有匹配的文件' : '还没有文件';
    el.fileList.appendChild(li);
    el.fileCount.textContent = '0 个文件';
    return;
  }

  for (const name of names) {
    const li = document.createElement('li');
    li.dataset.name = name;
    if (name === state.current) li.classList.add('active');

    const icon = document.createElement('span');
    icon.className = 'file-icon';
    icon.innerHTML = `<i data-lucide="${iconFor(name)}"></i>`;

    const label = document.createElement('span');
    label.className = 'file-name';
    label.textContent = name;

    const actions = document.createElement('span');
    actions.className = 'row-actions';
    for (const [action, iconName, title] of [
      ['rename', 'pencil', '重命名'],
      ['download', 'file-down', '下载'],
      ['delete', 'trash-2', '删除'],
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.action = action;
      btn.title = title;
      btn.innerHTML = `<i data-lucide="${iconName}"></i>`;
      actions.appendChild(btn);
    }

    li.append(icon, label, actions);
    el.fileList.appendChild(li);
  }

  el.fileCount.textContent = `${Object.keys(state.files).length} 个文件`;
  refreshIcons();
}

function renderTabs() {
  el.tabbar.innerHTML = '';
  for (const name of state.openTabs) {
    if (state.files[name] === undefined) continue;
    const tab = document.createElement('div');
    tab.className = 'tab' + (name === state.current ? ' active' : '');
    tab.dataset.name = name;
    tab.title = name;

    if (state.dirty.has(name)) {
      const dot = document.createElement('span');
      dot.className = 'dirty-dot';
      tab.appendChild(dot);
    }

    const label = document.createElement('span');
    label.className = 'tab-name';
    label.textContent = name;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'tab-close';
    close.dataset.action = 'close-tab';
    close.title = '关闭标签';
    close.innerHTML = '<i data-lucide="x"></i>';

    tab.append(label, close);
    el.tabbar.appendChild(tab);
  }
  refreshIcons();
}

function openFile(name) {
  if (state.files[name] === undefined) return;
  state.current = name;
  if (!state.openTabs.includes(name)) {
    state.openTabs.push(name);
    if (state.openTabs.length > 8) state.openTabs.shift();
  }
  cm.setValue(state.files[name]);
  cm.clearHistory();
  cm.setOption('mode', modeOf(name));
  cm.setCursor({ line: 0, ch: 0 });
  state.dirty.delete(name);
  setSaveState(false);
  renderTabs();
  renderFiles();
  updateStatus();
  schedulePreview(0);
  setTimeout(() => cm.refresh(), 10);
  saveJSON(LS.current, name);
  saveJSON(LS.tabs, state.openTabs);
}

function closeTab(name) {
  const index = state.openTabs.indexOf(name);
  if (index < 0) return;
  state.openTabs.splice(index, 1);
  if (state.current === name) {
    const next = state.openTabs[index] || state.openTabs[index - 1] || Object.keys(state.files)[0];
    if (next) openFile(next);
  }
  renderTabs();
  saveJSON(LS.tabs, state.openTabs);
}

function suggestFileName() {
  let name = 'untitled.js';
  let i = 1;
  while (state.files[name] !== undefined) name = `untitled-${i++}.js`;
  return name;
}

function newFile() {
  const input = window.prompt('新建文件名，例如 component.js', suggestFileName());
  if (input === null) return;
  const name = input.trim();
  if (!name) return;
  if (state.files[name] !== undefined) {
    toast('文件已存在');
    openFile(name);
    return;
  }
  state.files[name] = '';
  persistFiles();
  openFile(name);
  renderFiles();
  cm.focus();
}

function renameFile(name) {
  const target = name || state.current;
  const input = window.prompt('重命名文件', target);
  if (input === null) return;
  const next = input.trim();
  if (!next || next === target) return;
  if (state.files[next] !== undefined) {
    toast('同名文件已存在');
    return;
  }
  state.files[next] = state.files[target];
  delete state.files[target];
  state.openTabs = state.openTabs.map((n) => (n === target ? next : n));
  if (state.current === target) state.current = next;
  persistFiles();
  openFile(next);
  renderFiles();
}

function deleteFile(name) {
  const target = name || state.current;
  if (Object.keys(state.files).length <= 1) {
    toast('至少保留一个文件');
    return;
  }
  if (!window.confirm(`删除文件「${target}」？此操作不可撤销。`)) return;
  delete state.files[target];
  state.openTabs = state.openTabs.filter((n) => n !== target);
  if (state.current === target) state.current = Object.keys(state.files)[0];
  persistFiles();
  openFile(state.current);
  renderFiles();
}

function downloadFile(name) {
  const target = name || state.current;
  const content = state.files[target] ?? '';
  downloadBlob(new Blob([content], { type: 'text/plain;charset=utf-8' }), target);
}

async function exportZip() {
  if (!window.JSZip) {
    toast('压缩组件未加载');
    return;
  }
  const zip = new JSZip();
  for (const [name, content] of Object.entries(state.files)) zip.file(name, content);
  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `${(state.projectName || 'project').replace(/\s+/g, '-')}.zip`;
  downloadBlob(blob, filename);
  toast('项目已导出');
}

/* ---------------- 编辑器 ---------------- */

function initEditor() {
  cm = window.CodeMirror.fromTextArea(el.editor, {
    lineNumbers: true,
    mode: 'htmlmixed',
    theme: state.theme === 'dark' ? 'dracula' : 'default',
    indentUnit: 2,
    tabSize: 2,
    lineWrapping: false,
    autoCloseBrackets: true,
    matchBrackets: true,
    styleActiveLine: true,
    autofocus: false,
  });

  cm.on('change', (instance, change) => {
    if (change.origin === 'setValue') return;
    if (!state.current) return;
    state.files[state.current] = instance.getValue();
    markDirty();
    updateStatus();
    scheduleSave();
    schedulePreview();
  });

  cm.on('cursorActivity', updateCursor);
}

function updateCursor() {
  if (!cm) return;
  const pos = cm.getCursor();
  el.cursorPos.textContent = `行 ${pos.line + 1}, 列 ${pos.ch + 1}`;
}

function updateStatus() {
  if (!cm) return;
  el.charCount.textContent = `${cm.getValue().length} 字符`;
  el.langLabel.textContent = langOf(state.current).toUpperCase();
  updateCursor();
}

/* ---------------- 实时预览 ---------------- */

function togglePreview(force) {
  state.preview = force === undefined ? !state.preview : force;
  el.previewWrap.hidden = !state.preview;
  el.previewBtn.classList.toggle('active', state.preview);
  if (state.preview) {
    renderPreview();
  }
  setTimeout(() => cm && cm.refresh(), 30);
}

function schedulePreview(delay = 700) {
  if (!state.preview) return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(renderPreview, delay);
}

function resolveAsset(ref) {
  const clean = String(ref).split('?')[0].replace(/^\.?\//, '');
  return Object.prototype.hasOwnProperty.call(state.files, clean) ? state.files[clean] : null;
}

function renderPreview() {
  if (!state.preview) return;
  const html = state.files['index.html'];
  if (html === undefined) {
    el.previewFrame.srcdoc =
      '<!doctype html><body style="margin:0;display:grid;place-items:center;height:100vh;background:#f5f7fb;color:#6b7789;font-family:system-ui,sans-serif;font-size:13px">当前项目没有 index.html，无法预览</body>';
    return;
  }
  let doc = html;
  doc = doc.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*>/gi, (match, href) => {
    const css = resolveAsset(href);
    return css === null ? match : `<style>\n${css}\n</style>`;
  });
  doc = doc.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (match, src) => {
    const js = resolveAsset(src);
    return js === null ? match : `<script>\n${js}\n</script>`;
  });
  el.previewFrame.srcdoc = doc;
}

/* ---------------- Markdown 与代码块 ---------------- */

if (window.marked) {
  window.marked.use({ gfm: true, breaks: true });
}

function renderMarkdown(text) {
  const raw = window.marked ? window.marked.parse(String(text || '')) : escapeHtml(text);
  return window.DOMPurify ? window.DOMPurify.sanitize(raw) : raw;
}

function enhanceCodeBlocks(container) {
  container.querySelectorAll('pre').forEach((pre) => {
    if (pre.closest('.code-block')) return;
    const code = pre.querySelector('code');
    if (!code) return;

    const langMatch = [...code.classList].find((c) => c.startsWith('language-'));
    const lang = langMatch ? langMatch.slice(9) : 'code';

    if (window.hljs && lang !== 'code') {
      try {
        window.hljs.highlightElement(code);
      } catch {
        /* 忽略高亮失败 */
      }
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';

    const head = document.createElement('div');
    head.className = 'code-head';

    const label = document.createElement('span');
    label.textContent = lang;

    const actions = document.createElement('div');
    actions.className = 'code-actions';
    for (const [action, iconName, text] of [
      ['copy', 'copy', '复制'],
      ['apply', 'file-down', '写入文件'],
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-btn';
      btn.dataset.codeAction = action;
      btn.innerHTML = `<i data-lucide="${iconName}"></i>${text}`;
      actions.appendChild(btn);
    }

    head.append(label, actions);
    pre.replaceWith(wrapper);
    wrapper.append(head, pre);
  });
}

function targetFileForLang(lang) {
  const map = {
    html: 'html',
    css: 'css',
    js: 'js',
    javascript: 'js',
    ts: 'ts',
    typescript: 'ts',
    json: 'json',
    py: 'py',
    python: 'py',
    md: 'md',
    markdown: 'md',
    sh: 'sh',
    bash: 'sh',
  };
  const ext = map[(lang || '').toLowerCase()];
  if (!ext) return state.current;
  if (state.current.endsWith(`.${ext}`)) return state.current;
  return Object.keys(state.files).find((n) => n.endsWith(`.${ext}`)) || state.current;
}

function applyCode(code, lang) {
  const target = targetFileForLang(lang);
  const existing = state.files[target] ?? '';
  if (existing.trim() && !window.confirm(`用这段代码覆盖「${target}」的全部内容？`)) return;
  state.files[target] = code;
  if (target === state.current) {
    cm.setValue(code);
  } else {
    openFile(target);
    cm.setValue(code);
  }
  cm.setCursor({ line: Math.max(cm.lineCount() - 1, 0), ch: 0 });
  persistFiles();
  updateStatus();
  toast(`已写入 ${target}`);
}

/* ---------------- 对话渲染 ---------------- */

function nearBottom() {
  return el.chatLog.scrollHeight - el.chatLog.scrollTop - el.chatLog.clientHeight < 120;
}

function scrollToBottom(force) {
  if (force || nearBottom()) el.chatLog.scrollTop = el.chatLog.scrollHeight;
}

function usageText(usage) {
  if (!usage) return '';
  const input = usage.input_tokens ?? usage.input;
  const output = usage.output_tokens ?? usage.output;
  const total = usage.total_tokens ?? usage.total;
  const parts = [];
  if (input !== undefined) parts.push(`输入 ${input}`);
  if (output !== undefined) parts.push(`输出 ${output}`);
  if (total !== undefined) parts.push(`共 ${total}`);
  return parts.length ? `${parts.join(' · ')} tokens` : '';
}

function buildMessage(message, index, isLast) {
  const wrap = document.createElement('div');
  wrap.className = `message ${message.role}`;
  wrap.dataset.index = String(index);

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.innerHTML = `<i data-lucide="${message.role === 'user' ? 'user' : 'sparkles'}"></i>`;

  const main = document.createElement('div');
  main.className = 'message-main';

  const meta = document.createElement('div');
  meta.className = 'message-meta';
  const roleLabel = document.createElement('span');
  roleLabel.textContent = message.role === 'user' ? '你' : 'AI 助手';
  meta.appendChild(roleLabel);
  const usage = usageText(message.usage);
  if (usage) {
    const usageEl = document.createElement('span');
    usageEl.className = 'usage-text';
    usageEl.textContent = usage;
    meta.appendChild(usageEl);
  }

  const body = document.createElement('div');
  body.className = 'message-body';
  if (message.role === 'assistant') {
    body.classList.add('markdown');
    body.innerHTML = renderMarkdown(message.content);
    enhanceCodeBlocks(body);
  } else {
    body.textContent = message.content;
  }

  const actions = document.createElement('div');
  actions.className = 'message-actions';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'msg-btn';
  copyBtn.dataset.msgAction = 'copy';
  copyBtn.innerHTML = '<i data-lucide="copy"></i>复制';
  actions.appendChild(copyBtn);
  if (message.role === 'assistant' && isLast) {
    const regenBtn = document.createElement('button');
    regenBtn.type = 'button';
    regenBtn.className = 'msg-btn';
    regenBtn.dataset.msgAction = 'regenerate';
    regenBtn.innerHTML = '<i data-lucide="refresh-cw"></i>重新生成';
    actions.appendChild(regenBtn);
  }

  main.append(meta, body, actions);
  wrap.append(avatar, main);
  return wrap;
}

function renderMessages() {
  el.chatLog.querySelectorAll('.message, .chat-error').forEach((node) => node.remove());
  if (!state.messages.length) {
    el.chatEmpty.hidden = false;
    return;
  }
  el.chatEmpty.hidden = true;
  state.messages.forEach((message, index) => {
    el.chatLog.appendChild(buildMessage(message, index, index === state.messages.length - 1));
  });
  refreshIcons();
  scrollToBottom(false);
}

function appendStreamingMessage() {
  el.chatEmpty.hidden = true;
  const wrap = document.createElement('div');
  wrap.className = 'message assistant';

  const avatar = document.createElement('div');
  avatar.className = 'avatar';
  avatar.innerHTML = '<i data-lucide="sparkles"></i>';

  const main = document.createElement('div');
  main.className = 'message-main';

  const meta = document.createElement('div');
  meta.className = 'message-meta';
  meta.textContent = 'AI 助手';

  const body = document.createElement('div');
  body.className = 'message-body streaming';

  main.append(meta, body);
  wrap.append(avatar, main);
  el.chatLog.appendChild(wrap);
  refreshIcons(wrap);
  scrollToBottom(true);
  return wrap;
}

function appendChatError(message) {
  const div = document.createElement('div');
  div.className = 'chat-error';
  div.textContent = `请求失败：${message}`;
  el.chatLog.appendChild(div);
  scrollToBottom(true);
}

/* ---------------- 流式解析 ---------------- */

function handleSseBlock(block, handlers) {
  const dataLines = [];
  let hasData = false;
  for (const line of block.split('\n')) {
    if (line.startsWith('data:')) {
      hasData = true;
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (!hasData) {
    const raw = block.trim();
    if (!raw || raw.startsWith('event:') || raw.startsWith(':')) return;
    handlers.onDelta(block);
    return;
  }

  const data = dataLines.join('\n');
  if (data === '[DONE]') return 'done';

  let obj;
  try {
    obj = JSON.parse(data);
  } catch {
    handlers.onDelta(data);
    return;
  }

  if (obj.type) {
    switch (obj.type) {
      case 'response.output_text.delta':
        if (obj.delta) handlers.onDelta(obj.delta);
        return;
      case 'response.completed':
      case 'response.done': {
        const usage = obj.response?.usage;
        if (usage && handlers.onUsage) handlers.onUsage(usage);
        return 'done';
      }
      case 'response.failed':
      case 'error':
        return `error:${
          obj.response?.error?.message || obj.error?.message || obj.message || JSON.stringify(obj)
        }`;
      default:
        break;
    }
  }

  const delta = obj.choices?.[0]?.delta?.content;
  if (delta) handlers.onDelta(delta);
  if (obj.usage && handlers.onUsage) handlers.onUsage(obj.usage);
  if (obj.error) return `error:${obj.error.message || JSON.stringify(obj.error)}`;
}

async function consumeStream(res, handlers) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let errorMessage = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let index;
    while ((index = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, index);
      buffer = buffer.slice(index + 2);
      const result = handleSseBlock(block, handlers);
      if (typeof result === 'string' && result.startsWith('error:')) errorMessage = result.slice(6);
    }
  }

  if (buffer.trim()) {
    const result = handleSseBlock(buffer, handlers);
    if (typeof result === 'string' && result.startsWith('error:')) errorMessage = result.slice(6);
  }
  if (errorMessage) throw new Error(errorMessage);
}

function extractJsonText(data) {
  if (typeof data.output_text === 'string') return data.output_text;
  if (Array.isArray(data.output)) {
    return data.output
      .map((item) => (item.content || []).map((part) => part.text || '').join(''))
      .join('');
  }
  if (Array.isArray(data.choices)) {
    return data.choices.map((choice) => choice.message?.content || '').join('');
  }
  return JSON.stringify(data, null, 2);
}

async function readError(res) {
  const raw = await res.text();
  try {
    const data = JSON.parse(raw);
    const detail = data.error?.message || data.error || data.message;
    if (typeof detail === 'string') return detail;
    if (detail) return JSON.stringify(detail);
  } catch {
    /* 非 JSON 错误体 */
  }
  return raw || `HTTP ${res.status}`;
}

/* ---------------- 发送逻辑 ---------------- */

function effectiveSettings() {
  const saved = state.settings;
  const server = state.server;
  return {
    protocol: saved.protocol || server.protocol || 'responses',
    baseUrl: saved.baseUrl || server.baseUrl || '',
    model: saved.model || server.model || '',
    apiKey: saved.apiKey || '',
    system: saved.system || DEFAULT_SYSTEM,
  };
}

function fileContextBlock() {
  const name = state.current;
  const content = state.files[name] ?? '';
  const capped = content.length > 30000 ? `${content.slice(0, 30000)}\n/* 内容过长，已截断 */` : content;
  return `【当前文件：${name}】\n\`\`\`${langOf(name)}\n${capped}\n\`\`\`\n\n`;
}

function toggleSending(sending) {
  el.sendBtn.disabled = sending;
  el.stopBtn.hidden = !sending;
}

function resizeComposer() {
  el.composer.style.height = 'auto';
  el.composer.style.height = `${Math.min(el.composer.scrollHeight, 180)}px`;
}

function updateUsageLabel() {
  const usage = state.lastUsage;
  el.usageLabel.textContent = usage ? `上次用量：${usageText(usage)}` : '';
}

async function sendMessage(textArg, options = {}) {
  if (state.sending) return;
  const text = (textArg !== undefined ? textArg : el.composer.value).trim();
  if (!text) return;

  if (textArg === undefined) {
    el.composer.value = '';
    resizeComposer();
  }

  if (!options.regenerate) {
    state.messages.push({ role: 'user', content: text });
  }
  renderMessages();
  el.chatEmpty.hidden = true;
  scrollToBottom(true);

  const eff = effectiveSettings();
  const context = el.attachFile.checked ? fileContextBlock() : '';
  const history = state.messages.slice(-20).map((m) => ({ role: m.role, content: m.content }));
  if (history.length) {
    const last = history[history.length - 1];
    history[history.length - 1] = { role: 'user', content: context + last.content };
  }

  state.sending = true;
  toggleSending(true);
  const bubble = appendStreamingMessage();
  const body = bubble.querySelector('.message-body');
  const controller = new AbortController();
  state.abort = controller;

  let answer = '';
  let usage = null;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        protocol: eff.protocol,
        baseUrl: eff.baseUrl,
        apiKey: eff.apiKey,
        model: eff.model,
        system: eff.system,
        messages: history,
      }),
    });

    if (!res.ok) throw new Error(await readError(res));

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      answer = extractJsonText(data);
      body.textContent = answer;
      usage = data.usage || null;
    } else {
      await consumeStream(res, {
        onDelta(delta) {
          answer += delta;
          body.textContent = answer;
          scrollToBottom(false);
        },
        onUsage(nextUsage) {
          usage = nextUsage;
        },
      });
    }

    if (!answer.trim()) throw new Error('接口没有返回内容');

    bubble.remove();
    const message = { role: 'assistant', content: answer };
    if (usage) message.usage = usage;
    state.messages.push(message);
    state.lastUsage = usage || state.lastUsage;
    persistMessages();
    updateUsageLabel();
    renderMessages();
    scrollToBottom(true);
  } catch (err) {
    bubble.remove();
    if (err.name === 'AbortError') {
      if (answer.trim()) {
        state.messages.push({ role: 'assistant', content: answer });
        persistMessages();
        renderMessages();
        toast('已停止生成');
      } else if (state.messages.length && state.messages[state.messages.length - 1].role === 'user' && !options.regenerate) {
        state.messages.pop();
        renderMessages();
      } else {
        renderMessages();
      }
    } else {
      appendChatError(err.message || String(err));
      if (textArg === undefined) {
        el.composer.value = text;
        resizeComposer();
      }
    }
  } finally {
    state.sending = false;
    state.abort = null;
    toggleSending(false);
  }
}

function regenerate() {
  if (state.sending) return;
  const last = state.messages[state.messages.length - 1];
  if (!last || last.role !== 'assistant') return;
  state.messages.pop();
  const lastUser = [...state.messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return;
  renderMessages();
  sendMessage(lastUser.content, { regenerate: true });
}

function persistMessages() {
  if (!saveJSON(LS.messages, state.messages.slice(-40))) {
    toast('对话记录过大，未能保存');
  }
}

/* ---------------- 模型与状态 ---------------- */

function setModels(data) {
  const list = Array.isArray(data) ? data : data.data || [];
  state.models = list.map((item) =>
    typeof item === 'string' ? { id: item, label: item } : { id: item.id, label: item.display_name || item.id }
  );
  el.modelOptions.innerHTML = state.models
    .map((model) => `<option value="${escapeHtml(model.id)}">${escapeHtml(model.label)}</option>`)
    .join('');
}

async function loadModels() {
  try {
    const res = await fetch('/api/models');
    if (!res.ok) return;
    setModels(await res.json());
    updateModelChip();
  } catch {
    /* 忽略 */
  }
}

async function loadServerConfig() {
  try {
    const res = await fetch('/api/config');
    if (res.ok) state.server = await res.json();
  } catch {
    /* 使用本地设置 */
  }
  updateModelChip();
}

function updateModelChip() {
  el.modelChip.textContent = effectiveSettings().model || '未设置模型';
}

async function loadHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    const ok = Boolean(data.keyConfigured) || Boolean(state.settings.apiKey);
    el.connStatus.className = `status-pill ${ok ? 'ok' : 'warn'}`;
    el.connText.textContent = ok ? '接口就绪' : '未配置 Key';
  } catch {
    el.connStatus.className = 'status-pill error';
    el.connText.textContent = '服务未连接';
  }
}

/* ---------------- 设置 ---------------- */

function openSettings() {
  const saved = state.settings;
  el.setProtocol.value = saved.protocol || state.server.protocol || 'responses';
  el.setBaseUrl.value = saved.baseUrl || state.server.baseUrl || '';
  el.setApiKey.value = saved.apiKey || '';
  el.setModel.value = saved.model || state.server.model || '';
  el.setSystem.value = saved.system || '';
  el.testResult.textContent = '';
  el.testResult.className = 'test-result';
  el.settingsDialog.showModal();
}

async function testConnection() {
  el.testConnBtn.disabled = true;
  el.testResult.textContent = '正在测试…';
  el.testResult.className = 'test-result';
  try {
    const res = await fetch('/api/models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        baseUrl: el.setBaseUrl.value.trim(),
        apiKey: el.setApiKey.value.trim(),
      }),
    });
    const raw = await res.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
    if (!res.ok) {
      const detail = data?.error?.message || data?.error || raw || `HTTP ${res.status}`;
      throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    setModels(data || {});
    const names = state.models.map((m) => m.id).join('、') || '未返回模型';
    el.testResult.textContent = `连接成功，可用模型：${names}`;
    el.testResult.className = 'test-result ok';
    updateModelChip();
  } catch (err) {
    el.testResult.textContent = `连接失败：${err.message || err}`;
    el.testResult.className = 'test-result error';
  } finally {
    el.testConnBtn.disabled = false;
  }
}

/* ---------------- 初始化 ---------------- */

function init() {
  state.files = loadJSON(LS.files, null) || JSON.parse(JSON.stringify(DEFAULT_FILES));
  if (!Object.keys(state.files).length) state.files = JSON.parse(JSON.stringify(DEFAULT_FILES));

  const savedTabs = loadJSON(LS.tabs, []);
  state.openTabs = Array.isArray(savedTabs) ? savedTabs.filter((n) => state.files[n] !== undefined) : [];
  if (!state.openTabs.length) state.openTabs = [Object.keys(state.files)[0]];

  state.current = loadJSON(LS.current, '');
  if (state.files[state.current] === undefined) state.current = state.openTabs[0];

  state.messages = loadJSON(LS.messages, []) || [];
  state.settings = Object.assign(
    { protocol: '', baseUrl: '', apiKey: '', model: '', system: '' },
    loadJSON(LS.settings, {})
  );
  state.projectName = loadJSON(LS.project, '我的项目') || '我的项目';
  state.theme = loadJSON(LS.theme, 'dark') === 'light' ? 'light' : 'dark';

  el.projectNameBtn.textContent = state.projectName;
  applyTheme(state.theme);
  initEditor();
  openFile(state.current);
  renderMessages();
  resizeComposer();
  refreshIcons();

  loadHealth();
  loadModels();
  loadServerConfig();
}

/* ---------------- 事件绑定 ---------------- */

// 文件
el.newFileBtn.addEventListener('click', newFile);
el.uploadBtn.addEventListener('click', () => el.uploadInput.click());
el.exportBtn.addEventListener('click', exportZip);
$('exportBtn2').addEventListener('click', exportZip);
el.renameFileBtn.addEventListener('click', () => renameFile());
el.downloadFileBtn.addEventListener('click', () => downloadFile());
el.deleteFileBtn.addEventListener('click', () => deleteFile());
el.fileFilter.addEventListener('input', renderFiles);

el.fileList.addEventListener('click', (event) => {
  const li = event.target.closest('li[data-name]');
  if (!li) return;
  const name = li.dataset.name;
  const actionBtn = event.target.closest('[data-action]');
  if (actionBtn) {
    event.stopPropagation();
    const action = actionBtn.dataset.action;
    if (action === 'rename') renameFile(name);
    if (action === 'download') downloadFile(name);
    if (action === 'delete') deleteFile(name);
    return;
  }
  openFile(name);
});

el.tabbar.addEventListener('click', (event) => {
  const tab = event.target.closest('.tab');
  if (!tab) return;
  const name = tab.dataset.name;
  if (event.target.closest('[data-action="close-tab"]')) {
    event.stopPropagation();
    closeTab(name);
    return;
  }
  openFile(name);
});

el.uploadInput.addEventListener('change', async () => {
  const files = [...el.uploadInput.files];
  el.uploadInput.value = '';
  let first = null;
  for (const file of files) {
    if (file.size > 2 * 1024 * 1024) {
      toast(`${file.name} 超过 2MB，已跳过`);
      continue;
    }
    state.files[file.name] = await file.text();
    if (!first) first = file.name;
  }
  if (!first) return;
  persistFiles();
  openFile(first);
  renderFiles();
  toast(`已导入 ${files.length} 个文件`);
});

// 预览
el.previewBtn.addEventListener('click', () => togglePreview());
$('closePreviewBtn').addEventListener('click', () => togglePreview(false));
$('refreshPreviewBtn').addEventListener('click', renderPreview);

// 主题与弹窗
$('themeBtn').addEventListener('click', () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
});
$('settingsBtn').addEventListener('click', openSettings);
$('helpBtn').addEventListener('click', () => el.helpDialog.showModal());
$('closeHelpBtn').addEventListener('click', () => el.helpDialog.close());
el.testConnBtn.addEventListener('click', testConnection);

el.settingsForm.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
    event.preventDefault();
    el.settingsDialog.close('save');
  }
});

el.settingsDialog.addEventListener('close', () => {
  if (el.settingsDialog.returnValue !== 'save') return;
  state.settings = {
    protocol: el.setProtocol.value,
    baseUrl: el.setBaseUrl.value.trim(),
    apiKey: el.setApiKey.value.trim(),
    model: el.setModel.value.trim(),
    system: el.setSystem.value,
  };
  saveJSON(LS.settings, state.settings);
  updateModelChip();
  loadHealth();
  toast('设置已保存');
});

el.projectNameBtn.addEventListener('click', () => {
  const input = window.prompt('项目名称', state.projectName);
  if (input === null) return;
  const name = input.trim() || '我的项目';
  state.projectName = name;
  el.projectNameBtn.textContent = name;
  localStorage.setItem(LS.project, JSON.stringify(name));
  document.title = `${name} · CodeDeck`;
});

// 对话
el.sendBtn.addEventListener('click', () => sendMessage());
el.stopBtn.addEventListener('click', () => {
  if (state.abort) state.abort.abort();
});

el.composer.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    sendMessage();
  }
});

el.composer.addEventListener('input', resizeComposer);

document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    persistFiles();
    toast('已保存');
  }
});

document.querySelectorAll('.suggestion').forEach((button) => {
  button.addEventListener('click', () => {
    el.composer.value = button.dataset.prompt || '';
    resizeComposer();
    el.composer.focus();
  });
});

$('clearChatBtn').addEventListener('click', () => {
  if (!state.messages.length) return;
  if (!window.confirm('清空当前对话？')) return;
  state.messages = [];
  persistMessages();
  renderMessages();
  state.lastUsage = null;
  updateUsageLabel();
});

// 对话区操作（代码块、复制、重新生成）
el.chatLog.addEventListener('click', async (event) => {
  const codeBtn = event.target.closest('[data-code-action]');
  if (codeBtn) {
    const block = codeBtn.closest('.code-block');
    const code = block?.querySelector('code')?.textContent ?? '';
    const lang = block?.querySelector('.code-head span')?.textContent ?? 'code';
    if (codeBtn.dataset.codeAction === 'copy') await copyText(code);
    if (codeBtn.dataset.codeAction === 'apply') applyCode(code, lang);
    return;
  }

  const msgBtn = event.target.closest('[data-msg-action]');
  if (!msgBtn) return;
  const wrap = msgBtn.closest('.message');
  const index = Number(wrap?.dataset.index);
  const message = state.messages[index];
  if (!message) return;
  if (msgBtn.dataset.msgAction === 'copy') {
    await copyText(message.content);
  }
  if (msgBtn.dataset.msgAction === 'regenerate') {
    regenerate();
  }
});

window.addEventListener('resize', () => cm && cm.refresh());

init();
