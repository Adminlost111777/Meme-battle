// The website around the games: page templates, the list of games, and which files may be served.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

export const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', woff2: 'font/woff2',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', ico: 'image/x-icon', wasm: 'application/wasm', data: 'application/octet-stream', bundle: 'application/octet-stream', unityweb: 'application/octet-stream', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', ogg: 'audio/ogg', txt: 'text/plain; charset=utf-8', xml: 'application/xml' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), read = f => JSON.parse(readFileSync(f, 'utf8'));
const walk = dir => !existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true }).flatMap(e => e.name.startsWith('.') ? [] : e.isDirectory() ? walk(join(dir, e.name)).map(f => e.name + '/' + f) : e.isFile() ? [e.name] : []);
const paras = list => [].concat(list ?? []).map(p => `<p>${esc(p)}</p>`).join('');

/** Every folder in games/ with a game.json is a game. A mistake in one never takes the others down. */
export function loadGames(dir, warn = console.warn) {
  return readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()).flatMap(({ name: id }) => {
    try {
      if (!existsSync(join(dir, id, 'game.json'))) return [];
      if (!/^[a-z0-9-]+$/.test(id)) throw Error('the folder name may only use a-z, 0-9 and -');
      const g = read(join(dir, id, 'game.json')); if (!g.title) throw Error('game.json has no "title"');
      const unity = existsSync(join(dir, id, 'unity', 'index.html')); if (!unity && id !== 'meme-battle') throw Error('unity/index.html is missing');
      return [{ order: 100, ...g, id, unity, dir: join(dir, id), shots: walk(join(dir, id, 'screenshots')).filter(f => /\.(png|jpe?g|webp|gif)$/i.test(f)).sort() }];
    } catch (e) { warn(`Skipped games/${id}: ${e.message}`); return []; }
  }).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}
/** Files belonging to games: address -> { file, type, encoding }. Anything not listed here can't be fetched. */
export function gameFiles(games) {
  const out = new Map();
  for (const g of games) for (const sub of ['screenshots', 'unity']) for (const f of walk(join(g.dir, sub))) {
    const packed = /\.(gz|br)$/.exec(f), bare = packed ? f.slice(0, -packed[0].length) : f, file = join(g.dir, sub, f);
    out.set(`/game-files/${g.id}/${sub}/${f}`, { file, size: statSync(file).size, type: TYPES[extname(bare).slice(1).toLowerCase()] ?? 'application/octet-stream', encoding: packed && { gz: 'gzip', br: 'br' }[packed[1]] });
  }
  return out;
}

// Google's tag, on every page straight after <head>. The game's own page, public/meme-battle.html, has a copy.
const GOOGLE_TAG = `<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-P2K3T8S6"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>`;

