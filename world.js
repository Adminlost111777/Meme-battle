// The arena, drawn on the graphics card with PixiJS. The server says where everyone is; everything here is for show.
import { Application, Container, Sprite, Graphics, Text, BitmapText, TextStyle, TilingSprite, Texture } from 'pixi.js';
import { AdvancedBloomFilter, ShockwaveFilter } from 'pixi-filters';
import { drawAt } from './art.js';
import { WORLD, RING, HP, POWERS } from './powers.js';
const KX = WORLD.w / 1600, KY = WORLD.h / 900; // the beach things below were placed on a 1600 x 900 beach
const SIZE = .52; // every character, fighter or teammate
const INK = '#160a24', FONT = '"Baloo 2",sans-serif', CX = WORLD.w / 2, CY = WORLD.h / 2;
const SHORE = 70, BEACH = { x: 1000, y: 800, w: 4200, h: 2900, k: .6 }; // where the sea meets the sand, and how far the beach goes
export const TINT = { tung: 0xffb347, sheru: 0xffd84d, tralalero: 0x4db8ff, ballerina: 0xff7ac0, patapim: 0x7be36a, banana: 0xfff04d, lirili: 0x7dffe0, chai: 0xff7038 };
const POW = { tung: 'TUNG!', sheru: 'DHISHOOM!', tralalero: 'KICK!', ballerina: 'SPLASH!', patapim: 'STOMP!', banana: 'SLIP!', lirili: 'OUCH!', chai: 'THAPPAD!' };
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return Texture.from(c); };
const css = n => '#' + n.toString(16).padStart(6, '0'), rnd = (a, b) => a + Math.random() * (b - a);

