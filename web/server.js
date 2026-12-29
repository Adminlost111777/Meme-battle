// Runs the studio website, its games, and the one worldwide Meme Battle.
//   npm install            once
//   node server.js         this computer only
//   node server.js --lan   also lets phones and PCs on your Wi-Fi join
// On a web host, set HOST=0.0.0.0 (the Dockerfile and render.yaml already do).
import http from 'node:http';
import os from 'node:os';
import { readFileSync, createReadStream } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { WebSocketServer } from 'ws';
import { Battle } from './battle.js';
import { TYPES, loadGames, gameFiles, buildPages } from './site.js';

const PORT = Number(process.env.PORT) || 5173, lan = process.argv.includes('--lan');
const HOST = process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1'), MAX_PEOPLE = 1000;
const FILES = new Map([...['style.css', 'site.css', 'cast.js', 'site.webmanifest', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'app.js', 'art.js', 'world.js', 'powers.js', 'roster.json', 'baloo2.woff2'].map(f => ['/' + f, './public/' + f]),
  ['/lib/pixi.mjs', './node_modules/pixi.js/dist/pixi.min.mjs'], ['/lib/pixi-filters.mjs', './node_modules/pixi-filters/dist/pixi-filters.mjs']].map(([url, file]) => {
  const body = readFileSync(new URL(file, import.meta.url)), type = TYPES[file.split('.').pop()]; return [url, { body, type, zip: /woff2|png$/.test(file) ? null : gzipSync(body) }]; }));
const site = JSON.parse(readFileSync(new URL('./site.json', import.meta.url), 'utf8')), games = loadGames(process.env.GAMES_DIR || fileURLToPath(new URL('./games', import.meta.url))), gameData = gameFiles(games);
const addPage = (url, html) => { const body = Buffer.from(html); FILES.set(url, { body, type: TYPES.html, zip: gzipSync(body) }); };
buildPages(site, games).forEach((html, url) => addPage(url, html));
addPage('/play/meme-battle', readFileSync(new URL('./public/meme-battle.html', import.meta.url), 'utf8').replace('{{studio}}', () => site.studio.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)));
FILES.set('/favicon.ico', FILES.get('/icon-32.png'));

/** Game builds can be huge, so they're streamed from disk. Unity's own .gz and .br files are passed on as they are. */
function sendGameFile(f, req, res) {
  const head = { 'content-type': f.type, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes', ...(f.encoding && { 'content-encoding': f.encoding }) };
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ''), start = m ? +m[1] : 0, end = m && m[2] ? Math.min(+m[2], f.size - 1) : f.size - 1;
  if (m && start > end) return res.writeHead(416, { 'content-range': `bytes */${f.size}` }).end();
  res.writeHead(m ? 206 : 200, { ...head, 'content-length': end - start + 1, ...(m && { 'content-range': `bytes ${start}-${end}/${f.size}` }) });
  if (req.method === 'HEAD' || !f.size) return res.end();
  createReadStream(f.file, { start, end }).on('error', () => res.destroy()).pipe(res);
}

const battle = new Battle(), send = (ws, data) => { if (ws.readyState === 1 && ws.bufferedAmount < 100_000) ws.send(data); };
function web(req, res) {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  if (path.startsWith('/r/')) { res.writeHead(302, { location: '/play/meme-battle' }); return res.end(); } // old room links
  if (!/^(GET|HEAD)$/.test(req.method)) return res.writeHead(405).end();
  const data = gameData.get(path); if (data) return sendGameFile(data, req, res);
  const f = path !== '404' && FILES.get(path); if (!f) { res.writeHead(404, { 'content-type': TYPES.html }); return res.end(FILES.get('404').body); }
  const zip = f.zip && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
  res.writeHead(200, { 'content-type': f.type, vary: 'accept-encoding', 'cache-control': /woff2|^\/lib/.test(path) ? 'max-age=604800' : 'no-cache', 'x-content-type-options': 'nosniff', ...(zip && { 'content-encoding': 'gzip' }) });
  res.end(req.method === 'HEAD' ? undefined : zip ? f.zip : f.body);
}

const wss = new WebSocketServer({ noServer: true, maxPayload: 512 });
const full = ws => send(ws, JSON.stringify({ ...battle.full(), you: ws.id, online: wss.clients.size }));
wss.on('connection', ws => {
  if (wss.clients.size > MAX_PEOPLE) { ws.send('{"t":"full"}'); return ws.close(); }
  let budget = 20; ws.id = 0; ws.live = true; ws.refill = () => { budget = 20; };
  ws.on('pong', () => { ws.live = true; }); ws.on('error', () => {}); full(ws); // everyone can watch straight away
  ws.on('message', raw => {
    if (--budget < 0) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (ws.id) return battle.handle(ws.id, m);
    if (m?.t === 'hi' && typeof m.token === 'string' && m.token.length >= 16 && m.token.length <= 64) { ws.id = battle.join(m.token, m.name); full(ws); }
  });
  ws.on('close', () => { const id = ws.id; if (id) setTimeout(() => { if (![...wss.clients].some(c => c.id === id)) battle.leave(id); }, 5000); });
});
function serve(host, done) {
  const s = http.createServer((q, r) => { try { web(q, r); } catch { r.writeHead(400).end(); } });
  s.on('upgrade', (q, sock, head) => (q.url === '/play' ? wss.handleUpgrade(q, sock, head, ws => wss.emit('connection', ws)) : sock.destroy()));
  return s.listen(PORT, host, done);
}

let last = performance.now(), n = 0, fullAt = 0;
setInterval(() => {
  const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; n++;
  if (!wss.clients.size) return; // nobody watching: the battle waits
  battle.step(dt);
  // Events go out before the facts they lead to, so nothing is applied twice.
  if (n % 2 === 0 || battle.dirty) { if (battle.phase === 'FIGHT' || battle.events.length || battle.tapped || battle.dirty || n % 10 === 0) { const f = JSON.stringify(battle.frame()); battle.events = []; battle.tapped = false; wss.clients.forEach(ws => send(ws, f)); } }
  if (battle.dirty || now - fullAt > 3000) { battle.dirty = false; fullAt = now; wss.clients.forEach(full); }
}, 33);
setInterval(() => wss.clients.forEach(ws => ws.refill?.()), 1000);
setInterval(() => wss.clients.forEach(ws => { if (!ws.live) return ws.terminate(); ws.live = false; ws.ping(); }), 15_000);

// Browsers try IPv6 first for "localhost", and stall for seconds if nothing answers there.
if (HOST === '127.0.0.1' || lan) serve('::1').on('error', () => {});
serve(HOST, () => {
  console.log(`Meme Battle: http://127.0.0.1:${PORT}`);
  if (lan) for (const x of Object.values(os.networkInterfaces()).flat()) if (x.family === 'IPv4' && !x.internal) console.log(`Friends on your Wi-Fi: http://${x.address}:${PORT}`);
});
