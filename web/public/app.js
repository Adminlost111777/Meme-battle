import { drawMeme } from './art.js';
import { World } from './world.js';
import { IDS, HP, TAP_RATE, RING, SUPER_TAPS, POWERS } from './powers.js';
const R = await (await fetch('/roster.json')).json();
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)], app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), count = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, NAME = Object.fromEntries(R.memes.map(m => [m.id, m.name])), SHORT = { tung: 'Tung Tung', sheru: 'Sheru Bhai', tralalero: 'Tralalero', ballerina: 'Ballerina', patapim: 'Brr Brr', banana: 'Chimpanzini', lirili: 'Lirili', chai: 'Chai Don' }, meme = id => R.memes.find(m => m.id === id);
// Per tab, so each tab is its own voter.
const token = sessionStorage.token ??= [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
let name = localStorage.name ?? '', muted = localStorage.muted === '1';
let g = null, ws = null, joined = sessionStorage.joined === '1', screen = '', endsAt = 0, pick = '', leader = '', tapped = 0, saved = 0, tide = false, tokens = TAP_RATE, tokensAt = 0, tapAt = 0, heat = 0, votes = {}, phase = '', combo = 0, fuel = 0, streak = 0, counted = 99;

// ---- sound ----
let ac;
function tone(hz, at, len, vol, slide = 1, type = 'sine') {
  const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * slide, t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
function play(k) {
  if (muted || !joined || document.hidden || !navigator.userActivation?.hasBeenActive) return; ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume();
  if (k === 'tung') [150, 150, 115].forEach((h, i) => tone(h * 2, i * .24, .3, .5, .45));
  if (k === 'hit') tone(170, 0, .12, .12, .4, 'square');
  if (k === 'pow') tone(220, 0, .35, .16, 3, 'sawtooth');
  if (k === 'ko') { tone(300, 0, .4, .25, .2, 'square'); tone(90, .05, .4, .5, .5); }
  if (k === 'pop') tone(500, 0, .08, .1, 2);
  if (k === 'tap') tone(330 + heat * 420, 0, .06, .12, 1.5, 'triangle');
  if (k === 'mine') [660, 990].forEach((h, i) => tone(h, i * .09, .2, .25));
  if (k === 'count') tone(440, 0, .18, .3, 1, 'triangle');
  if (k === 'go') tone(880, 0, .5, .35, 1.1, 'triangle');
  if (k === 'combo') [523, 659, 880].forEach((h, i) => tone(h, i * .06, .16, .22, 1.2, 'triangle'));
  if (k === 'ready') [440, 660, 880, 1320].forEach((h, i) => tone(h, i * .07, .22, .22));
  if (k === 'win') [523, 659, 784, 1047].forEach((h, i) => tone(h, i * .13, .5, .2));
}

// ---- the arena picture ----
const world = new World({ calm, play }); let drawn = false; world.super = () => { fuel = 0; };
world.init().then(() => { drawn = true; if (g) world.sync(g); }, e => { console.error(e); world.host.innerHTML = '<p class="nogl">This browser can\'t draw the arena, but your votes still count.</p>'; });

// ---- network ----
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
function connect() {
  const s = ws = new WebSocket(location.origin.replace('http', 'ws') + '/play');
  s.onopen = () => { toast(''); if (joined) send({ t: 'hi', token, name }); };
  s.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.t === 'full') { s.onclose = null; return toast('So many people are here that the arena is full. Refresh in a minute.'); }
    endsAt = performance.now() + m.left * 1000;
    if (m.t === 'm') { g = m; world.me = m.you; if (drawn) world.sync(m); render(); } else { if (drawn) world.frame(m); hud(m); }
  };
  s.onclose = () => { toast('Connection lost. Reconnecting…'); setTimeout(connect, 1200); };
}
let toastTimer;
function toast(s, ms) { clearTimeout(toastTimer); $('#toast').hidden = !s; $('#toast').textContent = s; if (ms) toastTimer = setTimeout(toast, ms, ''); }