let T; // shared textures
function textures() {
  if (T) return T; T = { cast: {} };
  T.pop = new TextStyle({ fontFamily: FONT, fontWeight: '800', fontSize: 64, fill: '#ffffff', stroke: { color: INK, width: 12, join: 'round' } }); // shared, so letters are drawn once
  T.dot = paint(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffffffb0'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  T.spark = paint(64, 12, x => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, '#fff0'); g.addColorStop(.75, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.beginPath(); x.ellipse(32, 6, 32, 5, 0, 0, 7); x.fill(); });
  T.ring = paint(256, 256, x => { const g = x.createRadialGradient(128, 128, 78, 128, 128, 128); g.addColorStop(0, '#fff0'); g.addColorStop(.72, '#fffc'); g.addColorStop(.8, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
  T.crown = paint(120, 90, x => { x.beginPath(); x.moveTo(14, 78); x.lineTo(8, 24); x.lineTo(36, 46); x.lineTo(60, 10); x.lineTo(84, 46); x.lineTo(112, 24); x.lineTo(106, 78); x.closePath(); x.fillStyle = '#ffc933'; x.fill(); x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = INK; x.stroke(); for (const [a, b, c] of [[34, 64, '#ff4f8b'], [60, 60, '#5ff0d0'], [86, 64, '#ff4f8b']]) { x.beginPath(); x.arc(a, b, 6, 0, 7); x.fillStyle = c; x.fill(); } });
  T.heart = paint(48, 48, x => { x.beginPath(); x.moveTo(24, 42); x.bezierCurveTo(-6, 20, 8, 2, 24, 14); x.bezierCurveTo(40, 2, 54, 20, 24, 42); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 4; x.strokeStyle = INK; x.stroke(); });
  T.bit = paint(12, 18, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 12, 18); });
  T.edge = paint(512, 512, x => { const g = x.createRadialGradient(256, 256, 190, 256, 256, 365); g.addColorStop(0, '#3a180000'); g.addColorStop(1, '#4a1c0899'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); });
  T.floor = paint(BEACH.w * BEACH.k, BEACH.h * BEACH.k, x => { // sand far past the edges, so tall phones and wide screens see beach too
    x.scale(BEACH.k, BEACH.k); x.translate(BEACH.x, BEACH.y); const L = -BEACH.x, R = L + BEACH.w, B = -BEACH.y + BEACH.h; let seed = 7; const rand = (a, b) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);
    let g = x.createLinearGradient(0, SHORE, 0, B); g.addColorStop(0, '#b98350'); g.addColorStop(.07, '#d9a566'); g.addColorStop(.35, '#ecc283'); g.addColorStop(1, '#dba263'); x.fillStyle = g; x.fillRect(L, SHORE - 60, BEACH.w, B);
    x.lineCap = 'round'; for (let i = 0; i < 380; i++) { const y = rand(SHORE + 90, B), X = rand(L, R), w = rand(60, 220); x.beginPath(); x.moveTo(X, y); x.bezierCurveTo(X + w * .3, y - 13, X + w * .6, y + 11, X + w, y); x.lineWidth = rand(3, 7); x.strokeStyle = i % 2 ? '#fff0c433' : '#a86a3426'; x.stroke(); }
    for (let i = 0; i < 9000; i++) { x.fillStyle = ['#fff3cf66', '#a4683855', '#c98d5066'][i % 3]; const q = rand(1.5, 4); x.fillRect(rand(L, R), rand(SHORE + 20, B), q, q); }
    for (const [q, w, col] of [[1, 26, '#a4683838'], [.985, 9, '#fff3cf80'], [.3, 16, '#a4683830'], [.29, 6, '#fff3cf70']]) { x.beginPath(); x.ellipse(CX, CY + 60, 990 * q, 480 * q, 0, 0, 7); x.lineWidth = w; x.strokeStyle = col; x.stroke(); } // the battle ring, drawn in the sand
    x.strokeStyle = INK; x.lineJoin = 'round';
    const shade = (X, Y, w, h) => { x.fillStyle = '#6b3a1c40'; x.beginPath(); x.ellipse(X, Y, w, h, 0, 0, 7); x.fill(); };
    const star = (X, Y, q, col, t) => { X *= KX; Y *= KY; shade(X + 5, Y + 7, q, q * .7); x.save(); x.translate(X, Y); x.rotate(t); x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, d = i % 2 ? q * .48 : q; x.lineTo(Math.cos(a) * d, Math.sin(a) * d); } x.closePath(); x.lineWidth = q * .5; x.strokeStyle = INK; x.stroke(); x.lineWidth = q * .25; x.strokeStyle = col; x.stroke(); x.fillStyle = col; x.fill(); x.fillStyle = '#fff6dc99'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(Math.cos(i * 1.257) * q * .5, Math.sin(i * 1.257) * q * .5, q * .08, 0, 7); x.fill(); } x.restore(); };
    const shell = (X, Y, q, col, t) => { X *= KX; Y *= KY; shade(X + 4, Y + 6, q, q * .6); x.save(); x.translate(X, Y); x.rotate(t); x.lineWidth = 4; x.strokeStyle = INK; x.fillStyle = col; x.beginPath(); x.moveTo(0, q * .8); x.bezierCurveTo(-q * 1.5, -q * .1, -q * .7, -q, 0, -q); x.bezierCurveTo(q * .7, -q, q * 1.5, -q * .1, 0, q * .8); x.fill(); x.stroke(); x.lineWidth = 2.5; for (const i of [-.6, -.2, .2, .6]) { x.beginPath(); x.moveTo(0, q * .7); x.lineTo(q * i, -q * .75); x.stroke(); } x.restore(); };
    const towel = (X, Y, a, b, t) => { X *= KX; Y *= KY; x.save(); x.translate(X, Y); x.rotate(t); x.fillStyle = '#6b3a1c40'; x.fillRect(-54, -92, 124, 204); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(-60, -100 + i * 25, 120, 25); } x.lineWidth = 5; x.strokeStyle = INK; x.strokeRect(-60, -100, 120, 200); x.restore(); };
    const brolly = (X, Y, q, cols) => { X *= KX; Y *= KY; shade(X + q * .35, Y + q * .4, q, q * .85); for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, q, i * Math.PI / 5, (i + 1) * Math.PI / 5); x.closePath(); x.fillStyle = cols[i % 2]; x.fill(); } x.beginPath(); x.arc(X, Y, q, 0, 7); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(X, Y, 9, 0, 7); x.fillStyle = '#ffc23d'; x.fill(); x.stroke(); };
    towel(-150, 520, '#22b8b0', '#fff6dc', .25); brolly(-215, 400, 125, ['#ff6f61', '#fff6dc']); towel(1760, 640, '#ff6f61', '#ffd98a', -.2); brolly(1840, 520, 125, ['#1fa6c4', '#fff6dc']);
    brolly(330, 1110, 135, ['#ffc23d', '#ff6f61']); towel(530, 1150, '#1fa6c4', '#fff6dc', 1.3); brolly(1270, 1190, 135, ['#22b8b0', '#fff6dc']); towel(1060, 1130, '#ffc23d', '#ff6f61', -1.4);
    for (const [X, Y, q, c, t] of [[110, 780, 26, '#ff7a55', .3], [1490, 250, 24, '#ffb03d', 1], [1330, 830, 20, '#ff6f91', 2], [820, 985, 28, '#ff7a55', .9], [-60, 860, 24, '#ffb03d', .2], [1680, 930, 26, '#ff6f91', .5], [420, 260, 22, '#ff6f91', .7], [1120, 215, 20, '#ff7a55', 1.4], [560, 860, 22, '#ffb03d', 2.2]]) star(X, Y, q, c, t);
    for (const [X, Y, q, c, t] of [[75, 330, 19, '#ffd9cf', -.5], [1535, 640, 20, '#fff0d8', .4], [300, 850, 17, '#ffc7d4', .2], [1010, 868, 16, '#fff0d8', -.3], [680, 1050, 20, '#ffd9cf', .6], [1500, 1010, 22, '#ffc7d4', -.4], [700, 235, 17, '#fff0d8', .5], [1290, 420, 15, '#ffd9cf', -.2], [240, 560, 16, '#fff0d8', .8]]) shell(X, Y, q, c, t);
  });
  T.sea = paint(700, 512, x => { const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0b6f9c'); g.addColorStop(.55, '#13a3bd'); g.addColorStop(.9, '#5fd9d2'); g.addColorStop(1, '#a5f0e2'); x.fillStyle = g; x.fillRect(0, 0, 700, 512); x.lineCap = 'round'; for (let i = 0; i < 46; i++) { const X = i * 137 % 640, Y = 20 + i * 71 % 440; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 16, Y - 5, X + 32, Y); x.quadraticCurveTo(X + 44, Y + 4, X + 56, Y); x.lineWidth = 2; x.strokeStyle = '#ffffff40'; x.stroke(); } });
  T.foam = paint(1024, 96, x => { const edge = o => { x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 1024; i += 8) x.lineTo(i, 48 + o + 13 * Math.sin(i * Math.PI / 128) + 7 * Math.sin(i * Math.PI / 51.2 + 1)); x.lineTo(1024, 0); x.closePath(); }; edge(22); x.fillStyle = '#8b562c40'; x.fill(); edge(10); x.fillStyle = '#ffffffe8'; x.fill(); edge(-8); x.fillStyle = '#a5f0e2'; x.fill(); });
  T.palm = paint(420, 420, x => { x.translate(210, 210); x.lineJoin = x.lineCap = 'round'; for (let k = 0; k < 9; k++) { x.save(); x.rotate(k * .698 + (k % 2) * .14); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(85, -62, 196, -8); for (let i = 0; i < 7; i++) { x.lineTo(172 - i * 24, 30 - Math.abs(i - 3) * 3); x.lineTo(166 - i * 24, 6); } x.closePath(); x.fillStyle = k % 2 ? '#2f9e58' : '#45b868'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.moveTo(8, -2); x.quadraticCurveTo(90, -34, 182, -8); x.lineWidth = 4; x.strokeStyle = '#a6e07a'; x.stroke(); x.restore(); } for (const [X, Y] of [[-14, 8], [14, 6], [0, -14]]) { x.beginPath(); x.arc(X, Y, 15, 0, 7); x.fillStyle = '#8a5530'; x.fill(); x.lineWidth = 5; x.strokeStyle = INK; x.stroke(); } });
  return T;
}
/** A character frame with light from above and a coloured rim, so flat art looks lit. */
function cast(id, swing) {
  const n = Math.round(Math.min(1, swing) * 3), key = id + n;
  return textures().cast[key] ??= paint(420, 420, x => {
    x.save(); x.scale(1.5, 1.5); x.translate(40, 36); drawAt(x, id, n / 3); x.restore(); x.globalCompositeOperation = 'source-atop';
    let g = x.createLinearGradient(120, 40, 260, 410); g.addColorStop(0, '#fff3cf59'); g.addColorStop(.4, '#ffffff00'); g.addColorStop(1, '#7a3a1c55'); x.fillStyle = g; x.fillRect(0, 0, 420, 420);
    g = x.createLinearGradient(330, 0, 200, 0); g.addColorStop(0, css(TINT[id]) + '80'); g.addColorStop(1, css(TINT[id]) + '00'); x.fillStyle = g; x.fillRect(0, 0, 420, 420);
  });
}
const sprite = (tex, ax = .5, ay = .5, add) => { const s = new Sprite(tex); s.anchor.set(ax, ay); if (add) s.blendMode = 'add'; return s; };
const actor = id => sprite(cast(id, 0), .5, .95);

