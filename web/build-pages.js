// Makes a static copy of the website for GitHub Pages, which can't run server.js.
//   node build-pages.js <folder>
// The battle then runs inside each visitor's own browser, against computer players.
//   BASE=/Meme-battle            the address the site lives under (this is the default)
//   SERVER=https://my-host.com   play the shared online battle on that server instead
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGames, gameFiles, buildPages } from './site.js';

const here = f => fileURLToPath(new URL(f, import.meta.url)), text = f => readFileSync(here(f), 'utf8');
const out = process.argv[2] || here('./dist'), BASE = (process.env.BASE ?? '/Meme-battle').replace(/\/$/, ''), SERVER = (process.env.SERVER ?? '').replace(/\/$/, ''), solo = !SERVER;
if (existsSync(out) && readdirSync(out).length) throw Error(`${out} isn't empty. Pick a new folder.`);
const put = (f, body) => { const to = join(out, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, body); };
/** Every replacement must find its text, so a later edit to the site can't silently break this copy. */
const swap = (s, ...pairs) => pairs.reduce((t, [a, b]) => { if (!t.includes(a)) throw Error('build-pages.js: text not found: ' + a); return t.replaceAll(a, () => b); }, s);
const links = html => html.replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`);

// ---- pages ----
const site = JSON.parse(text('./site.json')), games = loadGames(here('./games')), battle = games.find(g => g.id === 'meme-battle');
if (solo) {
  site.about = site.about.map(p => p.replace('while everyone watching taps to decide who wins', 'while you tap to decide who wins'));
  Object.assign(battle, { tagline: 'Eight memes. One battle. You tap.', note: 'Computer players tap too, so you always have rivals.', facts: { ...battle.facts, Players: 'You against computer players' } });
  battle.description = battle.description.map(p => p.replace('and everyone online watches the same battle. Pick', 'and computer players tap for their favourites. Pick').replace('someone else takes it', 'another fighter takes it'));
}
const pages = buildPages(site, games);
if (solo) {
  pages.set('/about', swap(pages.get('/about'), ['<li><b>Playing together.</b> Our battles are shared by everyone online.</li>', '']));
  pages.set('/privacy', swap(pages.get('/privacy'),
    ["It's sent to our server and shown to everyone watching the battle, so please don't use your real name.", 'It stays in your browser and is only shown to you.'],
    ["They're sent to our server to run the battle.", 'The battle runs in your browser, so they stay there too.'],
    ["The server keeps these in memory only while you play and for the current battle. We don't save them to a database.", 'None of these are sent to us.'],
    ['your IP address and browser details reach our server and the company that hosts it. The host', 'your IP address and browser details reach the company that hosts it, GitHub. The host']));
}
for (const [url, html] of pages) put(url === '404' ? '404.html' : join(url, 'index.html'), links(html));
let play = swap(text('./public/meme-battle.html'), ['{{studio}}', site.studio.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)], ['"/lib/', `"${BASE}/lib/`]);
if (solo) play = swap(play, ['Meme Battle: the whole world votes', 'Meme Battle: tap for your fighter'], ['one endless battle, the whole world voting. Every vote', 'one endless battle. Every tap'], ['One battle. The whole world votes.', 'One battle. You tap.']);
put('play/meme-battle/index.html', links(play));

// ---- files ----
cpSync(here('./public'), out, { recursive: true, filter: f => !f.endsWith('meme-battle.html') });
for (const [url, f] of gameFiles(games)) { if (f.encoding) throw Error(`${url}: GitHub Pages can't serve compressed Unity builds. Turn compression off in Unity.`); mkdirSync(dirname(join(out, url)), { recursive: true }); cpSync(f.file, join(out, url)); }
put('lib/pixi.mjs', readFileSync(here('./node_modules/pixi.js/dist/pixi.min.mjs'))); put('lib/pixi-filters.mjs', readFileSync(here('./node_modules/pixi-filters/dist/pixi-filters.mjs')));
put('site.webmanifest', swap(text('./public/site.webmanifest'), ['"start_url":"/"', `"start_url":"${BASE}/"`], ['"src":"/', `"src":"${BASE}/`]));
put('cast.js', swap(text('./public/cast.js'), ["'/roster.json'", `'${BASE}/roster.json'`]));
put('style.css', swap(text('./public/style.css'), ['url(/baloo2', `url(${BASE}/baloo2`]));
put('.nojekyll', '');

let app = swap(text('./public/app.js'), ["'/roster.json'", `'${BASE}/roster.json'`], ['href="/', `href="${BASE}/`], ["'/games/meme-battle'", `'${BASE}/games/meme-battle'`]);
const socket = "new WebSocket(location.origin.replace('http', 'ws') + '/play')";
if (solo) {
  app = "import { LocalSocket } from './local.js';\n" + swap(app, [socket, 'new LocalSocket()'], ['one battle, the whole world voting. Every', 'one battle, and you decide who wins. Every'],
    ["`<i></i>Live now, ${count(g.online, 'person')} watching`.replace('persons', 'people')", "'<i></i>Battle running now'"], ['`${left} left, ${g ? g.online : 1} online`', '`${left} left`']);
  put('battle.js', swap(text('./battle.js'), ["import { readFileSync } from 'node:fs';\n", ''], ["'./public/powers.js'", "'./powers.js'"], ["JSON.parse(readFileSync(new URL('./public/roster.json', import.meta.url), 'utf8'))", "await (await fetch(new URL('./roster.json', import.meta.url))).json()"]));
  put('local.js', `// Stands in for the server: same messages as server.js, but the battle runs on this page.
import { Battle } from './battle.js';
export class LocalSocket {
  constructor() {
    this.readyState = 0; this.id = 0; const b = this.battle = new Battle(); let last = performance.now(), n = 0, fullAt = 0;
    setTimeout(() => { this.readyState = 1; this.onopen?.(); this.full(); });
    setInterval(() => {
      const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; n++; b.step(dt);
      if (n % 2 === 0 || b.dirty) { const f = b.frame(); b.events = []; b.tapped = false; this.emit(f); }
      if (b.dirty || now - fullAt > 3000) { b.dirty = false; fullAt = now; this.full(); }
    }, 33);
  }
  emit(m) { this.onmessage?.({ data: JSON.stringify(m) }); }
  full() { this.emit({ ...this.battle.full(), you: this.id, online: 1 }); }
  // START begins a fresh battle.
  send(raw) { const m = JSON.parse(raw); if (this.id) this.battle.handle(this.id, m); else if (m.t === 'hi') { this.id = this.battle.join(m.token, m.name); this.battle.ready(); this.full(); } }
}
`);
} else app = swap(app, [socket, `new WebSocket('${SERVER.replace(/^http/, 'ws')}/play')`]);
put('app.js', app);
console.log(`Built ${pages.size + 1} pages in ${out} (${solo ? 'battle runs in the browser' : 'battle on ' + SERVER})`);
