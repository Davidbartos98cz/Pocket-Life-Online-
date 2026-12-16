'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = +process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const MAX_CLIENTS = +process.env.MAX_CLIENTS || 200;
const PUBLIC = __dirname;
const STATIC = new Set(['index.html','jumpa.html','jumpa-cover.png','jumpa-square.png','jumpa-thumb.jpg','bartechxx.html','pocketlife-cover.jpg','manifest.webmanifest','sw.js','icon-192.png','icon-512.png']);
const TOPICS = new Set(['chat', 'gift', 'claim', 'hinv', 'hok', 'hres', 'raid', 'raidres', 'friend']);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

// ---------- perzistence žebříčku ----------
let board = {};
try { board = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')).board || {}; } catch (e) { board = {}; }
let saveT = null;
function save() {
  if (saveT) return;
  saveT = setTimeout(() => {
    saveT = null;
    const tmp = DATA_FILE + '.tmp';
    try { fs.writeFileSync(tmp, JSON.stringify({ board })); fs.renameSync(tmp, DATA_FILE); } catch (e) { console.error('save failed', e.message); }
  }, 2000);
}
function topBoard() {
  return Object.entries(board).map(([n, s]) => ({ n, s })).sort((a, b) => b.s - a.s).slice(0, 20);
}
function record(name, score) {
  name = String(name || '').slice(0, 16).trim();
  score = Math.floor(+score);
  if (!name || !isFinite(score) || score < 0 || score > 1e6) return;
  if (!(name in board) && Object.keys(board).length >= 2000) return;
  if (score > (board[name] || 0)) { board[name] = score; save(); }
}

// ---------- HTTP (statické soubory + API) ----------
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/leaderboard') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(topBoard()));
  }
  if (url.pathname === '/api/config') {
    const sup = process.env.SUPPORT_URL || '';
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ support: sup.startsWith('https://') ? sup : '' }));
  }
  if (url.pathname === '/health') { res.writeHead(200); return res.end('ok'); }
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const name = p.replace(/^\/+/, '').replace(/^icons\//, '');
  if (!STATIC.has(name)) { res.writeHead(404); return res.end('Not found'); }
  const file = path.join(PUBLIC, name);
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    const h = { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' };
    if (path.basename(file) === 'sw.js') h['Cache-Control'] = 'no-cache';
    res.writeHead(200, h);
    res.end(buf);
  });
});

// ---------- WebSocket místnost ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });
const clients = new Map(); // id -> {ws, presence, tokens, last}
let nextId = 1, peersT = null;

function sendTo(c, obj) { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(obj)); }
function broadcast(obj) { const m = JSON.stringify(obj); for (const c of clients.values()) if (c.ws.readyState === 1) c.ws.send(m); }
function schedulePeers() {
  if (peersT) return;
  peersT = setTimeout(() => {
    peersT = null;
    broadcast({ t: 'peers', peers: [...clients.entries()].map(([id, c]) => ({ id, presence: c.presence })) });
  }, 200);
}
const jsonLen = v => Buffer.byteLength(JSON.stringify(v === undefined ? null : v));

wss.on('connection', (ws, req) => {
  const origin = req.headers.origin;
  if (ORIGINS.length && (!origin || !ORIGINS.includes(origin))) return ws.close(1008, 'origin');
  if (clients.size >= MAX_CLIENTS) return ws.close(1013, 'full');
  const id = 'p' + (nextId++).toString(36) + Math.random().toString(36).slice(2, 6);
  const c = { ws, presence: {}, tokens: 80, last: Date.now() };
  clients.set(id, c);
  sendTo(c, { t: 'hi', id });
  schedulePeers();

  ws.on('message', raw => {
    const now = Date.now();
    c.tokens = Math.min(80, c.tokens + (now - c.last) / 1000 * 40); c.last = now;
    if (--c.tokens < 0) return; // přes limit zahodíme
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'emit') {
      if (!TOPICS.has(m.topic) || jsonLen(m.data) > 4096) return;
      broadcast({ t: 'msg', topic: m.topic, data: m.data, from: id });
    } else if (m.t === 'presence' && m.p && typeof m.p === 'object' && !Array.isArray(m.p)) {
      const next = Object.assign({}, c.presence);
      for (const k of Object.keys(m.p)) {
        if (!/^[a-z][a-zA-Z0-9_]{0,23}$/.test(k)) continue;
        if (m.p[k] === null) delete next[k]; else next[k] = m.p[k];
      }
      if (jsonLen(next) > 4096) return;
      c.presence = next;
      if (next.n !== undefined) record(next.n, next.score);
      schedulePeers();
    }
  });
  ws.on('close', () => { clients.delete(id); schedulePeers(); });
  ws.on('error', () => {});
});

// keep-alive
setInterval(() => { for (const c of clients.values()) { if (c.ws.isAlive === false) { c.ws.terminate(); continue; } c.ws.isAlive = false; try { c.ws.ping(); } catch (e) {} } }, 30000);
wss.on('connection', ws => { ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; }); });

server.listen(PORT, () => console.log('Pocket Life server běží na portu ' + PORT));
process.on('SIGTERM', () => { try { fs.writeFileSync(DATA_FILE, JSON.stringify({ board })); } catch (e) {} process.exit(0); });