export class World {
  constructor({ calm, play }) { Object.assign(this, { calm, play, fighters: new Map(), bits: [], pops: [], waves: [], shocks: [], shots: [], peels: [], pick: '', ring: RING.max, shake: 0, cam: null, feed: [], me: 0, phase: 'READY', slow: 0, host: document.createElement('div') }); this.host.className = 'pixi'; }
  async init() {
    await Promise.all([document.fonts.load('800 40px "Baloo 2"'), (this.app = new Application()).init({ width: 800, height: 450, preference: 'webgl', antialias: true, autoDensity: true, resolution: Math.min(2, devicePixelRatio), background: '#13a3bd' })]);
    textures(); const app = this.app; this.host.append(app.canvas); app.canvas.setAttribute('aria-label', 'The arena'); app.canvas.setAttribute('role', 'img');
    const layer = p => (p ?? this.root).addChild(new Container());
    this.root = app.stage.addChild(new Container()); this.floor = this.root.addChild(new Sprite(T.floor)); this.floor.position.set(-BEACH.x, -BEACH.y); this.floor.scale.set(1 / BEACH.k);
    this.sea = this.root.addChild(new Sprite(T.sea)); this.sea.position.set(-BEACH.x, -BEACH.y); this.sea.width = BEACH.w; this.foam = [0, 1].map(i => { const f = this.root.addChild(new TilingSprite({ texture: T.foam, width: BEACH.w, height: 96 })); f.x = -BEACH.x; f.alpha = i ? 1 : .45; return f; });
    this.lights = layer(); this.zone = this.root.addChild(new Graphics()); this.under = layer(); this.shade = layer(); this.actors = layer(); this.actors.sortableChildren = true; this.glow = layer(); this.words = layer();
    this.palms = [[-60, 1010, 1.25], [1680, 1060, 1.35], [-190, 190, 1.1], [1790, 200, 1.15], [130, 1390, 1.4], [1480, 1430, 1.4]].map(([x, y, z], i) => { const dark = this.shade.addChild(sprite(T.palm)), p = this.words.addChild(sprite(T.palm)); dark.tint = 0x4a2410; dark.alpha = .28; x *= KX; y *= KY; dark.position.set(x + 45, y + 60); p.position.set(x, y); dark.scale.set(z); p.scale.set(z); return { p, dark, i }; });
    this.crown = this.words.addChild(sprite(T.crown, .5, 1)); this.crown.visible = false;
    this.vignette = app.stage.addChild(new Sprite(T.edge));
    if (!this.calm) { this.bloom = new AdvancedBloomFilter({ threshold: .5, bloomScale: .6, brightness: 1, blur: 6, quality: 4 }); this.glow.filters = [this.bloom]; }
    this.watch = new ResizeObserver(() => this.fit()); this.watch.observe(this.host); this.fit();
    app.ticker.add(t => this.tick(Math.min(.1, t.deltaMS / 1000)));
    return this;
  }
  fit() { const w = this.host.clientWidth, h = this.host.clientHeight; if (w && h) { this.app.renderer.resize(w, h); this.vignette.width = w; this.vignette.height = h; } }

