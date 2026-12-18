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
  lang: 'codedeck.lang',
  ssh: 'codedeck.ssh',
};

const DEFAULT_SYSTEM = [
  '你是一名资深软件工程师，正在和用户一起编辑一个真实项目，支持任意编程语言（HTML/CSS/JS/TS、Python、Go、Rust、Java、C/C++、PHP、Ruby、SQL、Shell、Docker 等）。',
  '规则：',
  '1. 使用中文回答，代码注释也用中文。',
  '2. 修改代码时，直接给出该文件的完整内容，放在带语言标记的代码块里。',
  '3. 涉及多个文件时，在每个代码块前用一行「### 文件名」标注路径，例如 ### src/app.js，方便一键全部写入。',
  '4. 先给代码，再用一两句话说明改动点，不要长篇解释。',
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

const LANGS = [
  { id: 'text', label: '纯文本', ext: ['txt', 'log'], mode: null, icon: 'file-text' },
  { id: 'html', label: 'HTML', ext: ['html', 'htm'], mode: 'htmlmixed', icon: 'file-code' },
  { id: 'css', label: 'CSS', ext: ['css'], mode: 'css', icon: 'palette' },
  { id: 'scss', label: 'SCSS', ext: ['scss'], mode: 'css', icon: 'palette' },
  { id: 'less', label: 'Less', ext: ['less'], mode: 'css', icon: 'palette' },
  { id: 'sass', label: 'Sass', ext: ['sass'], mode: 'sass', icon: 'palette' },
  { id: 'javascript', label: 'JavaScript', ext: ['js', 'mjs', 'cjs', 'jsx'], mode: 'javascript', icon: 'file-code' },
  { id: 'typescript', label: 'TypeScript', ext: ['ts', 'tsx'], mode: { name: 'javascript', typescript: true }, icon: 'file-code' },
  { id: 'json', label: 'JSON', ext: ['json', 'webmanifest', 'map'], mode: { name: 'javascript', json: true }, icon: 'braces' },
  { id: 'markdown', label: 'Markdown', ext: ['md', 'markdown'], mode: 'markdown', icon: 'file-text' },
  { id: 'xml', label: 'XML / SVG', ext: ['xml', 'svg'], mode: 'xml', icon: 'code' },
  { id: 'yaml', label: 'YAML', ext: ['yml', 'yaml'], mode: 'yaml', icon: 'settings' },
  { id: 'toml', label: 'TOML', ext: ['toml'], mode: 'toml', icon: 'settings' },
  { id: 'ini', label: 'INI / Properties', ext: ['ini', 'conf', 'properties', 'env'], mode: 'properties', icon: 'settings' },
  { id: 'python', label: 'Python', ext: ['py', 'pyw'], mode: 'python', icon: 'file-code' },
  { id: 'shell', label: 'Shell', ext: ['sh', 'bash', 'zsh', 'fish'], mode: 'shell', icon: 'terminal' },
  { id: 'powershell', label: 'PowerShell', ext: ['ps1', 'psm1'], mode: 'powershell', icon: 'terminal' },
  { id: 'batch', label: 'Batch', ext: ['bat', 'cmd'], mode: 'shell', icon: 'terminal' },
  { id: 'c', label: 'C', ext: ['c', 'h'], mode: 'text/x-csrc', icon: 'cpu' },
  { id: 'cpp', label: 'C++', ext: ['cpp', 'cc', 'cxx', 'hpp', 'hh'], mode: 'text/x-c++src', icon: 'cpu' },
  { id: 'csharp', label: 'C#', ext: ['cs'], mode: 'text/x-csharp', icon: 'cpu' },
  { id: 'java', label: 'Java', ext: ['java'], mode: 'text/x-java', icon: 'coffee' },
  { id: 'kotlin', label: 'Kotlin', ext: ['kt', 'kts'], mode: 'text/x-kotlin', icon: 'file-code' },
  { id: 'scala', label: 'Scala', ext: ['scala'], mode: 'text/x-scala', icon: 'file-code' },
  { id: 'objectivec', label: 'Objective-C', ext: ['m', 'mm'], mode: 'text/x-objectivec', icon: 'file-code' },
  { id: 'go', label: 'Go', ext: ['go'], mode: 'go', icon: 'file-code' },
  { id: 'rust', label: 'Rust', ext: ['rs'], mode: 'rust', icon: 'file-code' },
  { id: 'swift', label: 'Swift', ext: ['swift'], mode: 'swift', icon: 'file-code' },
  { id: 'dart', label: 'Dart', ext: ['dart'], mode: 'dart', icon: 'file-code' },
  { id: 'php', label: 'PHP', ext: ['php'], mode: 'php', icon: 'globe' },
  { id: 'ruby', label: 'Ruby', ext: ['rb'], mode: 'ruby', icon: 'gem' },
  { id: 'lua', label: 'Lua', ext: ['lua'], mode: 'lua', icon: 'moon' },
  { id: 'perl', label: 'Perl', ext: ['pl', 'pm'], mode: 'perl', icon: 'file-code' },
  { id: 'r', label: 'R', ext: ['r'], mode: 'r', icon: 'sigma' },
  { id: 'julia', label: 'Julia', ext: ['jl'], mode: 'julia', icon: 'file-code' },
  { id: 'haskell', label: 'Haskell', ext: ['hs'], mode: 'haskell', icon: 'file-code' },
  { id: 'clojure', label: 'Clojure', ext: ['clj', 'cljs'], mode: 'clojure', icon: 'file-code' },
  { id: 'sql', label: 'SQL', ext: ['sql'], mode: 'sql', icon: 'database' },
  { id: 'vue', label: 'Vue', ext: ['vue'], mode: 'vue', icon: 'component' },
  { id: 'dockerfile', label: 'Dockerfile', ext: ['dockerfile'], mode: 'dockerfile', icon: 'container' },
  { id: 'nginx', label: 'Nginx', ext: ['nginx'], mode: 'nginx', icon: 'server' },
  { id: 'diff', label: 'Diff / Patch', ext: ['diff', 'patch'], mode: 'diff', icon: 'git-compare' },
  { id: 'protobuf', label: 'Protobuf', ext: ['proto'], mode: 'protobuf', icon: 'file-code' },
];

const LANG_BY_ID = {};
const LANG_BY_EXT = {};
for (const lang of LANGS) {
  LANG_BY_ID[lang.id] = lang;
  for (const ext of lang.ext) LANG_BY_EXT[ext] = lang;
}

/* ---------------- DOM ---------------- */

const $ = (id) => document.getElementById(id);
const el = {
  editor: $('editor'),
  tabbar: $('tabbar'),
  fileList: $('fileList'),
  fileFilter: $('fileFilter'),
  fileCount: $('fileCount'),
  cursorPos: $('cursorPos'),
  langSelect: $('langSelect'),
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
  attachAll: $('attachAll'),
  setSshGateway: $('setSshGateway'),
  terminalBtn: $('terminalBtn'),
  terminalWrap: $('terminalWrap'),
  terminalBody: $('terminalBody'),
  sshStatus: $('sshStatus'),
  sshDialog: $('sshDialog'),
  sshForm: $('sshForm'),
  sshHost: $('sshHost'),
  sshPort: $('sshPort'),
  sshUser: $('sshUser'),
  sshAuth: $('sshAuth'),
  sshPassword: $('sshPassword'),
  sshPasswordField: $('sshPasswordField'),
  sshKey: $('sshKey'),
  sshKeyFields: $('sshKeyFields'),
  sshPassphrase: $('sshPassphrase'),
  sshToken: $('sshToken'),
  sshTokenField: $('sshToken'),
  paletteDialog: $('paletteDialog'),
  paletteInput: $('paletteInput'),
  paletteList: $('paletteList'),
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
  langOverride: {},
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

function langAutoOf(name) {
  const base = String(name).split('/').pop().toLowerCase();
  if (base === 'dockerfile' || base.startsWith('dockerfile.')) return 'dockerfile';
  if (base === 'nginx.conf') return 'nginx';
  const found = LANG_BY_EXT[extOf(name)];
  return found ? found.id : 'text';
}

function langOf(name) {
  const override = state.langOverride[String(name)];
  if (override && LANG_BY_ID[override]) return override;
  return langAutoOf(name);
}

function modeOf(name) {
  const lang = LANG_BY_ID[langOf(name)];
  return lang ? lang.mode : null;
}

function iconFor(name) {
  const lang = LANG_BY_ID[langOf(name)];
  return (lang && lang.icon) || 'file-text';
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
  if (ssh.term) ssh.term.options.theme = terminalTheme();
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
  el.langSelect.value = langOf(state.current);
  el.langSelect.title =
    state.langOverride[state.current] ? '已手动指定语法高亮' : '按扩展名自动识别语法高亮';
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

const FILE_EXTS = [...new Set(LANGS.flatMap((lang) => lang.ext))].sort((a, b) => b.length - a.length);
const FILE_NAME_RE = new RegExp(`([\\w][\\w./-]*\\.(?:${FILE_EXTS.join('|')}))\\b`, 'i');

function detectFileForBlock(pre) {
  const classes = pre.querySelector('code')?.classList || [];
  for (const cls of classes) {
    if (!cls.startsWith('language-')) continue;
    const info = cls.slice(9);
    const match = info.match(FILE_NAME_RE);
    if (match) return match[1];
  }

  let node = pre.previousElementSibling;
  for (let i = 0; node && i < 2; i += 1) {
    const text = (node.textContent || '').trim();
    if (text.length <= 160) {
      const match = text.match(FILE_NAME_RE);
      if (match) return match[1];
    }
    node = node.previousElementSibling;
  }

  const firstLine = (pre.textContent || '').split('\n').slice(0, 2).join('\n');
  const comment = firstLine.match(
    /^\s*(?:\/\/|#|--|;|\/\*|<!--)\s*([\w][\w./-]*\.[\w]{1,12})\s*(?:\*\/|-->)?\s*$/m
  );
  if (comment && FILE_NAME_RE.test(comment[1])) return comment[1];
  return '';
}

function enhanceCodeBlocks(container) {
  container.querySelectorAll('pre').forEach((pre) => {
    if (pre.closest('.code-block')) return;
    const code = pre.querySelector('code');
    if (!code) return;

    const langMatch = [...code.classList].find((c) => c.startsWith('language-'));
    const lang = langMatch ? langMatch.slice(9).split(/\s+/)[0] : 'code';
    const filename = detectFileForBlock(pre);

    if (window.hljs && lang !== 'code') {
      try {
        window.hljs.highlightElement(code);
      } catch {
        /* 忽略高亮失败 */
      }
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    if (filename) wrapper.dataset.file = filename;

    const head = document.createElement('div');
    head.className = 'code-head';

    const label = document.createElement('span');
    label.className = 'code-lang';
    label.textContent = lang;

    const headRight = document.createElement('div');
    headRight.className = 'code-head-right';
    if (filename) {
      const fileLabel = document.createElement('span');
      fileLabel.className = 'code-file';
      fileLabel.textContent = filename;
      fileLabel.title = `将写入 ${filename}`;
      headRight.appendChild(fileLabel);
    }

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
    headRight.appendChild(actions);

    head.append(label, headRight);
    pre.replaceWith(wrapper);
    wrapper.append(head, pre);
  });
}

function targetFileForLang(lang) {
  const id = String(lang || '').toLowerCase();
  const aliases = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    py: 'python',
    rb: 'ruby',
    sh: 'shell',
    bash: 'shell',
    zsh: 'shell',
    md: 'markdown',
    yml: 'yaml',
    cs: 'csharp',
    cpp: 'cpp',
    'c++': 'cpp',
    html: 'html',
    json: 'json',
  };
  const info = LANG_BY_ID[id] || LANG_BY_ID[aliases[id]];
  if (!info) return state.current;
  const exts = info.ext;
  if (exts.some((ext) => state.current.toLowerCase().endsWith(`.${ext}`))) return state.current;
  return (
    Object.keys(state.files).find((name) => {
      const lower = name.toLowerCase();
      return exts.some((ext) => lower.endsWith(`.${ext}`));
    }) || state.current
  );
}

function writeFile(target, code) {
  state.files[target] = code;
  if (target === state.current) {
    cm.setValue(code);
  } else {
    openFile(target);
    cm.setValue(code);
  }
  cm.setCursor({ line: Math.max(cm.lineCount() - 1, 0), ch: 0 });
  persistFiles();
  renderFiles();
  updateStatus();
}

function applyCode(code, lang, filename) {
  const target = filename || targetFileForLang(lang);
  const existing = state.files[target];
  if (existing === undefined) {
    if (!window.confirm(`文件「${target}」不存在，新建并写入？`)) return;
  } else if (existing.trim() && !window.confirm(`用这段代码覆盖「${target}」的全部内容？`)) {
    return;
  }
  writeFile(target, code);
  toast(`已写入 ${target}`);
}

function applyAllInMessage(wrap) {
  const blocks = [...wrap.querySelectorAll('.code-block[data-file]')];
  if (!blocks.length) {
    toast('没有识别到带文件名的代码块');
    return;
  }
  const files = [...new Set(blocks.map((block) => block.dataset.file))];
  if (!window.confirm(`将写入 ${files.length} 个文件：\n${files.join('\n')}\n\n同名文件会被整体覆盖。`)) return;

  const written = [];
  for (const block of blocks) {
    const code = block.querySelector('code')?.textContent ?? '';
    writeFile(block.dataset.file, code);
    written.push(block.dataset.file);
  }
  openFile(written[0]);
  renderFiles();
  toast(`已写入 ${new Set(written).size} 个文件`);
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

  if (message.role === 'assistant') {
    const files = [...new Set([...body.querySelectorAll('.code-block[data-file]')].map((b) => b.dataset.file))];
    if (files.length >= 2) {
      const applyAllBtn = document.createElement('button');
      applyAllBtn.type = 'button';
      applyAllBtn.className = 'msg-btn accent';
      applyAllBtn.dataset.msgAction = 'apply-all';
      applyAllBtn.innerHTML = `<i data-lucide="layers"></i>全部写入（${files.length} 个文件）`;
      actions.appendChild(applyAllBtn);
    }
  }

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
      case 'response.function_call_arguments.delta':
        if (obj.delta && handlers.onToolDelta) handlers.onToolDelta(obj.delta);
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
    const text = data.output
      .map((item) => (item.content || []).map((part) => part.text || '').join(''))
      .join('');
    if (text) return text;
    const calls = data.output
      .filter((item) => item.type === 'function_call')
      .map((item) => `模型尝试调用工具 ${item.name || ''}，参数：\n${item.arguments || ''}`);
    if (calls.length) return calls.join('\n\n');
  }
  if (Array.isArray(data.choices)) {
    return data.choices.map((choice) => choice.message?.content || '').join('');
  }
  return JSON.stringify(data, null, 2);
}

async function readError(res) {
  const raw = await res.text();
  let message = raw || `HTTP ${res.status}`;
  try {
    const data = JSON.parse(raw);
    const detail = data.error?.message || data.error || data.message;
    if (typeof detail === 'string') message = detail;
    else if (detail) message = JSON.stringify(detail);
  } catch {
    /* 非 JSON 错误体 */
  }
  if (res.status === 503 || /service temporarily unavailable/i.test(message)) {
    return `${message}（上游通道暂时不可用，可能是官方客户端通道限流或维护，请稍后重试，或在设置里更换 Base URL / API Key）`;
  }
  return message;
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
    sshGateway: saved.sshGateway || '',
  };
}

function fileContextBlock() {
  const name = state.current;
  const content = state.files[name] ?? '';
  const capped = content.length > 30000 ? `${content.slice(0, 30000)}\n/* 内容过长，已截断 */` : content;
  return `【当前文件：${name}】\n\`\`\`${langOf(name)}\n${capped}\n\`\`\`\n\n`;
}

function allFilesContextBlock() {
  const names = Object.keys(state.files).filter((name) => name !== state.current);
  if (!names.length) return '';
  const parts = [];
  let budget = 60000;
  for (const name of names) {
    if (budget <= 0) break;
    const raw = state.files[name] ?? '';
    const content = raw.length > budget ? `${raw.slice(0, budget)}\n/* 内容过长，已截断 */` : raw;
    budget -= content.length;
    parts.push(`【文件：${name}】\n\`\`\`${langOf(name)}\n${content}\n\`\`\``);
  }
  return parts.length ? `【项目其他文件】\n${parts.join('\n\n')}\n\n` : '';
}

function buildContextBlock() {
  let block = '';
  if (el.attachFile.checked) block += fileContextBlock();
  if (el.attachAll.checked) block += allFilesContextBlock();
  return block;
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
  const context = buildContextBlock();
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
  let toolArgs = '';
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
        onToolDelta(delta) {
          toolArgs += delta;
        },
        onUsage(nextUsage) {
          usage = nextUsage;
        },
      });
    }

    if (!answer.trim() && toolArgs.trim()) {
      answer = `模型尝试调用工具，参数如下：\n\n${toolArgs}`;
      body.textContent = answer;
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
  el.setSshGateway.value = saved.sshGateway || '';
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

/* ---------------- SSH 终端 ---------------- */

const ssh = {
  term: null,
  fit: null,
  ws: null,
  connected: false,
  lastProfile: loadJSON(LS.ssh, null),
};

function setSshStatus(text, cls) {
  el.sshStatus.textContent = text;
  el.sshStatus.className = `ssh-status ${cls || ''}`.trim();
}

function terminalTheme() {
  return state.theme === 'dark'
    ? {
        background: '#0b0e14',
        foreground: '#e7ecf3',
        cursor: '#6c8cff',
        selectionBackground: 'rgba(108, 140, 255, 0.28)',
        black: '#0b0e14',
        brightBlack: '#66738a',
      }
    : {
        background: '#ffffff',
        foreground: '#1c2433',
        cursor: '#3f66f0',
        selectionBackground: 'rgba(63, 102, 240, 0.18)',
      };
}

function initTerminal() {
  if (ssh.term) {
    ssh.term.options.theme = terminalTheme();
    return;
  }
  if (!window.Terminal || !window.FitAddon) {
    toast('终端组件未加载');
    return;
  }
  ssh.term = new window.Terminal({
    cursorBlink: true,
    fontSize: 12.5,
    fontFamily: '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace',
    scrollback: 4000,
    theme: terminalTheme(),
  });
  ssh.fit = new window.FitAddon.FitAddon();
  ssh.term.loadAddon(ssh.fit);
  ssh.term.open(el.terminalBody);
  ssh.term.onData((data) => {
    if (ssh.ws && ssh.ws.readyState === 1) ssh.ws.send(JSON.stringify({ type: 'data', data }));
  });
  ssh.term.onResize(({ cols, rows }) => {
    if (ssh.ws && ssh.ws.readyState === 1) ssh.ws.send(JSON.stringify({ type: 'resize', cols, rows }));
  });
  if (window.ResizeObserver) {
    new ResizeObserver(() => {
      if (!el.terminalWrap.hidden) setTimeout(() => ssh.fit && ssh.fit.fit(), 20);
    }).observe(el.terminalBody);
  }
  ssh.term.writeln('\x1b[38;5;110mCodeDeck SSH 终端\x1b[0m');
  ssh.term.writeln('点击右上角插头图标连接服务器，凭据不会写入本地存储。');
}

function showTerminal() {
  el.terminalWrap.hidden = false;
  el.terminalBtn.classList.add('active');
  initTerminal();
  setTimeout(() => {
    if (ssh.fit) ssh.fit.fit();
    if (ssh.term) ssh.term.focus();
    if (cm) cm.refresh();
  }, 50);
}

function openTerminal() {
  showTerminal();
  if (!ssh.connected && !ssh.ws) openSshDialog();
}

function closeTerminal() {
  el.terminalWrap.hidden = true;
  el.terminalBtn.classList.remove('active');
  setTimeout(() => cm && cm.refresh(), 30);
}

function gatewayUrl() {
  const custom = effectiveSettings().sshGateway;
  if (custom) return custom;
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}/ws/ssh`;
}

function disconnectSsh(quiet) {
  if (ssh.ws) {
    try {
      if (ssh.ws.readyState === 1) ssh.ws.send(JSON.stringify({ type: 'disconnect' }));
    } catch {
      /* 忽略 */
    }
    try {
      ssh.ws.close();
    } catch {
      /* 忽略 */
    }
  }
  ssh.ws = null;
  ssh.connected = false;
  setSshStatus('未连接', '');
  if (!quiet && ssh.term) ssh.term.writeln('\r\n\x1b[33m已断开连接\x1b[0m');
}

function connectSsh(profile) {
  showTerminal();
  initTerminal();
  if (!ssh.term) return;
  if (ssh.ws) disconnectSsh(true);

  ssh.lastProfile = {
    name: profile.name,
    host: profile.host,
    port: profile.port,
    username: profile.username,
    auth: profile.auth,
  };
  saveJSON(LS.ssh, ssh.lastProfile);

  let url;
  try {
    url = gatewayUrl();
  } catch (err) {
    setSshStatus('网关地址无效', 'error');
    toast(err.message);
    return;
  }

  setSshStatus('连接中…', 'warn');
  ssh.term.writeln(`\r\n\x1b[38;5;110m正在连接 ${profile.username}@${profile.host}:${profile.port}…\x1b[0m`);

  let ws;
  try {
    ws = new WebSocket(url);
  } catch (err) {
    setSshStatus('网关地址无效', 'error');
    ssh.term.writeln(`\r\n\x1b[31m无法连接网关：${err.message}\x1b[0m`);
    return;
  }
  ssh.ws = ws;

  ws.onopen = () => {
    ws.send(
      JSON.stringify({
        type: 'connect',
        ...profile,
        cols: ssh.term.cols,
        rows: ssh.term.rows,
      })
    );
  };
  ws.onmessage = (event) => {
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      return;
    }
    if (msg.type === 'ready') {
      ssh.connected = true;
      setSshStatus('已连接', 'ok');
      setTimeout(() => {
        if (ssh.fit) ssh.fit.fit();
        if (ssh.term) ssh.term.focus();
      }, 50);
    } else if (msg.type === 'data') {
      ssh.term.write(msg.data);
    } else if (msg.type === 'status') {
      setSshStatus(msg.message, 'warn');
    } else if (msg.type === 'error') {
      ssh.connected = false;
      setSshStatus('连接失败', 'error');
      ssh.term.writeln(`\r\n\x1b[31m${msg.message}\x1b[0m`);
    } else if (msg.type === 'close') {
      ssh.connected = false;
      setSshStatus('已断开', '');
      ssh.term.writeln(`\r\n\x1b[33m${msg.message || '连接已断开'}\x1b[0m`);
    }
  };
  ws.onerror = () => setSshStatus('网关不可用', 'error');
  ws.onclose = () => {
    if (ssh.connected) setSshStatus('已断开', '');
    ssh.connected = false;
    ssh.ws = null;
  };
}

function openSshDialog() {
  if (!state.server.ssh) {
    toast('当前站点没有 Node SSH 网关，请在设置里填写自建网关地址');
  }
  const profile = ssh.lastProfile || {};
  el.sshHost.value = profile.host || '';
  el.sshPort.value = profile.port || 22;
  el.sshUser.value = profile.username || '';
  el.sshAuth.value = profile.auth === 'key' ? 'key' : 'password';
  el.sshPassword.value = '';
  el.sshKey.value = '';
  el.sshPassphrase.value = '';
  el.sshToken.value = '';
  toggleSshAuthFields();
  el.sshDialog.showModal();
  setTimeout(() => el.sshHost.focus(), 30);
}

function toggleSshAuthFields() {
  const isKey = el.sshAuth.value === 'key';
  el.sshPasswordField.hidden = isKey;
  el.sshKeyFields.hidden = !isKey;
  el.sshPassword.required = !isKey;
  el.sshKey.required = isKey;
}

/* ---------------- 命令面板 ---------------- */

const paletteActions = [
  { id: 'new-file', label: '新建文件', hint: '文件', icon: 'file-plus', run: newFile },
  { id: 'import', label: '导入本地文件', hint: '文件', icon: 'upload', run: () => el.uploadInput.click() },
  { id: 'export', label: '导出项目 ZIP', hint: '文件', icon: 'download', run: exportZip },
  { id: 'preview', label: '打开 / 关闭实时预览', hint: '视图', icon: 'play', run: () => togglePreview() },
  { id: 'terminal', label: '打开 SSH 终端', hint: '工具', icon: 'terminal', run: openTerminal },
  { id: 'settings', label: '接口与网关设置', hint: '工具', icon: 'settings', run: openSettings },
  { id: 'theme', label: '切换深色 / 浅色主题', hint: '视图', icon: 'moon', run: () => applyTheme(state.theme === 'dark' ? 'light' : 'dark') },
  { id: 'rename', label: '重命名当前文件', hint: '文件', icon: 'pencil', run: () => renameFile() },
  { id: 'download', label: '下载当前文件', hint: '文件', icon: 'file-down', run: () => downloadFile() },
  { id: 'delete', label: '删除当前文件', hint: '文件', icon: 'trash-2', run: () => deleteFile() },
  { id: 'clear-chat', label: '清空对话记录', hint: '对话', icon: 'eraser', run: () => $('clearChatBtn').click() },
];

let paletteItems = [];
let paletteIndex = 0;

function openPalette() {
  if (el.paletteDialog.open) return;
  el.paletteInput.value = '';
  paletteIndex = 0;
  renderPalette('');
  el.paletteDialog.showModal();
  setTimeout(() => el.paletteInput.focus(), 20);
}

function renderPalette(query) {
  const keyword = query.trim().toLowerCase();
  const files = Object.keys(state.files).map((name) => ({
    kind: 'file',
    label: name,
    hint: '文件',
    icon: iconFor(name),
    run: () => openFile(name),
  }));
  const all = [
    ...files.filter((item) => !keyword || item.label.toLowerCase().includes(keyword)),
    ...paletteActions.filter((item) => !keyword || item.label.toLowerCase().includes(keyword)),
  ].slice(0, 60);

  paletteItems = all;
  paletteIndex = Math.min(paletteIndex, Math.max(all.length - 1, 0));
  el.paletteList.innerHTML = '';

  if (!all.length) {
    const li = document.createElement('li');
    li.className = 'palette-empty';
    li.textContent = '没有匹配项';
    el.paletteList.appendChild(li);
    return;
  }

  all.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'palette-item' + (index === paletteIndex ? ' active' : '');
    li.dataset.index = String(index);
    li.innerHTML = `<i data-lucide="${item.icon}"></i><span class="palette-label"></span><span class="palette-hint"></span>`;
    li.querySelector('.palette-label').textContent = item.label;
    li.querySelector('.palette-hint').textContent = item.hint;
    el.paletteList.appendChild(li);
  });
  refreshIcons();
}

function runPalette(index) {
  const item = paletteItems[index];
  if (!item) return;
  el.paletteDialog.close();
  setTimeout(() => item.run(), 0);
}

/* ---------------- 导入 ---------------- */

async function importEntries(entryList) {
  const collected = [];

  const readEntry = async (entry, prefix) => {
    if (!entry) return;
    if (entry.isFile) {
      const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
      collected.push({ name: prefix + file.name, file });
      return;
    }
    if (entry.isDirectory) {
      if (/^(node_modules|\.git|dist|\.next|build)$/i.test(entry.name)) return;
      const reader = entry.createReader();
      const children = await new Promise((resolve) => {
        const all = [];
        const next = () =>
          reader.readEntries(
            (batch) => {
              if (!batch.length) return resolve(all);
              all.push(...batch);
              next();
            },
            () => resolve(all)
          );
        next();
      });
      for (const child of children) await readEntry(child, `${prefix}${entry.name}/`);
    }
  };

  for (const entry of entryList) await readEntry(entry, '');

  let imported = 0;
  for (const { name, file } of collected) {
    if (file.size > 2 * 1024 * 1024) {
      toast(`${name} 超过 2MB，已跳过`);
      continue;
    }
    state.files[name] = await file.text();
    imported += 1;
  }
  if (!imported) return;
  persistFiles();
  const first = collected.find((item) => state.files[item.name] !== undefined);
  if (first) openFile(first.name);
  renderFiles();
  toast(`已导入 ${imported} 个文件`);
}

async function importFiles(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  await importEntries(
    files.map((file) => ({
      isFile: true,
      name: file.name,
      file: (resolve) => resolve(file),
    }))
  );
}

/* ---------------- 语言选择 ---------------- */

function buildLangOptions() {
  el.langSelect.innerHTML = LANGS.map(
    (lang) => `<option value="${lang.id}">${lang.label}</option>`
  ).join('');
}

function changeLanguage(value) {
  if (!state.current) return;
  if (value === langAutoOf(state.current)) {
    delete state.langOverride[state.current];
    toast('已恢复自动识别');
  } else {
    state.langOverride[state.current] = value;
    toast(`语法高亮：${(LANG_BY_ID[value] || {}).label || value}`);
  }
  saveJSON(LS.lang, state.langOverride);
  if (cm) cm.setOption('mode', modeOf(state.current));
  renderFiles();
  updateStatus();
  refreshIcons();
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
  state.langOverride = loadJSON(LS.lang, {}) || {};

  el.projectNameBtn.textContent = state.projectName;
  buildLangOptions();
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
el.langSelect.addEventListener('change', () => changeLanguage(el.langSelect.value));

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

el.uploadInput.addEventListener('change', () => {
  const files = [...el.uploadInput.files];
  el.uploadInput.value = '';
  importFiles(files);
});

// 预览
el.previewBtn.addEventListener('click', () => togglePreview());
$('closePreviewBtn').addEventListener('click', () => togglePreview(false));
$('refreshPreviewBtn').addEventListener('click', renderPreview);

// 终端
el.terminalBtn.addEventListener('click', () => {
  if (el.terminalWrap.hidden) openTerminal();
  else closeTerminal();
});
$('closeTerminalBtn').addEventListener('click', closeTerminal);
$('sshClearBtn').addEventListener('click', () => ssh.term && ssh.term.clear());
$('sshConnectBtn').addEventListener('click', () => {
  if (ssh.connected || ssh.ws) disconnectSsh();
  else openSshDialog();
});
el.sshAuth.addEventListener('change', toggleSshAuthFields);

el.sshForm.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.tagName === 'INPUT') {
    event.preventDefault();
    el.sshForm.requestSubmit($('sshConnectSubmit'));
  }
});

el.sshDialog.addEventListener('close', () => {
  if (el.sshDialog.returnValue !== 'connect') return;
  const auth = el.sshAuth.value;
  const profile = {
    host: el.sshHost.value.trim(),
    port: Number(el.sshPort.value) || 22,
    username: el.sshUser.value.trim(),
    auth,
    token: el.sshToken.value,
  };
  if (!profile.host || !profile.username) {
    toast('请填写主机和用户名');
    return;
  }
  if (auth === 'key') {
    profile.privateKey = el.sshKey.value.trim();
    profile.passphrase = el.sshPassphrase.value;
    if (!profile.privateKey) {
      toast('请粘贴私钥内容');
      return;
    }
  } else {
    profile.password = el.sshPassword.value;
    if (!profile.password) {
      toast('请填写密码');
      return;
    }
  }
  connectSsh(profile);
});

// 命令面板
$('paletteBtn').addEventListener('click', openPalette);
el.paletteInput.addEventListener('input', () => {
  paletteIndex = 0;
  renderPalette(el.paletteInput.value);
});
el.paletteInput.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    paletteIndex = Math.min(paletteIndex + 1, paletteItems.length - 1);
    renderPalette(el.paletteInput.value);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    paletteIndex = Math.max(paletteIndex - 1, 0);
    renderPalette(el.paletteInput.value);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    runPalette(paletteIndex);
  }
});
el.paletteList.addEventListener('mousemove', (event) => {
  const li = event.target.closest('.palette-item');
  if (!li) return;
  const index = Number(li.dataset.index);
  if (index !== paletteIndex) {
    paletteIndex = index;
    [...el.paletteList.children].forEach((node, i) => node.classList.toggle('active', i === index));
  }
});
el.paletteList.addEventListener('click', (event) => {
  const li = event.target.closest('.palette-item');
  if (li) runPalette(Number(li.dataset.index));
});

// 拖拽导入
let dragDepth = 0;
document.addEventListener('dragenter', (event) => {
  if (!event.dataTransfer || ![...event.dataTransfer.types].includes('Files')) return;
  dragDepth += 1;
  document.body.classList.add('dragging');
});
document.addEventListener('dragover', (event) => {
  if (event.dataTransfer && [...event.dataTransfer.types].includes('Files')) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }
});
document.addEventListener('dragleave', () => {
  dragDepth = Math.max(dragDepth - 1, 0);
  if (!dragDepth) document.body.classList.remove('dragging');
});
document.addEventListener('drop', async (event) => {
  if (!event.dataTransfer) return;
  event.preventDefault();
  dragDepth = 0;
  document.body.classList.remove('dragging');
  const items = [...(event.dataTransfer.items || [])]
    .map((item) => (item.webkitGetAsEntry ? item.webkitGetAsEntry() : null))
    .filter(Boolean);
  if (items.length) {
    await importEntries(items);
  } else {
    await importFiles(event.dataTransfer.files);
  }
});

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
    sshGateway: el.setSshGateway.value.trim(),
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
  const mod = event.metaKey || event.ctrlKey;
  if (mod && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openPalette();
    return;
  }
  if (mod && event.key === '`') {
    event.preventDefault();
    if (el.terminalWrap.hidden) openTerminal();
    else closeTerminal();
    return;
  }
  if (mod && event.key.toLowerCase() === 's') {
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
    if (codeBtn.dataset.codeAction === 'apply') applyCode(code, lang, block?.dataset.file);
    return;
  }

  const msgBtn = event.target.closest('[data-msg-action]');
  if (!msgBtn) return;
  const wrap = msgBtn.closest('.message');
  const index = Number(wrap?.dataset.index);
  if (msgBtn.dataset.msgAction === 'apply-all') {
    applyAllInMessage(wrap);
    return;
  }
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
