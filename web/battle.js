// The one worldwide battle. Runs only on the server: people send votes, never results.
import { readFileSync } from 'node:fs';
import { POWERS, IDS, WORLD, RING, SUPER_TAPS, HP, MINI_HP, MAX_MINIS, FULL_HP, TAP_RATE, LENGTH } from './public/powers.js';
const R = JSON.parse(readFileSync(new URL('./public/roster.json', import.meta.url), 'utf8'));
const SPEED = 250, MELEE = 105, MELEE_HIT = 9, MELEE_EVERY = .5, QUIET = 6, CREW_MAX = 3;
const RUDE = /f+u+c+k|sh[i1]t|b[i1]tch|n[i1]gg|c+u+n+t|r[a4]pe|madarch|behench|bhench|chutiy|gaand|randi|bhosd/i;

export const cleanName = s => {
  const n = String(s ?? '').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  return n && !RUDE.test(n.replace(/[^\p{L}\p{N}]/gu, '')) ? n : 'Someone';
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CENTRE = { x: WORLD.w / 2, y: WORLD.h / 2 };

export class Battle {
  constructor(rand = Math.random) {
    Object.assign(this, { rand, people: new Map(), nextId: 1, now: 0, wins: Object.fromEntries(IDS.map(i => [i, 0])) });
    this.crew = R.botNames.slice(0, QUIET).map((name, i) => ({ id: -1 - i, name, who: '', rate: 0, until: 0, saved: 0 }));
    this.ready();
  }
  pickOne(a) { return a[Math.floor(this.rand() * a.length)]; }
  get list() { return [...this.fighters.values()]; }
  get alive() { return this.list.filter(p => p.alive); }

  // ---- people and votes ----
  join(token, name) {
    const old = [...this.people.values()].find(p => p.token === token), p = old ?? { id: this.nextId++, token, taps: TAP_RATE, at: this.now };
    this.people.set(p.id, p); p.name = cleanName(name); return p.id;
  }
  leave(id) { this.people.delete(id); }
  handle(id, m) {
    const p = this.people.get(id); if (!p || !m) return;
    if (m.t === 'me') p.name = cleanName(m.name);
    if (m.t === 'super') this.super(p, m.for);
    if (m.t === 'vote') { // nobody, not even an auto-clicker, counts faster than quick fingers
      p.taps = Math.min(TAP_RATE, p.taps + (this.now - p.at) * (TAP_RATE + 2)); p.at = this.now;
      if (p.taps >= 1 && this.vote(p, m.for)) p.taps--;
    }
  }
  /** One tap is one vote, and adds one more of the same character. When there's no room left, taps make the weakest one tougher. */
  vote(p, who) {
    if (!this.fighters.has(who)) return false;
    if (this.phase === 'WIN') { this.early.push([p, who]); return true; } // counts for the next battle
    const f = this.fighters.get(who); if (!f.alive) return false;
    f.votes++; f.hype++; p.fuel = Math.min(SUPER_TAPS, (p.fuel ?? 0) + 1); this.tapped = true; if (!this.leader || f.votes > this.leader.votes) this.leader = f;
    const fan = f.fans.get(p.id) ?? { name: p.name, n: 0 }; f.fans.set(p.id, fan); fan.n++;
    // Computer players (ids below 0) add only a few, and give up their place when a real person needs it.
    const crew = f.minis.filter(m => m.by < 0), real = p.id > 0;
    if (real && f.minis.length >= MAX_MINIS && crew.length) { f.minis = f.minis.filter(m => m !== crew[0]); this.events.push(['x', who, crew[0].id]); }
    if (f.minis.length < MAX_MINIS && (real || crew.length < CREW_MAX)) {
      const full = MINI_HP * (who === 'sheru' ? 1.4 : 1), m = { id: this.nextId++, name: p.name, look: who, by: p.id, hp: full, max: full };
      f.minis.push(m); this.events.push(['v', who, m.id, p.name, who, p.id]);
    } else if (f.minis.length) {
      const m = f.minis.reduce((a, b) => (a.hp < b.hp ? a : b)); m.hp += FULL_HP;
      if (fan.n % 12 === 0) this.events.push(['b', who, m.id, p.name, who, p.id]); // only now and then, so taps can't crowd out other news
    }
    return true;
  }

  /** Enough taps earn one go at setting off a fighter's power by hand. The short gap stops a crowd from chaining them. */
  super(p, who) {
    const f = this.fighters.has(who) && this.fighters.get(who); if (!f || this.phase !== 'FIGHT' || (p.fuel ?? 0) < SUPER_TAPS || !f.alive || f.stun > 0 || this.now < f.superAt) return false;
    p.fuel = 0; f.superAt = this.now + 2; f.charge = 1; this.events.push(['u', who, p.id, p.name]); this.power(f); return true;
  }

  /** Computer players tap too until enough real people are here. Each backs one fighter for a while, at its own speed. */
  bots(dt) {
    const missing = QUIET - this.people.size; if (missing <= 0 || this.phase === 'WIN' || !this.alive.length) return;
    for (const b of this.crew.slice(0, missing)) {
      if (this.now >= b.until || !this.fighters.get(b.who)?.alive) { b.who = this.pickOne(this.alive).id; b.rate = .5 + this.rand() * 4; b.until = this.now + 6 + this.rand() * 9; }
      b.saved += b.rate * dt; while (b.saved >= 1) { b.saved--; this.vote(b, b.who); }
    }
  }

  // ---- rounds ----
  go(phase) { this.phase = phase; this.left = LENGTH[phase]; this.dirty = true; }
  ready() {
    const turn = this.rand() * 7, order = [...IDS].sort(() => this.rand() - .5), early = this.early ?? [];
    this.fighters = new Map(order.map((id, i) => { const a = turn + i * Math.PI / 4; return [id, { id, alive: true, x: CENTRE.x + Math.cos(a) * 830, y: CENTRE.y + 60 + Math.sin(a) * 370, face: Math.cos(a) > 0 ? -1 : 1, ax: -Math.cos(a), ay: -Math.sin(a), dx: 0, dy: 0,
      hp: HP, votes: 0, hype: 0, boost: 0, fans: new Map(), minis: [], kos: 0, nextAtk: 0, superAt: 0, miniAt: 0, charge: this.rand() * .5, stun: 0, slow: 0, spin: 0, spinHit: 0, dash: 0, struck: null, burn: 0, burnBy: null, kx: 0, ky: 0, foe: null, thinkAt: 0, out: 0 }]; }));
    Object.assign(this, { events: [], shots: [], peels: [], later: [], early: [], winner: null, leader: null }); this.go('READY');
    for (const [p, who] of early) this.vote(p, who);
  }
  step(dt) {
    this.now += dt; this.left -= dt; this.bots(dt);
    // Boost is how hard the crowd is tapping for you right now, next to the most tapped. It fades in seconds.
    for (const f of this.list) f.hype *= Math.exp(-dt / 1.5); const top = Math.max(4, ...this.list.map(f => f.hype)); for (const f of this.list) f.boost = f.hype / top;
    if (this.phase === 'READY') { if (this.left <= 0) this.go('FIGHT'); }
    else if (this.phase === 'FIGHT') { this.fight(dt); if (this.alive.length <= 1 || this.left <= 0) this.finish(); }
    else if (this.left <= 0) this.ready();
  }
  /** The crown (most taps) can't be knocked out, so whoever has the most taps at the end always wins. */
  finish() {
    const pool = this.alive.length ? this.alive : this.list; this.winner = this.leader ?? pool.sort((a, b) => b.hp - a.hp)[0];
    this.wins[this.winner.id]++; this.go('WIN');
  }

  // ---- combat ----
  has(p, look) { return p.minis.filter(m => m.look === look).length; }
  zone() { return this.left > 50 ? RING.max : Math.max(RING.min, RING.min + (RING.max - RING.min) * (this.left - 12) / 38); }
  foes(p, reach = Infinity) { return this.alive.filter(q => q !== p && dist(p, q) <= reach); }
  nearest(p, reach) { return this.foes(p, reach).sort((a, b) => dist(a, p) - dist(b, p))[0]; }
  push(q, from, force) { const d = dist(q, from) || 1; q.kx += (q.x - from.x) / d * force; q.ky += (q.y - from.y) / d * force; }

  /** Minis take the hits for their fighter. `raw` damage (burns, the ring, hit-backs) sets off no mini powers. */
  hurt(p, amount, by, raw = false) {
    if (!p.alive) return;
    if (by) amount *= 1 + .6 * by.boost;
    if (p.minis.length) {
      const m = this.pickOne(p.minis);
      if (!raw && m.look === 'ballerina' && this.rand() < .25) { this.events.push(['d', p.id, m.id]); return; }
      if (m.look === 'patapim') amount *= .75;
      if (!raw && by && m.look === 'tung') this.hurt(by, 4, p, true);
      if (!raw && by && m.look === 'banana') this.push(by, p, 420);
      m.hp -= amount; this.events.push(['h', p.id, Math.round(amount), m.id]);
      if (m.hp <= 0) { p.minis = p.minis.filter(x => x !== m); this.events.push(['x', p.id, m.id]); }
      return;
    }
    p.hp -= amount; if (p === this.leader) p.hp = Math.max(1, p.hp); this.events.push(['h', p.id, Math.round(amount), 0]);
    if (p.hp > 0) return;
    Object.assign(p, { hp: 0, alive: false }); if (by && by !== p) { by.kos++; if (by.alive) by.hp = Math.min(HP, by.hp + 35); }
    this.events.push(['k', p.id, by?.id ?? '']); this.dirty = true;
  }
  power(p) {
    if (!p.alive || p.charge < 1 || p.stun > 0) return;
    p.charge = 0; this.events.push(['p', p.id]);
    const { reach } = POWERS[p.id], near = () => (p.alive ? this.foes(p, reach) : []);
    switch (p.id) {
      case 'tung': for (const i of [0, .3, .6]) this.later.push([this.now + i, () => { if (p.alive) this.events.push(['r', p.id]); near().forEach(q => { this.hurt(q, 11, p); this.push(q, p, 130); }); }]); break;
      case 'sheru': near().forEach(q => { q.stun = 1.8; this.hurt(q, 22, p); }); break;
      case 'tralalero': p.dash = .32; p.struck = new Set(); break;
      case 'ballerina': p.spin = 2.4; p.spinHit = 0; break;
      case 'patapim': near().forEach(q => { this.hurt(q, 26, p); this.push(q, p, 900); }); break;
      case 'banana': for (const i of [-1, 0, 1]) { const a = Math.atan2(p.ay, p.ax) + i * .7; this.peels.push({ x: clamp(p.x + Math.cos(a) * 95, 40, WORLD.w - 40), y: clamp(p.y + Math.sin(a) * 95, 60, WORLD.h - 40), by: p, until: this.now + 14 }); } break;
      case 'lirili': near().forEach(q => { q.slow = 3; this.hurt(q, 22, p); }); break;
      case 'chai': { const t = this.nearest(p, reach), a = t ? Math.atan2(t.y - p.y, t.x - p.x) : Math.atan2(p.ay, p.ax);
        for (const i of [-1, 0, 1]) this.shots.push({ x: p.x, y: p.y, vx: Math.cos(a + i * .22) * 560, vy: Math.sin(a + i * .22) * 560, by: p, until: this.now + .75 }); } break;
    }
  }

  fight(dt) {
    for (const l of this.later.filter(l => l[0] <= this.now)) l[1]();
    this.later = this.later.filter(l => l[0] > this.now);
    const ring = this.zone();
    for (const p of this.alive) {
      if (!p.alive) continue;
      this.think(p, ring); if (p === this.leader) p.hp = Math.min(HP, p.hp + 5 * dt);
      p.charge = Math.min(1, p.charge + dt / POWERS[p.id].cd * (1 + .08 * this.has(p, 'lirili')));
      for (const m of p.minis) if (m.look === 'chai') m.hp = Math.min(Math.max(m.max, m.hp), m.hp + 1.5 * dt);
      if (p.burn > 0) { const was = Math.ceil(p.burn / .5); p.burn -= dt; if (Math.ceil(p.burn / .5) < was) this.hurt(p, 3, p.burnBy, true); }
      if (dist(p, CENTRE) > ring) { p.out += dt; if (p.out > .5) { p.out = 0; this.hurt(p, 6, null, true); } }
      if (!p.alive) continue;
      p.stun = Math.max(0, p.stun - dt); p.slow = Math.max(0, p.slow - dt); p.spin = Math.max(0, p.spin - dt);
      if (!p.stun) {
        if (p.dx || p.dy) { const l = Math.hypot(p.dx, p.dy); p.ax = p.dx / l; p.ay = p.dy / l; if (Math.abs(p.dx) > .2) p.face = Math.sign(p.dx); }
        const v = SPEED * (1 + .06 * this.has(p, 'tralalero')) * (p.spin ? 1.35 : 1) * (p.slow ? .3 : 1);
        p.x += p.dx * v * dt; p.y += p.dy * v * dt;
        if (p.dash > 0) {
          p.dash -= dt; p.x += p.ax * 950 * dt; p.y += p.ay * 950 * dt;
          for (const q of this.foes(p, 85)) if (!p.struck.has(q)) { p.struck.add(q); this.hurt(q, 31, p); this.push(q, p, 250); }
        }
        if (p.spin && this.now >= p.spinHit) { p.spinHit = this.now + .3; this.foes(p, 110).forEach(q => this.hurt(q, 7, p)); }
        if (this.now >= p.nextAtk) { const q = this.nearest(p, MELEE); if (q) { p.nextAtk = this.now + MELEE_EVERY * (p.slow ? 2 : 1); this.events.push(['a', p.id]); p.face = Math.sign(q.x - p.x) || p.face; this.hurt(q, MELEE_HIT, p); this.push(q, p, 90); } }
      }
      // The minis fight too, all jumping on the closest enemy together.
      if (p.minis.length && this.now >= p.miniAt) { const q = this.nearest(p, 170); if (q) { p.miniAt = this.now + 1.2; this.events.push(['m', p.id, q.id]); this.hurt(q, 1.5 * p.minis.length, p); } }
      p.x += p.kx * dt; p.y += p.ky * dt; const drag = Math.exp(-6 * dt); p.kx *= drag; p.ky *= drag;
    }
    for (const p of this.alive) for (const q of this.alive) if (p.id < q.id) { const d = dist(p, q); if (d < 78) { const s = (78 - d) / 2, a = d ? Math.atan2(q.y - p.y, q.x - p.x) : 1; p.x -= Math.cos(a) * s; p.y -= Math.sin(a) * s; q.x += Math.cos(a) * s; q.y += Math.sin(a) * s; } }
    for (const p of this.alive) { p.x = clamp(p.x, 60, WORLD.w - 60); p.y = clamp(p.y, 215, WORLD.h - 70); }
    this.shots = this.shots.filter(s => {
      s.x += s.vx * dt; s.y += s.vy * dt; const q = this.alive.find(q => q !== s.by && dist(q, s) < 52);
      if (q) { this.hurt(q, 12, s.by); q.burn = 1.5; q.burnBy = s.by; } return !q && this.now < s.until;
    });
    this.peels = this.peels.filter(s => { const q = this.alive.find(q => q !== s.by && dist(q, s) < 50); if (q) { q.stun = 1.4; this.events.push(['s', q.id]); this.hurt(q, 16, s.by); } return !q && this.now < s.until; });
  }
  think(p, ring) {
    if (this.now >= p.thinkAt) { p.thinkAt = this.now + 1.5 + this.rand() * 2; p.foe = this.pickOne(this.foes(p).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 3)); p.side = this.rand() < .5 ? -1 : 1; }
    const q = p.foe?.alive ? p.foe : this.nearest(p); if (!q) { p.dx = p.dy = 0; return; }
    const d = dist(p, q) || 1, dc = dist(p, CENTRE); let x = (q.x - p.x) / d, y = (q.y - p.y) / d;
    if (d < 92) [x, y] = [-y * p.side * .45, x * p.side * .45];
    if (dc > ring - 70) { x = (CENTRE.x - p.x) / dc; y = (CENTRE.y - p.y) / dc; }
    p.dx = x; p.dy = y; if (p.charge >= 1 && d < POWERS[p.id].reach * .8 && this.rand() < .05) this.power(p);
  }

  // ---- what people see ----
  /** Everything, for people who just arrived and to correct any drift. */
  full() {
    const w = this.winner;
    return { t: 'm', phase: this.phase, left: +this.left.toFixed(2), wins: this.wins, minis: Object.fromEntries(this.list.map(p => [p.id, p.minis.map(m => [m.id, m.name, m.look, m.by])])), out: this.list.filter(p => !p.alive).map(p => p.id),
      winner: w && { id: w.id, votes: w.votes, kos: w.kos, fans: [...w.fans].sort((a, b) => b[1].n - a[1].n).slice(0, 5).map(([id, f]) => [f.name, f.n, id]) } };
  }
  frame() {
    const r = Math.round, fl = p => (p.stun > 0 ? 1 : 0) | (p.slow > 0 ? 2 : 0) | (p.spin > 0 ? 4 : 0) | (p.burn > 0 ? 8 : 0);
    return { t: 'f', left: +this.left.toFixed(1), ring: this.phase === 'FIGHT' ? r(this.zone()) : RING.max, top: this.leader?.id ?? '', p: this.list.map(p => [p.id, r(p.x), r(p.y), Math.ceil(p.hp), p.face, fl(p), p.votes, p.alive ? 1 : 0, r(p.boost * 100)]),
      s: this.shots.map(s => [r(s.x), r(s.y)]), b: this.peels.map(s => [r(s.x), r(s.y)]), ev: this.events.slice(-80) };
  }
}