  // ---- what the server says ----
  fighter(id) {
    let f = this.fighters.get(id); if (f) return f;
    const box = this.actors.addChild(new Container()), body = actor(id), aura = this.under.addChild(sprite(T.dot)), shadow = this.shade.addChild(sprite(T.dot)); aura.tint = TINT[id]; shadow.tint = 0x3a1808;
    const blades = box.addChild(new Container()); for (let i = 0; i < 3; i++) { const b = blades.addChild(sprite(T.ring, .5, .5, true)); b.scale.set(.95, .5); b.y = -30 - i * 34; b.tint = TINT[id]; b.alpha = .8; } blades.visible = false;
    const ice = sprite(T.dot, .5, .5, true); ice.tint = 0x7de8ff; ice.position.set(0, -80); ice.scale.set(3, 4); ice.visible = false; box.addChild(body, ice);
    const bar = box.addChild(new Graphics()), stars = box.addChild(new Text({ text: '★ ★ ★', style: { fontFamily: FONT, fontSize: 26, fill: '#ffe14d', stroke: { color: INK, width: 6 } } })); stars.anchor.set(.5); stars.y = -205; stars.visible = false;
    this.fighters.set(id, f = { id, box, body, aura, shadow, blades, ice, bar, stars, x: CX, y: CY, tx: CX, ty: CY, hp: HP, face: 1, flags: 0, alive: true, minis: new Map(), swing: 0, hurt: 0, lunge: 0, lx: 0, ly: 0, t: Math.random() * 9, fresh: true }); return f;
  }
  /** Full truth from the server: fixes anything missed. */
  sync(m) {
    if (m.phase === 'READY' && this.phase !== 'READY') { for (const f of this.fighters.values()) { f.fresh = true; f.alive = true; f.box.visible = true; f.body.tint = 0xffffff; f.body.alpha = 1; f.fall = 0; } this.cam = null; this.met = false; }
    if (m.phase === 'WIN' && this.phase !== 'WIN') { for (const p of this.pops) p.s.destroy(); this.pops = []; }
    this.phase = m.phase; this.winner = m.winner?.id;
    for (const [id, list] of Object.entries(m.minis)) { const f = this.fighter(id), keep = new Set(list.map(l => l[0])); for (const k of f.minis.keys()) if (!keep.has(k)) this.dropMini(f, k); for (const l of list) if (!f.minis.has(l[0])) this.addMini(f, ...l); }
  }
  frame(m) {
    this.ring = m.ring;
    this.top = m.top;
    for (const [id, x, y, hp, face, flags, , alive, boost] of m.p) { const f = this.fighter(id); Object.assign(f, { tx: x, ty: y, face, flags, boost: boost / 100 }); if (f.hp !== hp || f.fresh) { f.hp = hp; this.drawBar(f); } if (f.fresh) { f.x = x; f.y = y; f.fresh = false; } if (!alive && f.alive) { f.alive = false; f.fall = f.fall || .001; } }
    this.match(this.shots, m.s, () => { const s = this.actors.addChild(new Container()); s.addChild(Object.assign(sprite(T.dot, .5, .5, true), { tint: 0xff7a2a }), new Graphics().circle(0, 0, 15).fill('#b5651d').stroke({ color: INK, width: 4 }).circle(0, -3, 8).fill('#f1d3a8')); s.children[0].scale.set(1.7); return s; }, 46);
    this.match(this.peels, m.b, () => { const s = this.shade.addChild(new Container()), glow = sprite(T.dot, .5, .5, true), g = new Graphics(); glow.tint = 0xffe14d; glow.alpha = .5; glow.scale.set(1.7); for (const a of [.3, 1.57, 2.84]) g.ellipse(Math.cos(a) * 15, Math.sin(a) * 15, 9 + 8 * Math.abs(Math.cos(a)), 7 + 9 * Math.abs(Math.sin(a))).fill('#ffd43b').stroke({ color: INK, width: 3 }); g.circle(0, -2, 8).fill('#fff09a').stroke({ color: INK, width: 3 }); s.addChild(glow, g); return s; }, 0);
    for (const e of m.ev) this.event(e);
  }
  match(have, want, make, up) { while (have.length < want.length) have.push(make()); while (have.length > want.length) have.pop().destroy({ children: true }); want.forEach(([x, y], i) => { have[i].position.set(x, y - up); have[i].zIndex = y; if (up && !this.calm) this.bit(x, y - up, 0xff7a2a, 20, .35, .5); }); }
  event([k, id, v, w, look, by]) {
    const f = this.fighter(id), col = TINT[id], M = f.minis.get(k === 'h' ? w : v);
    if (k === 'a') f.swing = 1;
    if (k === 'h' && v) {
      const at = M ?? f, x = at.x, y = at.y - 85, mine = M?.by === this.me; if (M) M.hurt = 1; else f.hurt = 1;
      this.pop(v, x, y - 20, M ? 0x9dffe6 : 0xffffff, (M ? 20 : 30) + Math.min(16, v / 2), .7); this.burst(x, y, M ? 0x7fe0c3 : col, M ? 4 : 8, 260); if (mine || Math.random() < .3) this.play('hit');
    }
    if (k === 'p') { f.swing = 1; this.pop(POWERS[id].power.toUpperCase() + '!', f.x, f.y - 190, col, 40, 1.2); this.wave(f.x, f.y, POWERS[id].reach, col, .55); this.burst(f.x, f.y - 70, col, 26, 520); this.flash(f.x, f.y - 60, col, 7); if (id === 'patapim' || id === 'sheru' || id === 'lirili') this.shock(f.x, f.y - 30, id === 'patapim' ? 30 : 16); if (id === 'patapim') { this.shake = 16; this.dust(f.x, f.y); } this.play(id === 'tung' ? 'tung' : 'pow'); }
    if (k === 'u') { this.pop(v === this.me ? 'YOUR SUPER!' : 'SUPER!', f.x, f.y - 260, 0xffe14d, 60, 1.3); this.flash(f.x, f.y - 60, 0xffe14d, 14); this.wave(f.x, f.y, 330, 0xffe14d, .8); this.burst(f.x, f.y - 70, 0xffe14d, 40, 760); this.shock(f.x, f.y - 40, 34); this.shake = 14; if (v === this.me) this.super?.(); }
    if (k === 'r') { f.swing = 1; this.wave(f.x, f.y, POWERS.tung.reach, col, .4); this.shake = Math.max(this.shake, 5); this.dust(f.x, f.y); }
    if (k === 'm') { const q = this.fighters.get(v); if (q) { f.lunge = 1; f.lx = q.x - f.x; f.ly = q.y - f.y; } }
    if (k === 'd') this.pop('DODGED', M?.x ?? f.x, (M?.y ?? f.y) - 130, 0xff9ccd, 24, .8);
    if (k === 's') this.pop('SLIPPED!', f.x, f.y - 150, 0xffe14d, 36, 1);
    if (k === 'v') { this.addMini(f, v, w, look, by, true); if (by === this.me) { if (this.met) this.pop('+1', f.x, f.y - 220, 0xffd35c, 28, .8); else { this.pop('YOUR CHARACTER JOINED!', f.x, f.y - 220, 0xffd35c, 34, 1.3); this.wave(f.x, f.y, 130, 0xffd35c, .7); this.play('mine'); } this.met = true; } else this.play('pop'); }
    if (k === 'b' && M) { M.boost = 1; if (by === this.me) this.play('mine'); }
    if (k === 'x' && M) { this.burst(M.x, M.y - 60, TINT[M.look], 24, 430); this.dropMini(f, v); }
    if (k === 'k') { const q = this.fighters.get(v); this.pop(q ? POW[v] : 'OUT!', f.x, f.y - 110, 0xffc933, 72, 1.3); this.shock(f.x, f.y - 50, 42); this.wave(f.x, f.y, 260, col, .7); this.flash(f.x, f.y - 60, 0xffffff, 12); this.burst(f.x, f.y - 60, col, 60, 800); this.shake = 20; this.play('ko'); f.alive = false; f.fall = .001; this.feed.push([performance.now(), v, id]); this.feed = this.feed.slice(-3); }
  }
  /** Your own tap, shown at once. */
  tap(id, heat) { const f = this.fighters.get(id); if (!f?.alive) return; f.bump = 1; this.bit(f.x + rnd(-45, 45), f.y - rnd(60, 130), TINT[id], rnd(34, 48) + heat * 30, .8, 1, { solid: true, tex: T.heart, vx: rnd(-60, 60), vy: rnd(-260, -150), drag: 1 }); if (heat > .6) this.burst(f.x, f.y - 70, TINT[id], 3, 380); }
  /** A shout over your fighter, for tap combos. */
  cheer(id, text) { const f = this.fighters.get(id); if (!f?.alive) return; this.pop(text, f.x, f.y - 230, 0xffe14d, 46, 1); this.burst(f.x, f.y - 80, 0xffe14d, 22, 560); this.shake = Math.max(this.shake, 7); }
  addMini(f, id, name, look, by, enter) {
    if (f.minis.has(id)) return; const box = this.actors.addChild(new Container()), body = actor(look), mine = by === this.me, glow = sprite(T.dot); glow.tint = mine ? 0xffd35c : TINT[f.id]; glow.alpha = mine ? .95 : .4; glow.scale.set(mine ? 3.6 : 2.8, mine ? 1.5 : 1.1);
    const tag = new Text({ text: mine ? 'You' : name, style: { fontFamily: FONT, fontWeight: '800', fontSize: 34, fill: mine ? '#ffd35c' : '#ffffff', stroke: { color: INK, width: 9, join: 'round' } } }); tag.anchor.set(.5, 1); tag.scale.set(mine ? .8 : .6); tag.y = -160; box.addChild(glow, body, tag);
    f.minis.set(id, { id, by, look, box, body, x: f.x, y: f.y, drop: enter && !this.calm ? 1 : 0, hurt: 0, boost: 0, t: Math.random() * 9, enter }); if (enter) this.flash(f.x, f.y - 60, TINT[look], 3);
  }
  dropMini(f, id) { f.minis.get(id)?.box.destroy({ children: true }); f.minis.delete(id); }
  drawBar(f) { const w = 116, k = Math.max(0, f.hp / HP); f.bar.clear().roundRect(-w / 2 - 4, -186, w + 8, 18, 9).fill(INK); if (k > 0) f.bar.roundRect(-w / 2, -182, Math.max(10, w * k), 10, 5).fill(k > .5 ? 0x5dff9b : k > .25 ? 0xffc933 : 0xff4f6e).roundRect(-w / 2 + 3, -181, Math.max(4, w * k - 6), 3, 2).fill({ color: 0xffffff, alpha: .55 }); }