// ---- pieces ----
const cv = (id, extra = '') => `<canvas data-m="${id}" ${extra} aria-hidden="true"></canvas>`;
const paint = el => $$('canvas[data-m]', el).forEach(c => drawMeme(c, c.dataset.m, { left: 'left' in c.dataset, swing: +(c.dataset.swing ?? 0) }));
function set(el, html) { // only touches the page when something changed, and keeps keyboard focus
  if (!el || el._html === html) return; el._html = html; const f = el.contains(document.activeElement) ? document.activeElement.dataset : null;
  el.innerHTML = html; paint(el); if (f?.act) $$(`[data-act="${f.act}"]`, el).find(b => b.dataset.v === f.v)?.focus();
}
const soundBtn = () => `<button class="quiet" data-act="mute">${muted ? 'Sound off' : 'Sound on'}</button>`;
function render() { const next = joined ? 'arena' : 'home'; if (next !== screen) { screen = next; app.innerHTML = ''; phase = ''; (joined ? arena : home)(); scrollTo(0, 0); } if (joined && g) facts(); else if (g) set($('#on'), `<i></i>Live now, ${count(g.online, 'person')} watching`.replace('persons', 'people')); }

// ---- landing page ----
function home() {
  app.innerHTML = `<div class="wrap"><header class="top"><a class="brand" href="/">${document.body.dataset.studio}</a><a class="quiet" href="/games/meme-battle">How to play</a>${soundBtn()}</header><section class="hero"><div><h1>MEME<br>BATTLE</h1>
    <p class="lead">Eight memes, one battle, the whole world voting. Every tap adds another copy of your fighter. Tap fast to keep it on top.</p>
    <form class="play"><button class="btn pink start">START</button><label for="nm">Your name, if you like. It shows on the characters you add</label><input id="nm" maxlength="14" autocomplete="off" placeholder="What should we call you?"></form></div>
    <div><div class="frame live"><p id="on"></p></div></div></section></div>`;
  paint(app); $('.live').prepend(world.host); $('#nm').value = name;
}

