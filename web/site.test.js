import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadGames, gameFiles, buildPages } from './site.js';
const site = JSON.parse(readFileSync(new URL('./site.json', import.meta.url))), real = loadGames(new URL('./games', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
function folder(t) { const d = mkdtempSync(join(tmpdir(), 'games-')); t.after(() => rmSync(d, { recursive: true })); return (path, body = '') => { mkdirSync(join(d, path, '..'), { recursive: true }); writeFileSync(join(d, path), body); return d; }; }

test('every page exists, and every link on the site leads somewhere', () => {
  const pages = buildPages(site, real); for (const p of ['/', '/games', '/games/meme-battle', '/about', '/contact', '/privacy', '/terms']) assert.ok(pages.has(p), p);
  const files = gameFiles(real), ok = u => pages.has(u) || files.has(u) || u === '/play/meme-battle' || /\.(css|js|png|woff2|webmanifest)$/.test(u);
  for (const [p, html] of pages) for (const [, u] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) assert.ok(ok(decodeURIComponent(u)), `${p} links to ${u}`);
});
test('every page has the Google tag once, straight after <head>', () => {
  const pages = buildPages(site, real); pages.set('/play/meme-battle', readFileSync(new URL('./public/meme-battle.html', import.meta.url), 'utf8'));
  for (const [p, html] of pages) { assert.match(html, /<head>\s*<script async src="https:\/\/www\.googletagmanager\.com\/gtm\.js\?id=GTM-P2K3T8S6"><\/script>/, p); assert.equal(html.split('googletagmanager.com').length, 2, p); }
});
test('a Unity build shows up by itself, with the right file types', t => {
  const put = folder(t); put('sky-run/game.json', '{"title":"Sky <Run>","width":960,"height":600}'); put('sky-run/unity/Build/a.wasm.br', 'x'); put('sky-run/unity/Build/a.data.gz', 'x'); put('sky-run/unity/Build/a.framework.js.gz', 'x'); const d = put('sky-run/unity/index.html', '<p>');
  const games = loadGames(d), files = gameFiles(games), at = f => files.get('/game-files/sky-run/unity/' + f), play = buildPages(site, games).get('/play/sky-run');
  assert.deepEqual([at('Build/a.wasm.br').type, at('Build/a.wasm.br').encoding], ['application/wasm', 'br']); assert.equal(at('Build/a.data.gz').encoding, 'gzip'); assert.match(at('Build/a.framework.js.gz').type, /javascript/);
  assert.match(play, /<iframe/); assert.ok(!play.includes('<Run>')); assert.ok(!files.has('/game-files/sky-run/game.json'));
});
test('a broken game is skipped with a reason, and the rest still work', t => {
  const put = folder(t), said = []; put('bad/game.json', '{oops'); put('empty/game.json', '{"title":"No build"}'); put('Bad Name/game.json', '{"title":"x"}'); put('good/unity/index.html'); const d = put('good/game.json', '{"title":"Good"}');
  assert.deepEqual(loadGames(d, m => said.push(m)).map(g => g.id), ['good']); assert.equal(said.length, 3);
});
test('contact details show only when they are filled in', () => { const c = e => buildPages({ ...site, email: e, links: { X: 'javascript:1' } }, []).get('/contact'); assert.match(c(''), /soon/); assert.match(c('hi@example.com'), /mailto:hi@example.com/); assert.ok(!c('').includes('javascript:')); });