  // ---- effects ----
  bit(x, y, tint, size, life, a = 1, o = {}) { if (this.bits.length > (this.calm ? 60 : this.slow ? 160 : 420)) return; const s = (o.solid ? this.words : this.glow).addChild(sprite(o.tex ?? T.dot, .5, .5, !o.solid)); s.position.set(x, y); s.tint = tint; s.alpha = a; s.scale.set(size / 64); this.bits.push({ s, vx: 0, vy: 0, g: 0, drag: 0, life, max: life, a, grow: 0, ...o }); }
  burst(x, y, tint, n, speed) { for (let i = 0; i < (this.calm ? n / 5 : n); i++) { const a = Math.random() * 7, v = rnd(.25, 1) * speed; this.bit(x, y, Math.random() < .3 ? 0xffffff : tint, rnd(26, 60), rnd(.25, .65), 1, { tex: T.spark, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8, g: 500, drag: 3, aim: true }); } }
  dust(x, y) { for (let i = 0; i < 16; i++) { const a = i * .39; this.bit(x + Math.cos(a) * 50, y + Math.sin(a) * 22, 0xf3d29a, rnd(50, 90), .7, .35, { vx: Math.cos(a) * 190, vy: Math.sin(a) * 90 - 25, drag: 3, grow: 1.5 }); } }
  flash(x, y, tint, size) { this.bit(x, y, tint, size * 64, .18, .55); }
  wave(x, y, r, tint, life) { const s = this.glow.addChild(sprite(T.ring, .5, .5, true)); s.position.set(x, y - 8); s.tint = tint; this.waves.push({ s, r, life, max: life }); }
  shock(x, y, power) { if (this.calm || this.slow || this.shocks.length > 1) return; const f = new ShockwaveFilter({ amplitude: power, wavelength: 150, speed: 900, brightness: 1.15, radius: 420 }); this.shocks.push({ f, x, y, t: 0 }); this.app.stage.filters = this.shocks.map(s => s.f); }
  pop(text, x, y, tint, size, life) {
    if (this.phase === 'WIN') return; // the winner's moment
    if (size >= 34) this.pops = this.pops.filter(p => { if (p.size * 64 < 34) return true; p.s.destroy(); return false; }); // one big word at a time
    if (this.pops.length > 45) this.pops.shift().s.destroy(); const s = this.words.addChild(new BitmapText({ text: String(text), style: T.pop })); s.anchor.set(.5); s.tint = tint; s.position.set(x + rnd(-14, 14), y); this.pops.push({ s, size: size / 64, life, max: life, y }); }

