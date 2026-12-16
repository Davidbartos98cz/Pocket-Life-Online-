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
const STATIC = new Set(['index.html','jumpa.html','jumpa-cover.png','jumpa-square.png','jumpa-thumb.jpg','nightstalker.html','nightstalker-thumb.jpg','bubaci.html','bubaci-thumb.jpg','bubaci.webmanifest','bubaci-192.png','bubaci-512.png','bartechxx.html','soukromi.html','pocketlife-cover.jpg','ads.js','jumpa.webmanifest','jumpa-192.png','jumpa-512.png','manifest.webmanifest','sw.js','icon-192.png','icon-512.png']);
const TOPICS = new Set(['chat', 'gift', 'claim', 'hinv', 'hok', 'hres', 'raid', 'raidres', 'friend', 'ginv', 'gacc']);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };

// ---------- perzistence žebříčku ----------
let board = {}, jboard = {}, nboard = {}, bboard = {};
try { const d = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); board = d.board || {}; jboard = d.jboard || {}; nboard = d.nboard || {}; bboard = d.bboard || {}; } catch (e) { board = {}; jboard = {}; nboard = {}; bboard = {}; }
let saveT = null;
function save() {
  if (saveT) return;
  saveT = setTimeout(() => {
    saveT = null;
    const tmp = DATA_FILE + '.tmp';
    try { fs.writeFileSync(tmp, JSON.stringify({ board, jboard, nboard, bboard })); fs.renameSync(tmp, DATA_FILE); } catch (e) { console.error('save failed', e.message); }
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

const jlimit = new Map();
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
    const ac = process.env.ADSENSE_CLIENT || '';
    // MAP_TILES = vlastní mapové dlaždice pro Bubáky, např. https://api.maptiler.com/maps/streets-v2-dark/{z}/{x}/{y}.png?key=…
    const mt = process.env.MAP_TILES || '';
    const mapTiles = /^https:\/\/[^\s"'<>]+$/.test(mt) && mt.includes('{z}') && mt.includes('{x}') && mt.includes('{y}') ? mt : '';
    return res.end(JSON.stringify({ mapTiles, support: sup.startsWith('https://') ? sup : '', adsClient: /^ca-pub-\d{6,}$/.test(ac) ? ac : '', adsTest: process.env.ADS_TEST === '1' }));
  }
  if (url.pathname === '/ads.txt') {
    const ac = process.env.ADSENSE_CLIENT || '';
    if (!/^ca-pub-\d{6,}$/.test(ac)) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('google.com, ' + ac.replace('ca-', '') + ', DIRECT, f08c47fec0942fa0\n');
  }
  // žebříčky her: Jumpa (h = výška), Nightstalker (h = noc*1000 + level), Bubáci (h = celkové XP)
  const SB = { '/api/jtop': [jboard, 20000, 'j'], '/api/jscore': [jboard, 20000, 'j'], '/api/ntop': [nboard, 1e6, 'n'], '/api/nscore': [nboard, 1e6, 'n'], '/api/btop': [bboard, 1e8, 'b'], '/api/bscore': [bboard, 1e8, 'b'] };
  const sb = SB[url.pathname];
  if (sb && url.pathname.endsWith('top')) {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify(Object.entries(sb[0]).map(([n, h]) => ({ n, h })).sort((a, b) => b.h - a.h).slice(0, 20)));
  }
  if (sb && req.method === 'POST') {
    const [bd, max, key] = sb;
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim() + key;
    const now = Date.now();
    if (now - (jlimit.get(ip) || 0) < 3000) { res.writeHead(429); return res.end(); }
    jlimit.set(ip, now); if (jlimit.size > 5000) jlimit.clear();
    let body = '';
    req.on('data', d => { body += d; if (body.length > 300) req.destroy(); });
    req.on('end', () => {
      let m = null; try { m = JSON.parse(body); } catch (e) {}
      const n = m && String(m.n || '').replace(/[\u0000-\u001f]/g, '').slice(0, 16).trim();
      const h = m && Math.floor(+m.h);
      if (n && isFinite(h) && h > 0 && h <= max && (n in bd || Object.keys(bd).length < 5000) && h > (bd[n] || 0)) { bd[n] = h; save(); }
      res.writeHead(204, { 'Access-Control-Allow-Origin': '*' }); res.end();
    });
    return;
  }
  if (sb && req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' }); return res.end();
  }
  if (url.pathname === '/health') { res.writeHead(200); return res.end('ok'); }
  let p = decodeURIComponent(url.pathname);
  if (p === '/') p = '/bartechxx.html'; // hlavní adresa = web studia, Pocket Life je na /index.html
  else if (p.endsWith('/')) p += 'index.html';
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
const wss = new WebSocketServer({ noServer: true, maxPayload: 8192 });
const jwss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
// dvě oddělené místnosti na jednom serveru: /ws = Pocket Life, /jws = Jumpa (Do temna)
server.on('upgrade', (req, socket, head) => {
  let p = '';
  try { p = new URL(req.url, 'http://x').pathname; } catch (e) {}
  const target = p === '/ws' ? wss : p === '/jws' ? jwss : null;
  if (!target) { socket.destroy(); return; }
  target.handleUpgrade(req, socket, head, ws => target.emit('connection', ws, req));
});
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

// ---------- Jumpa: místnosti režimu „Do temna“ ----------
const jrooms = new Map(); // kód -> { seed, players: Map(id -> {ws,n,look,eq}) }
let jcount = 0, jnext = 1;
const JMAX_ROOM = 8, JMAX_CLIENTS = +process.env.JUMPA_MAX || 300;
function jsend(ws, o) { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }
function jcast(room, o, except) { const m = JSON.stringify(o); for (const [id, pl] of room.players) if (id !== except && pl.ws.readyState === 1) pl.ws.send(m); }
const num = (v, a, b) => { v = Math.round(+v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : 0; };
jwss.on('connection', (ws, req) => {
  const origin = req.headers.origin;
  if (ORIGINS.length && (!origin || !ORIGINS.includes(origin))) return ws.close(1008, 'origin');
  if (jcount >= JMAX_CLIENTS) return ws.close(1013, 'full');
  jcount++;
  const id = 'j' + (jnext++).toString(36) + Math.random().toString(36).slice(2, 5);
  let room = null, code = '', tokens = 40, last = Date.now();
  ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    const now = Date.now();
    tokens = Math.min(40, tokens + (now - last) / 1000 * 25); last = now;
    if (--tokens < 0) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !room) {
      code = String(m.room || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'VEREJNA';
      let r = jrooms.get(code);
      if (r && r.players.size >= JMAX_ROOM) {
        if (code !== 'VEREJNA') return jsend(ws, { t: 'full' });
        let k = 2; while (jrooms.get('VEREJNA' + k) && jrooms.get('VEREJNA' + k).players.size >= JMAX_ROOM) k++;
        code = 'VEREJNA' + k; r = jrooms.get(code);
      }
      if (!r) { r = { seed: (Math.random() * 1e9) | 0, players: new Map() }; jrooms.set(code, r); }
      const look = m.look && typeof m.look === 'object' && jsonLen(m.look) < 300 ? m.look : {};
      const eq = m.eq && typeof m.eq === 'object' && jsonLen(m.eq) < 600 ? m.eq : {};
      const me = { ws, n: String(m.n || 'Hráč').slice(0, 16), look, eq };
      room = r;
      jsend(ws, { t: 'room', id, room: code.startsWith('VEREJNA') ? 'VEREJNA' : code, seed: r.seed, players: [...r.players].map(([pid, p]) => ({ id: pid, n: p.n, look: p.look, eq: p.eq })) });
      r.players.set(id, me);
      jcast(r, { t: 'pj', id, n: me.n, look, eq }, id);
    } else if (m.t === 'st' && room) {
      jcast(room, { t: 'st', id, x: num(m.x, -1e4, 1e4), y: num(m.y, -1e7, 1e4), f: m.f < 0 ? -1 : 1, h: num(m.h, 0, 1e6), d: m.d ? 1 : 0 }, id);
    }
  });
  ws.on('close', () => {
    jcount--;
    if (room) { room.players.delete(id); jcast(room, { t: 'pl', id }); if (!room.players.size) jrooms.delete(code); }
  });
  ws.on('error', () => {});
});
setInterval(() => { for (const ws of jwss.clients) { if (ws.isAlive === false) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch (e) {} } }, 30000);

server.listen(PORT, () => console.log('Pocket Life server běží na portu ' + PORT));
process.on('SIGTERM', () => { try { fs.writeFileSync(DATA_FILE, JSON.stringify({ board, jboard, nboard, bboard })); } catch (e) {} process.exit(0); });