// ---- arena ----
function arena() {
  app.innerHTML = `<div id="game"><div class="view"><div class="over topbar"><div><span id="alive"></span><div id="feed"></div></div><div id="clock" data-clock role="timer"></div><div>${soundBtn()}<button class="quiet" data-act="me">My name</button></div></div><div class="over" id="msg" aria-live="polite"></div><form id="sheet" hidden><label for="nm">Your name</label><input id="nm" maxlength="14" autocomplete="off"><button class="btn pink">Done</button><button type="button" class="quiet" data-act="leave">Leave the battle</button></form></div>
    <div class="ballot"><div class="votes">${IDS.map(id => `<button data-act="vote" data-v="${id}" style="--c:#${({ tung: 'ffb347', sheru: 'ffd84d', tralalero: '4db8ff', ballerina: 'ff7ac0', patapim: '7be36a', banana: 'fff04d', lirili: '7dffe0', chai: 'ff7038' })[id]}">${cv(id)}<span class="n"></span><b>${SHORT[id]}</b><span class="meter"><i></i></span></button>`).join('')}</div><div class="pads"><button id="tap" data-act="tap"><i></i><b></b><small></small></button><button id="super" data-act="super" disabled><i></i><b>SUPER</b><small></small></button></div></div></div>`;
  paint(app); $('.view').prepend(world.host); $('#nm').value = name;
}
let sayTimer;
function say(html, ms) { clearTimeout(sayTimer); const m = $('#msg'); if (!m) return; set(m, html); if (ms) sayTimer = setTimeout(() => set($('#msg'), ''), ms); }
/** Before the fight: pick, tap, then 3, 2, 1. */
const getReady = () => { if (counted > 3) say(`${pick ? 'Start tapping!' : 'Pick your fighter!'}<small>Fight starts in <span data-clock></span></small>`); };
function facts() {
  if (phase !== g.phase) {
    if (phase === 'WIN' || !phase) tapped = 0; tapped += g.phase === 'READY' ? saved : 0; if (g.phase === 'READY') saved = 0; phase = g.phase;
    if (phase === 'READY') { counted = 99; getReady(); }
    if (phase === 'FIGHT') { say('FIGHT!', 1600); play('go'); play('tung'); }
    if (phase === 'WIN') { const w = g.winner; const won = pick === w.id; if (pick) streak = won ? streak + 1 : 0; play('win'); say(`${won ? 'You win!' : `${NAME[w.id]} wins!`}<small>${won ? `${NAME[w.id]} keeps the crown. ${streak > 1 ? `${streak} wins in a row!` : ''}<br>` : pick ? 'Tap faster to win the next one!<br>' : ''}${count(w.votes, 'tap')}, ${count(w.kos, 'knockout')}</small>${w.fans.length ? `<small class="fans">Top tappers: ${w.fans.map(f => `${f[2] === g.you ? 'You' : esc(f[0])} ${f[1]}`).join(', ')}</small>` : ''}`); }
  }
  $$('.votes button').forEach(b => { b.title = `${NAME[b.dataset.v]}, ${count(g.wins[b.dataset.v], 'win')} so far`; });
}
function hud(f) {
  if (screen !== 'arena') return; leader = f.top; if (f.ring > RING.max - 60) tide = false; else if (!tide && phase === 'FIGHT') { tide = true; say('The tide is coming in!', 2200); }
  const left = f.p.filter(p => p[7]).length;
  $('#alive').textContent = `${left} left, ${g ? g.online : 1} online`;
  for (const [id, , , hp, , , n, alive] of f.p) { const b = $(`.votes [data-v="${id}"]`), out = !alive && phase === 'FIGHT', s = $('.n', b); b.disabled = out; b.classList.toggle('ahead', id === leader); b.classList.toggle('mine', id === pick); $('.meter i', b).style.width = hp / HP * 100 + '%'; const t = out ? 'Out' : '' + n; if (s.textContent !== t) { s.textContent = t; if (n > (votes[id] ?? 0) && !calm) s.animate([{ transform: 'scale(1.6)' }, { transform: 'none' }], 250); } votes[id] = n; }
  const now = performance.now(); set($('#feed'), world.feed.filter(x => now - x[0] < 5000).map(([, a, b]) => `<div>${a ? `<b class="gold">${NAME[a]}</b> beat ${NAME[b]}` : `${NAME[b]} was washed away`}</div>`).join(''));
}