  tick(dt) {
    const now = performance.now() / 1000, app = this.app, W = app.screen.width, H = app.screen.height; if (!this.host.isConnected || !W) return;
    // Slow machine? Drop the expensive extras rather than stutter.
    this.fps = (this.fps ?? 60) * .97 + .03 / dt; if (!this.slow && now - (this.born ??= now) > 4 && this.fps < 32) { this.slow = 1; this.glow.filters = []; app.renderer.resolution = 1; this.fit(); }
    const k = 1 - Math.exp(-13 * dt), decay = (v, r) => Math.max(0, v - dt * r);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const f of this.fighters.values()) {
      const ox = f.x; f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; f.t += dt; f.swing = decay(f.swing, 4); f.hurt = decay(f.hurt, 6); f.lunge = decay(f.lunge, 2.6);
      const speed = Math.abs(f.x - ox) / Math.max(dt, .001) + Math.abs(f.ty - f.y) * 5, walk = !this.calm && f.alive && speed > 60 ? Math.sin(f.t * 13) : 0, hop = this.phase === 'WIN' && this.winner === f.id ? Math.abs(Math.sin(now * 6)) * 46 : 0;
      f.box.position.set(f.x, f.y); f.box.zIndex = f.y; f.bump = decay(f.bump ?? 0, 7); f.b = (f.b ?? 0) + ((f.boost ?? 0) - (f.b ?? 0)) * Math.min(1, dt * 5); const spin = f.flags & 4, sw = Math.sin(Math.min(1, f.swing) * Math.PI), size = SIZE * (1 + .16 * f.b + .07 * f.bump);
      f.body.texture = cast(f.id, sw); f.body.position.set((f.hurt ? rnd(-6, 6) * f.hurt : 0) + f.face * sw * 22, -Math.abs(walk) * 9 - hop); const breathe = this.calm ? 0 : Math.sin(f.t * 3.2) * .018, sq = f.hurt * .1;
      f.body.scale.set(size * f.face * (1 + sq - breathe) * (spin && !this.calm ? Math.cos(now * 24) || 1 : 1), size * (1 - sq + breathe)); f.body.rotation = walk * .06 + f.face * sw * .16; f.body.tint = f.hurt > .5 ? 0xff9db0 : f.flags & 2 ? 0x9fdcff : 0xffffff;
      f.blades.visible = !!spin; if (spin) { f.blades.children.forEach((b, i) => { b.rotation = Math.sin(now * 9 + i) * .15; b.scale.x = .95 + .12 * Math.sin(now * 30 + i * 2); }); if (Math.random() < .6) this.burst(f.x, f.y - 60, TINT[f.id], 1, 420); }
      f.ice.visible = !!(f.flags & 2); f.ice.alpha = .5 + .2 * Math.sin(now * 5); f.stars.visible = f.alive && !!(f.flags & 1); f.stars.rotation = Math.sin(now * 5) * .15; f.bar.visible = f.alive && !hop;
      if (f.alive && f.flags & 8 && Math.random() < .5) this.bit(f.x + rnd(-30, 30), f.y - rnd(10, 90), Math.random() < .5 ? 0xff5a1f : 0xffb02a, rnd(24, 52), .5, .9, { vy: -150 });
      if (f.id === 'tralalero' && speed > 700 && !this.calm) this.bit(f.x, f.y - 70, TINT[f.id], 170, .3, .5);
      if (!f.alive && f.fall) { f.fall = Math.min(1, f.fall + dt * 1.6); f.body.rotation = -f.face * f.fall * 1.9; f.body.y -= Math.sin(f.fall * Math.PI) * 90; f.body.alpha = 1 - f.fall ** 3; if (f.fall >= 1) f.box.visible = false; }
      f.aura.visible = f.shadow.visible = f.alive; f.aura.position.set(f.x, f.y - 6); f.aura.scale.set(4.6 + Math.sin(f.t * 2) * .25, 2); f.aura.alpha = .35 + .6 * f.b; if (!this.calm && f.alive && Math.random() < dt * 22 * f.b) this.bit(f.x + rnd(-50, 50), f.y - rnd(0, 60), TINT[f.id], rnd(20, 44), .7, .8, { vy: -190 }); f.shadow.position.set(f.x, f.y); f.shadow.scale.set(1.9 - hop / 90, .62); f.shadow.alpha = .75;
      if (f.alive) { x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); y0 = Math.min(y0, f.y); y1 = Math.max(y1, f.y); }
      // Teammates are as big as the fighter. They circle their pick, and all jump at an enemy together.
      let i = 0; const n = f.minis.size, jump = Math.sin(Math.min(1, f.lunge) * Math.PI), L = Math.hypot(f.lx, f.ly) || 1, reach = Math.min(105, L * .7), rx = 125 + n * 9, ry = 72 + n * 6;
      for (const m of f.minis.values()) {
        const a = i++ * 2 * Math.PI / n + now * (this.calm ? .1 : .45), tx = f.x + Math.cos(a) * rx + f.lx / L * reach * jump, ty = f.y + Math.sin(a) * ry + 8 + f.ly / L * reach * jump, mk = 1 - Math.exp(-9 * dt), dx = tx - m.x; m.x += dx * mk; m.y += (ty - m.y) * mk; m.t += dt; m.hurt = decay(m.hurt, 5); m.boost = decay(m.boost, 1.5); m.drop = decay(m.drop, 1.9);
        if (m.enter && m.drop === 0) { m.enter = false; this.wave(m.x, m.y, 60, TINT[m.look], .35); this.burst(m.x, m.y, TINT[m.look], 8, 260); }
        m.box.position.set(m.x + (m.hurt ? rnd(-5, 5) : 0), m.y - m.drop ** 2 * 420 - jump * 26); m.box.zIndex = m.y; m.box.visible = f.alive; const s = SIZE * (1 + m.boost * .12); m.body.scale.set(s * (jump > .1 ? Math.sign(f.lx) || 1 : f.face), s); m.body.y = this.calm ? 0 : -Math.abs(Math.sin(m.t * 7)) * 7; m.body.texture = cast(m.look, jump); m.body.tint = m.hurt > .4 ? 0xff9db0 : 0xffffff; m.body.rotation = m.drop * 6;
      }
    }
    const king = this.fighters.get(this.top); this.crown.visible = !!king?.alive; if (king) { const cy = king.y - 192 - 26 * (king.b ?? 0) - (this.calm ? 0 : Math.sin(now * 4) * 5), ck2 = 1 - Math.exp(-10 * dt); this.crown.x += (king.x - this.crown.x) * ck2; this.crown.y += (cy - this.crown.y) * ck2; this.crown.scale.set(.62); }
    this.bits = this.bits.filter(b => { b.life -= dt; if (b.life <= 0) { b.s.destroy(); return false; } const q = b.life / b.max, d = Math.exp(-b.drag * dt); b.vx *= d; b.vy = b.vy * d + b.g * dt; b.s.x += b.vx * dt; b.s.y += b.vy * dt; b.s.alpha = b.a * q; if (b.aim) b.s.rotation = Math.atan2(b.vy, b.vx); if (b.spin) b.s.rotation += b.spin * dt; if (b.grow) { b.s.scale.x += b.grow * dt; b.s.scale.y += b.grow * dt; } return true; });
    this.waves = this.waves.filter(w => { w.life -= dt; if (w.life <= 0) { w.s.destroy(); return false; } const q = 1 - w.life / w.max, r = w.r * (1 - (1 - q) ** 3) / 102; w.s.scale.set(r, r * .72); w.s.alpha = (1 - q) * .5; return true; });
    this.pops = this.pops.filter(p => { p.life -= dt; if (p.life <= 0) { p.s.destroy(); return false; } const q = 1 - p.life / p.max, z = q < .12 ? q / .12 * 1.25 : Math.max(1, 1.25 - (q - .12) * 2), c = this.cam?.s ?? 1; p.s.scale.set(p.size * z * Math.min(1.45, Math.max(1, .75 / c))); p.s.y = p.y - q * 60; { const half = p.s.width / 2 + 8 / c, l = -this.root.x / c + half, r = (W - this.root.x) / c - half; if (l < r) p.s.x = Math.min(r, Math.max(l, p.s.x)); } p.s.alpha = q > .65 ? (1 - q) / .35 : 1; return true; });

    // Surf, glints, swaying palms, and the tide that closes in
    const t = this.calm ? 0 : now, swell = Math.sin(t * .9) * 16; this.sea.height = BEACH.y + SHORE + swell - 6; this.foam.forEach((f, i) => { f.y = SHORE - 50 + (i ? swell : 26 + Math.sin(t * .9 - .9) * 20); f.tilePosition.x = t * (i ? 14 : -9); }); this.palms.forEach(({ p, dark, i }) => { p.rotation = dark.rotation = i + Math.sin(t * .8 + i * 2) * .05; });
    if (!this.calm && Math.random() < dt * 16) this.bit(rnd(-600, WORLD.w + 600), rnd(-500, SHORE - 20), 0xffffff, rnd(12, 30), rnd(.4, 1), .9, { vx: 12 });
    this.zone.clear(); if (this.ring < RING.max - 60) { const r = this.ring + Math.sin(t * 2) * 6; this.zone.circle(CX, CY, r + 1600).stroke({ width: 3200, color: 0x109ab8, alpha: .62 }).circle(CX, CY, r + 34).stroke({ width: 60, color: 0x7fe9de, alpha: .4 }).circle(CX, CY, r - 9).stroke({ width: 12, color: 0x7a4a22, alpha: .25 }); const n = 180, wob = a => r + 9 * Math.sin(a * 24 + t * 1.5) + 6 * Math.sin(a * 41 - t * 2); for (let i = 0; i <= n; i++) { const a = i * 2 * Math.PI / n, q = wob(a); this.zone[i ? 'lineTo' : 'moveTo'](CX + Math.cos(a) * q, CY + Math.sin(a) * q); } this.zone.stroke({ width: 20, color: 0xffffff, alpha: .95, join: 'round' }); if (!this.calm) { const a = Math.random() * 7; this.bit(CX + Math.cos(a) * r, CY + Math.sin(a) * r, 0xffffff, rnd(16, 34), rnd(.4, .8), .9, { vy: rnd(-150, -60), g: 260 }); } }
    const win = this.phase === 'WIN' && this.fighters.get(this.winner); if (win && !this.calm && Math.random() < dt * 40) this.bit(win.x + rnd(-420, 420), win.y - 430, [0xffb400, 0xff4f8b, 0x5ff0d0, 0xfff4dc][Math.random() * 4 | 0], 70, 2.4, 1, { solid: true, tex: T.bit, vx: rnd(-50, 50), vy: rnd(120, 230), spin: rnd(-8, 8) });

    // The camera frames whoever is still standing.
    const small = W < 700, fit = Math.max(!small ? 0 : this.pick ? .25 : H / 2700, Math.min(W / WORLD.w, H / WORLD.h)), mine = this.fighters.get(this.pick); if (win) { x0 = x1 = win.x; y0 = y1 = win.y; } if (x0 > x1) { x0 = 0; x1 = WORLD.w; y0 = 0; y1 = WORLD.h; }
    const goal = { s: Math.max(Math.min(W / (x1 - x0 + 420), H / (y1 - y0 + 470), Math.max(fit, small ? .62 : 1.2)), fit), x: (x0 + x1) / 2, y: 0 } ; goal.y = (y0 + y1) / 2 - 55 - (win ? H * .27 / goal.s : 0); if (!win && mine?.alive && W / goal.s < x1 - x0 + 200) goal.x += (mine.x - goal.x) * .7; // not everyone fits: stay near your pick
    const c = this.cam ??= { ...goal }, ck = 1 - Math.exp(-2.6 * dt); for (const q of ['s', 'x', 'y']) c[q] += (goal[q] - c[q]) * ck;
    const hold = (v, view, size) => (view >= size ? size / 2 : Math.min(size - view / 2, Math.max(view / 2, v))); this.shake = this.calm ? 0 : this.shake * Math.exp(-7 * dt);
    this.root.scale.set(c.s); this.root.position.set(W / 2 - hold(c.x, W / c.s, WORLD.w) * c.s + rnd(-.5, .5) * this.shake, H / 2 - (H / c.s >= WORLD.h ? WORLD.h / 2 : Math.min(WORLD.h - H / c.s / 2, Math.max(H / c.s / 2 - (win ? H * .45 : 90) / c.s, c.y))) * c.s + rnd(-.5, .5) * this.shake);
    const before = this.shocks.length; this.shocks = this.shocks.filter(s => { s.t += dt; s.f.time = s.t; s.f.amplitude *= Math.exp(-3 * dt); s.f.center = { x: this.root.x + s.x * c.s, y: this.root.y + s.y * c.s }; return s.t < .7; }); if (before !== this.shocks.length) this.app.stage.filters = this.shocks.map(s => s.f);
  }
}
