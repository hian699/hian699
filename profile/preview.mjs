import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CARDS_DIR = resolve(__dirname, 'cards');
const CONFIG_PATH = resolve(__dirname, 'config.json');
const PORT = Number(process.env.PORT || 4173);

function buildColumnHtml(mode, config, staticMode) {
  const p = config.projects;
  const l = config.links;
  const suffix = staticMode ? '?v=1#static' : '';
  const img = (name, alt, width) =>
    `<img src="/cards/${name}-${mode}.svg${suffix}" alt="${alt}" style="width:${width};height:auto;display:inline-block;vertical-align:top;" />`;

  return `
    <div class="gh-readme gh-${mode}">
      <div class="gh-bar">
        <span class="dot"></span>
        <span>${config.username} / README.md</span>
        <span class="mode-pill">${mode === 'light' ? 'Light · #ffffff' : 'Dark · #0d1117'}</span>
      </div>
      <div class="stack">
        ${img('header', `${config.name} header`, '100%')}
        ${img('about', 'About git log graph', '100%')}
        ${img('stack', 'Tech stack', '100%')}
        <div class="pair">
          ${img('stats', 'GitHub stats', '49.2%')}
          ${img('languages', 'Top languages', '49.2%')}
        </div>
        ${img('streak', 'Contribution streak', '100%')}
        ${img('projects-header', 'Featured projects header', '100%')}
        <div class="pair">
          <a href="${p[0].url}" target="_blank" rel="noreferrer" style="width:49.2%">${img(`project-${p[0].slug}`, p[0].name, '100%')}</a>
          <a href="${p[1].url}" target="_blank" rel="noreferrer" style="width:49.2%">${img(`project-${p[1].slug}`, p[1].name, '100%')}</a>
        </div>
        <div class="pair">
          <a href="${p[2].url}" target="_blank" rel="noreferrer" style="width:49.2%">${img(`project-${p[2].slug}`, p[2].name, '100%')}</a>
          <a href="${p[3].url}" target="_blank" rel="noreferrer" style="width:49.2%">${img(`project-${p[3].slug}`, p[3].name, '100%')}</a>
        </div>
        <div class="quad">
          ${l.map((item) => `<a href="${item.url}" target="_blank" rel="noreferrer" style="width:23.6%">${img(`link-${item.id}`, item.label, '100%')}</a>`).join('')}
        </div>
        ${img('footer', 'Footer', '100%')}
      </div>
    </div>
  `;
}

function buildPage(config, initialView = 'both') {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${config.username} — Profile Cards Preview</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: #f6f3f2;
      --fg: #1e172a;
      --muted: #6e5f78;
      --border: #e5d8d5;
      --chip: #fff9f4;
      --accent: #4c6be6;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px 20px 64px;
      background: var(--bg);
      color: var(--fg);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    header {
      max-width: 1840px;
      margin: 0 auto 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      background: var(--chip);
      border: 1px solid var(--border);
      border-radius: 10px;
    }
    .title { font-weight: 700; font-size: 14px; }
    .sub { color: var(--muted); font-size: 12px; margin-left: 10px; }
    .controls { display: flex; gap: 8px; flex-wrap: wrap; }
    button {
      font: inherit;
      font-size: 12px;
      padding: 6px 12px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: #fff;
      color: var(--fg);
      cursor: pointer;
    }
    button.active {
      background: var(--accent);
      color: #fff;
      border-color: var(--accent);
    }
    .grid {
      max-width: 1840px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      gap: 24px;
      justify-content: center;
      align-items: flex-start;
    }
    .gh-readme {
      width: 896px;
      max-width: 100%;
      border-radius: 12px;
      padding: 24px 28px 28px;
      border: 1px solid #d0d7de;
      box-shadow: 0 6px 24px rgba(30, 23, 42, 0.06);
    }
    .gh-light { background: #ffffff; color: #1f2328; border-color: #d0d7de; }
    .gh-dark { background: #0d1117; color: #e6edf3; border-color: #30363d; }
    .gh-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
      margin-bottom: 16px;
      opacity: 0.78;
    }
    .gh-bar .dot {
      width: 8px; height: 8px; border-radius: 2px; background: #4c6be6;
    }
    .mode-pill {
      margin-left: auto;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid currentColor;
      font-size: 11px;
      opacity: 0.75;
    }
    .stack { display: flex; flex-direction: column; gap: 12px; }
    .pair { display: flex; justify-content: space-between; align-items: stretch; }
    .quad { display: flex; justify-content: space-between; align-items: stretch; }
    .pair a, .quad a { display: block; line-height: 0; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
  <header>
    <div>
      <span class="title">${config.username} Profile Cards Preview</span>
      <span class="sub">GitHub README width: 896px</span>
    </div>
    <div class="controls">
      <button data-view="both" class="${initialView === 'both' ? 'active' : ''}">Side by side</button>
      <button data-view="light" class="${initialView === 'light' ? 'active' : ''}">Light</button>
      <button data-view="dark" class="${initialView === 'dark' ? 'active' : ''}">Dark</button>
      <button id="reloadBtn">Reload SVGs</button>
    </div>
  </header>
  <main class="grid">
    <section id="col-light">${buildColumnHtml('light', config, false)}</section>
    <section id="col-dark">${buildColumnHtml('dark', config, false)}</section>
  </main>
  <script>
    const buttons = document.querySelectorAll('button[data-view]');
    const colL = document.getElementById('col-light');
    const colD = document.getElementById('col-dark');
    function setView(v) {
      buttons.forEach(b => b.classList.toggle('active', b.dataset.view === v));
      colL.classList.toggle('hidden', v === 'dark');
      colD.classList.toggle('hidden', v === 'light');
    }
    buttons.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
    document.getElementById('reloadBtn').addEventListener('click', () => {
      const ts = Date.now();
      document.querySelectorAll('img').forEach(img => {
        const base = img.src.split('?')[0];
        img.src = base + '?t=' + ts;
      });
    });
  </script>
</body>
</html>`;
}

const MIME = {
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(buildPage(config, 'both'));
      return;
    }
    if (url.pathname.startsWith('/cards/')) {
      const fileName = url.pathname.slice('/cards/'.length);
      if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
        res.writeHead(400);
        res.end('Bad path');
        return;
      }
      const data = await readFile(resolve(CARDS_DIR, fileName));
      res.writeHead(200, {
        'Content-Type': MIME[extname(fileName)] || 'application/octet-stream',
        'Cache-Control': 'no-store'
      });
      res.end(data);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://localhost:${PORT}`);
});