// ---- input ----
/** Every tap is one vote. Tapping a card also makes it your pick, so the big button and Space work for it too. */
function tap(id) {
  if (!id || $(`.votes [data-v="${id}"]`)?.disabled) return; pick = world.pick = id; if (phase === 'READY') getReady();
  const now = performance.now(); tokens = Math.min(TAP_RATE, tokens + (now - tokensAt) / 1000 * TAP_RATE); tokensAt = now; if (tokens < 1) return; tokens--;
  send({ t: 'vote', for: id }); if (phase === 'WIN') saved++; else { tapped++; if (++fuel === SUPER_TAPS) play('ready'); } combo = now - tapAt < 700 ? combo + 1 : 1; tapAt = now; heat = Math.min(1, heat + .09); play('tap'); if (drawn && phase !== 'WIN') world.tap(id, heat);
  const shout = { 15: 'NICE!', 30: 'ON FIRE!', 60: 'UNSTOPPABLE!' }[combo] ?? (combo % 50 === 0 ? 'LEGEND!' : ''); if (shout) { play('combo'); if (drawn) world.cheer(id, `${shout} x${combo}`); }
  if (!calm) for (const el of [$('#tap'), $(`.votes [data-v="${id}"]`)]) el.animate([{ transform: 'scale(.94)' }, { transform: 'none' }], 110);
}
/** Charged up by tapping: sets off your fighter's power right now. */
function unleash() { if (fuel >= SUPER_TAPS && pick && phase === 'FIGHT') send({ t: 'super', for: pick }); }
// Taps count the moment a finger lands, and several fingers work at once.
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act="tap"],[data-act="vote"]'); if (b && e.button === 0) tap(b.dataset.v ?? pick); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const v = b.dataset.v;
  if (b.dataset.act === 'mute') { muted = !muted; localStorage.muted = muted ? '1' : '0'; b.textContent = muted ? 'Sound off' : 'Sound on'; }
  if (b.dataset.act === 'leave') { sessionStorage.removeItem('joined'); location.href = '/games/meme-battle'; }
  if (b.dataset.act === 'super') unleash();
  if (b.dataset.act === 'me') $('#sheet').hidden = !$('#sheet').hidden;
  if (e.detail === 0 && /^(vote|tap)$/.test(b.dataset.act)) tap(v ?? pick); // keyboard and screen readers
});
document.addEventListener('input', e => { if (e.target.id === 'nm') name = localStorage.name = e.target.value; });
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id === 'sheet') { send({ t: 'me', name }); e.target.hidden = true; return; }
  joined = true; sessionStorage.joined = '1'; send({ t: 'hi', token, name }); render();
});
document.addEventListener('keydown', e => {
  if (!joined || e.target.closest('input') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ' && !e.target.closest('.topbar,#sheet')) { e.preventDefault(); if (!e.repeat) tap(pick); } // holding it down doesn't count
  if (!e.repeat && e.key.toLowerCase() === 's') unleash();
  if (!e.repeat && /^[1-8]$/.test(e.key)) tap(IDS[e.key - 1]);
});
document.addEventListener('keyup', e => { if (e.key === ' ' && joined && !e.target.closest('input,.topbar,#sheet')) e.preventDefault(); });

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const left = Math.ceil(Math.max(0, endsAt - now) / 1000); for (const c of $$('[data-clock]')) if (c.textContent !== '' + left) { c.textContent = left; if (c.id) c.classList.toggle('hot', phase === 'FIGHT' && left <= 10); }
  if (joined && phase === 'READY' && left <= 3 && left > 0 && left < counted) { counted = left; say(`<span class="count">${left}</span>`); play('count'); }
  const dt = Math.min(.1, (now - last) / 1000); last = now; heat = Math.max(0, heat - dt * .45);
  const big = $('#tap'); if (!big) return; const out = pick && $(`.votes [data-v="${pick}"]`).disabled, idle = now - tapAt > 1500, who = SHORT[pick], behind = (votes[leader] ?? 0) - (votes[pick] ?? 0);
  const [head, note] = !pick ? ['Pick a fighter', 'Then tap as fast as you can'] : out ? [`${who} is out!`, 'Pick another fighter and keep tapping'] : phase === 'WIN' ? [`TAP for ${who}`, saved ? `${count(saved, 'tap')} saved for the next battle` : 'Taps now count for the next battle']
    : [idle ? `Keep tapping for ${who}!` : `TAP! TAP! ${who}`, `${pick === leader ? 'You have the crown. Don\'t stop!' : `${behind + 1} more to take the crown.`} Your taps: ${tapped}${combo > 9 && !idle ? `. Combo x${combo}!` : ''}`];
  if ($('b', big).textContent !== head) $('b', big).textContent = head; if ($('small', big).textContent !== note) $('small', big).textContent = note;
  big.disabled = !pick || !!out; big.classList.toggle('idle', !!pick && !out && idle); $('i', big).style.transform = `scaleX(${heat.toFixed(2)})`;
  const sup = $('#super'), full = fuel >= SUPER_TAPS, tip = full ? (pick ? POWERS[pick].power : 'Ready!') : `${SUPER_TAPS - fuel} more taps`; sup.disabled = !full || !pick || !!out || phase !== 'FIGHT'; sup.classList.toggle('full', !sup.disabled); $('i', sup).style.transform = `scaleX(${Math.min(1, fuel / SUPER_TAPS)})`; if ($('small', sup).textContent !== tip) $('small', sup).textContent = tip;
}
addEventListener('resize', () => paint(app));
render(); connect(); requestAnimationFrame(frame);