export function buildPages(site, games) {
  const S = esc(site.studio), shot = (g, i = 0) => `/game-files/${g.id}/screenshots/${g.shots[i].split('/').map(encodeURIComponent).join('/')}`;
  const cover = (g, eager) => g.shots.length ? `<img src="${shot(g)}" alt="${esc(g.title)} being played" ${eager ? '' : 'loading="lazy"'}>` : `<span class="nopic">${esc(g.title)}</span>`;
  const page = (path, title, about, body, { cls = '', script = '' } = {}) => {
    const nav = (href, name) => `<a href="${href}"${path === href || (href === '/games' && path.startsWith('/games/')) ? ' aria-current="page"' : ''}>${name}</a>`;
    return `<!DOCTYPE html>
<html lang="en"><head>
${GOOGLE_TAG}
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${path === '/' ? `${S}: free browser games` : `${esc(title)} | ${S}`}</title><meta name="description" content="${esc(about)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta name="theme-color" content="#0a6a88">
<link rel="icon" href="/icon-192.png" type="image/png"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/baloo2.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/site.css"></head>
<body class="site ${cls}"><a class="skip" href="#main">Skip to content</a>
<header class="wrap bar"><a class="brand" href="/"><img src="/icon-192.png" alt="" width="44" height="44">${S}</a><nav aria-label="Main">${nav('/', 'Home')}${nav('/games', 'Play Games')}${nav('/about', 'About')}${nav('/contact', 'Contact')}</nav></header>
<main id="main">${body}</main>
<footer><div class="wrap foot"><span>© ${new Date().getFullYear()} ${S}</span><nav aria-label="Legal">${nav('/privacy', 'Privacy Policy')}${nav('/terms', 'Terms')}</nav></div></footer>${script}</body></html>`;
  };
  const card = g => `<li><a class="game" href="/games/${g.id}"><span class="pic">${cover(g)}</span><b>${esc(g.title)}</b><span>${esc(g.tagline)}</span></a><a class="btn pink" href="/play/${g.id}" aria-label="Play ${esc(g.title)}">Play</a></li>`;
  const grid = list => list.length ? `<ul class="games">${list.map(card).join('')}</ul>` : '<p>The first game is on its way.</p>';
  const text = (path, title, about, body) => page(path, title, about, `<section class="band text"><div class="wrap"><h1>${esc(title)}</h1>${body}</div></section>`);
  const first = games[0], pages = new Map();

  pages.set('/', page('/', site.studio, site.tagline, `${first ? `<section class="wrap star"><div><h1>${esc(first.title)}</h1><p class="lead">${esc(first.tagline)}</p><p class="acts"><a class="btn pink" href="/play/${first.id}">Play now</a><a class="btn pale" href="/games/${first.id}">How to play</a></p></div><a class="frame shot" href="/play/${first.id}" aria-label="Play ${esc(first.title)}">${cover(first, true)}</a></section>` : ''}
    <section class="band"><div class="wrap"><h2>Our games</h2>${grid(games)}</div></section>
    <section class="wrap close"><h2>${esc(site.tagline)}</h2>${paras([].concat(site.about)[0])}<p><a class="btn" href="/about">About the studio</a></p></section>`));
  pages.set('/games', page('/games', 'Play Games', `Play free browser games by ${site.studio}.`, `<section class="wrap head"><h1>Play Games</h1><p class="lead">Free, and right here in your browser.</p></section><section class="band"><div class="wrap">${grid(games)}</div></section>`));

  for (const g of games) {
    const pairs = o => Object.entries(o ?? {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    pages.set('/games/' + g.id, page('/games/' + g.id, g.title, g.tagline ?? '', `<section class="wrap star"><div><h1>${esc(g.title)}</h1><p class="lead">${esc(g.tagline)}</p><p class="acts"><a class="btn pink" href="/play/${g.id}">Play now</a></p></div><a class="frame shot" href="/play/${g.id}" aria-label="Play ${esc(g.title)}">${cover(g, true)}</a></section>
      <section class="band"><div class="wrap two"><div><h2>About the game</h2>${paras(g.description)}${g.facts ? `<dl>${pairs(g.facts)}</dl>` : ''}</div>
      <div>${g.howToPlay ? `<h2>How to play</h2><ol>${g.howToPlay.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}${g.controls ? `<h3>Controls</h3><dl>${pairs(g.controls)}</dl>` : ''}${g.note ? `<p>${esc(g.note)}</p>` : ''}</div></div></section>
      ${g.shots.length > 1 ? `<section class="wrap shots"><h2>Screenshots</h2><div>${g.shots.map((_, i) => `<a href="${shot(g, i)}"><img src="${shot(g, i)}" alt="${esc(g.title)}, screenshot ${i + 1}" loading="lazy"></a>`).join('')}</div></section>` : ''}
      ${g.characters ? '<section class="cast wrap"><h2>Meet the eight characters</h2><div class="cards" id="cast"></div></section>' : ''}`, g.characters ? { script: '<script type="module" src="/cast.js"></script>' } : {}));
    if (g.unity) {
      const w = +g.width || 16, h = +g.height || 9;
      pages.set('/play/' + g.id, page('/play/' + g.id, `Play ${g.title}`, g.tagline ?? '', `<section class="wrap stage" style="--ar:${w / h}"><div class="frame shot"><iframe id="unity" src="/game-files/${g.id}/unity/index.html" title="${esc(g.title)}" allow="fullscreen; autoplay; gamepad" allowfullscreen></iframe></div>
        <div class="under"><h1>${esc(g.title)}</h1><button class="btn" id="full">Full screen</button><a class="btn pale" href="/games/${g.id}">How to play</a></div></section>`, { script: `<script>const f=document.getElementById('unity'),b=document.getElementById('full');if(f.requestFullscreen)b.onclick=()=>f.requestFullscreen().then(()=>f.focus());else b.hidden=true;f.onload=()=>f.focus()</script>` }));
    }
  }
  const links = Object.entries(site.links ?? {}).filter(([, u]) => /^https?:\/\//.test(u)), mail = site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : '';
  pages.set('/about', text('/about', 'About', `About ${site.studio}.`, `${paras(site.about)}<h2>What we care about</h2><ul><li><b>Instant play.</b> Open the page and you're in.</li><li><b>Any screen.</b> We build for phones as well as computers.</li><li><b>Playing together.</b> Our battles are shared by everyone online.</li></ul><p><a class="btn pink" href="/games">Play our games</a></p>`));
  pages.set('/contact', text('/contact', 'Contact', `Contact ${site.studio}.`, mail || links.length ? `<p>Found a bug, have an idea, or want to work with us? We'd like to hear from you.</p>${mail ? `<p class="mail">${mail}</p>` : ''}${links.length ? `<ul>${links.map(([n, u]) => `<li><a href="${esc(u)}" rel="noopener">${esc(n)}</a></li>`).join('')}</ul>` : ''}<p>If you're reporting a bug, tell us which game, and which phone or browser you were using.</p>` : '<p>Our contact details will be here soon.</p>'));
  const ask = 'See the <a href="/contact">Contact page</a>.', updated = '<p><b>Last updated:</b> 29 December 2026</p>';
  pages.set('/privacy', text('/privacy', 'Privacy Policy', `How ${site.studio} handles your information.`, `${updated}<p>You can play without an account, and we don't ask for your real name, email address or phone number.</p>
    <h2>What Meme Battle uses</h2><ul><li><b>The name you type.</b> It's sent to our server and shown to everyone watching the battle, so please don't use your real name.</li><li><b>Your taps.</b> They're sent to our server to run the battle.</li><li><b>A random code for your browser tab.</b> It lets you carry on after a refresh.</li></ul><p>The server keeps these in memory only while you play and for the current battle. We don't save them to a database.</p>
    <h2>What stays on your device</h2><p>Your browser remembers your name and sound setting for next time. Clearing this site's data in your browser removes them. Other games on this site may save progress on your device in the same way.</p>
    <h2>Cookies, ads and tracking</h2><p>Our pages load Google Tag Manager, a Google service that helps us measure how the site is used. Google receives your IP address, browser details and the page you visit, and tools run through it may set cookies. You can read <a href="https://policies.google.com/privacy" rel="noopener">Google's privacy policy</a>, and you can block cookies in your browser and still play.</p>
    <h2>Technical information</h2><p>As with any website, your IP address and browser details reach our server and the company that hosts it. The host may keep them in its logs for security and to keep the site running.</p>
    <h2>Children</h2><p>Children can play without giving us personal information. Please help them choose a made-up name.</p>
    <h2>Changes and questions</h2><p>If this policy changes, we'll update this page and the date at the top. Questions? ${ask}</p>`));
  pages.set('/terms', text('/terms', 'Terms', `Terms for using ${site.studio}.`, `${updated}<p>By using this website or playing our games, you agree to these terms.</p>
    <h2>Playing fair</h2><ul><li>Don't use bots, scripts or auto-clickers.</li><li>Don't use names that are hateful, sexual, threatening, or that pretend to be someone else.</li><li>Don't try to break, overload or get around the security of the site.</li></ul><p>We may block anyone who does.</p>
    <h2>Our games</h2><p>The games are free, for your personal enjoyment. You're welcome to share screenshots and videos of them. Please don't copy the games or their artwork and publish them as your own.</p>
    <h2>No guarantees</h2><p>We offer the site as it is. Games may change, have bugs, or go offline, and results and scores may be lost. As far as the law allows, we aren't responsible for losses that come from using the site. Nothing here takes away rights the law gives you.</p>
    <h2>Changes and questions</h2><p>If these terms change, we'll update this page and the date at the top. Questions? ${ask}</p>`));
  pages.set('404', page('404', 'Page not found', 'This page does not exist.', '<section class="wrap head lost"><h1>Washed away</h1><p class="lead">The tide took this page.</p><p class="acts"><a class="btn pink" href="/games">Play a game</a></p></section>'));
  return pages;
}
