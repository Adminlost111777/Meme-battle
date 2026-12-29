import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, cleanName } from './battle.js';
import { IDS, HP, MINI_HP, MAX_MINIS, FULL_HP, TAP_RATE, SUPER_TAPS, WORLD, RING } from './public/powers.js';
const seeded = s => () => ((s = (s * 16807) % 2147483647) / 2147483647), quiet = b => { b.bots = () => {}; return b; };
const make = (s = 5) => quiet(new Battle(seeded(s))), until = (b, ph) => { for (let i = 0; i < 9000; i++) { if (b.phase === ph) return; b.step(1 / 30); } assert.fail('never ' + ph); };
/** Only two fighters left, side by side, standing still. */
function duel(id, foe = id === 'tung' ? 'chai' : 'tung') {
  const b = make(); until(b, 'FIGHT'); for (const f of b.list) if (f.id !== id && f.id !== foe) f.alive = false; b.think = () => {};
  const p = b.fighters.get(id), q = b.fighters.get(foe); Object.assign(p, { x: 700, y: 450, ax: 1, ay: 0, charge: 1, nextAtk: 1e9 }); Object.assign(q, { x: 790, y: 450, nextAtk: 1e9 }); return { b, p, q };
}
const fan = (b, look, who, n = 1) => { for (let i = 0; i < n; i++) b.handle(b.join('tok' + look + i, 'F' + i), { t: 'vote', for: who }); };

test('a tap adds the same character that was tapped, with the voter\'s name', () => {
  const b = make(), id = b.join('t', 'Asha'); b.handle(id, { t: 'vote', for: 'chai' }); const f = b.fighters.get('chai');
  assert.equal(f.votes, 1); assert.equal(f.minis[0].name, 'Asha'); assert.equal(f.minis[0].look, 'chai'); assert.equal(f.minis[0].by, id);
});
test('every tap adds one more until there is no room, and auto-clickers are held back', () => {
  const b = make(), id = b.join('t', 'A', 'tung'), f = b.fighters.get('chai'), v = () => b.handle(id, { t: 'vote', for: 'chai' });
  v(); v(); assert.equal(f.votes, 2); assert.equal(f.minis.length, 2);
  for (let i = 0; i < 500; i++) v(); assert.equal(f.votes, TAP_RATE);
  for (let i = 0; i < 30; i++) { b.step(1 / 30); for (let j = 0; j < 9; j++) v(); } assert.ok(f.votes >= 20 && f.votes <= 23, 'votes ' + f.votes); assert.equal(f.minis.length, MAX_MINIS);
});
test('the crown cannot fall, moves when overtaken, and always wins', () => {
  const { b, p, q } = duel('tung'); fan(b, 'sheru', 'chai', 3); q.minis = []; b.hurt(q, 9999, p); assert.ok(q.alive); assert.equal(q.hp, 1);
  fan(b, 'chai', 'tung', 4); assert.equal(b.leader.id, 'tung'); b.hurt(q, 9999, p); assert.ok(!q.alive); b.step(1 / 30); assert.equal(b.winner.id, 'tung');
});
test('computer players fill in with plain names, and step aside for real people', () => {
  const b = new Battle(seeded(5)); until(b, 'WIN'); const names = b.full().winner.fans.map(f => f[0]); assert.ok(names.length); assert.ok(names.every(n => !/bot/i.test(n)));
  const c = new Battle(seeded(5)); for (let k = 0; k < 6; k++) c.join('t' + k, 'P'); until(c, 'WIN'); assert.ok(c.list.every(f => f.votes === 0));
});
test('computer players never take the place of a real person', () => {
  const b = make(), f = b.fighters.get('chai'), bot = b.crew[0]; for (let i = 0; i < 20; i++) b.vote(bot, 'chai'); assert.equal(f.minis.length, 3);
  fan(b, 'x', 'chai', MAX_MINIS); assert.equal(f.minis.length, MAX_MINIS); assert.ok(f.minis.every(m => m.by > 0));
});
test('stop tapping and others overtake you', () => {
  let lost = 0; for (let i = 0; i < 20; i++) { const b = new Battle(seeded(i + 3)), id = b.join('t', 'A'); until(b, 'FIGHT'); for (let j = 0; j < 8; j++) b.handle(id, { t: 'vote', for: 'lirili' }); until(b, 'WIN'); lost += b.winner.id !== 'lirili'; } assert.ok(lost >= 14, 'lost ' + lost);
});
test('keep tapping and you usually win; the most taps wins every time', () => {
  let won = 0; for (let i = 0; i < 20; i++) { const b = new Battle(seeded(i + 3)), id = b.join('t', 'A', 'tung'); for (let k = 0; b.phase !== 'WIN'; k++) { b.step(1 / 30); if (k % 5 === 0) b.handle(id, { t: 'vote', for: 'lirili' }); } won += b.winner.id === 'lirili'; assert.equal(b.winner.votes, Math.max(...b.list.map(f => f.votes))); } assert.ok(won >= 14, 'won ' + won);
});
test('voting works in every phase; votes for the fallen or the made-up do nothing', () => {
  const b = make(); fan(b, 'tung', 'chai'); until(b, 'FIGHT'); const f = b.fighters.get('chai'), n = f.votes; fan(b, 'sheru', 'chai'); assert.equal(f.votes, n + 1);
  b.fighters.get('banana').alive = false; fan(b, 'lirili', 'banana'); fan(b, 'banana', 'constructor'); assert.equal(b.fighters.get('banana').votes, 0);
  until(b, 'WIN'); fan(b, 'chai', 'lirili'); until(b, 'READY'); assert.equal(b.fighters.get('lirili').votes, 1); assert.equal(b.fighters.get('chai').votes, 0);
});
test('minis take the hits before the fighter; a full squad gets stronger instead', () => {
  const { b, p, q } = duel('tung'); fan(b, 'chai', 'chai'); b.hurt(q, 10, p); assert.equal(q.hp, HP); assert.equal(q.minis[0].hp, MINI_HP - 10); b.hurt(q, 99, p); assert.equal(q.minis.length, 0); b.hurt(q, 10, p); assert.equal(q.hp, HP - 10);
  const c = make(); fan(c, 'tung', 'chai', MAX_MINIS + 3); const f = c.fighters.get('chai'); assert.equal(f.minis.length, MAX_MINIS); assert.equal(f.votes, MAX_MINIS + 3); assert.equal(f.minis.reduce((s, m) => s + m.hp, 0), MAX_MINIS * MINI_HP + 3 * FULL_HP);
});
test('all eight fighter powers are different', () => {
  const seen = new Set(); for (const id of IDS) { const { b, p, q } = duel(id); b.power(p); const now = [b.peels.length, b.shots.length, p.spin > 0, p.dash > 0, b.later.length, q.stun > 0, q.slow > 0, q.kx > 500].join(); for (let i = 0; i < 90; i++) b.step(1 / 30); assert.ok(q.hp < HP, id); seen.add(now); } assert.equal(seen.size, 8);
});
test('all eight mini powers work', () => {
  const g = look => { const d = duel('tung'); fan(d.b, look, 'chai'); d.q.minis[0].look = look; return d; }; let d;
  d = g('tung'); d.b.hurt(d.q, 5, d.p); assert.equal(d.p.hp, HP - 4); d = make(); fan(d, 'x', 'sheru'); assert.ok(d.fighters.get('sheru').minis[0].hp > MINI_HP); d = g('patapim'); d.b.hurt(d.q, 8, d.p); assert.equal(d.q.minis[0].hp, MINI_HP - 6);
  d = g('banana'); d.b.hurt(d.q, 5, d.p); assert.ok(d.p.kx < 0); d = g('ballerina'); let n = 0; for (let i = 0; i < 200; i++) { d.q.minis[0].hp = 24; d.b.hurt(d.q, 1, d.p); if (d.q.minis[0].hp === 24) n++; } assert.ok(n > 30 && n < 75);
  d = g('chai'); d.q.minis[0].hp = 5; d.p.x = 100; for (let i = 0; i < 60; i++) d.b.step(1 / 30); assert.ok(d.q.minis[0].hp > 7);
  const c = look => { const e = g(look); e.q.charge = 0; e.p.x = 100; e.q.dx = 1; const x = e.q.x; for (let i = 0; i < 30; i++) e.b.step(1 / 30); return [e.q.charge, e.q.x - x]; }; assert.ok(c('lirili')[0] > c('tung')[0]); assert.ok(c('tralalero')[1] > c('tung')[1] + 5);
});
test('time running out: most votes wins', () => { const { b, p, q } = duel('tung'); p.x = 100; q.x = 1000; fan(b, 'sheru', 'chai', 2); fan(b, 'chai', 'tung', 5); b.left = .01; b.step(1 / 30); assert.equal(b.winner.id, 'tung'); assert.equal(b.wins.tung, 1); });
test('taps charge one super, which sets off the power at once', () => {
  const { b, p, q } = duel('patapim'), id = b.join('t', 'A'), me = b.people.get(id), go = () => b.handle(id, { t: 'super', for: 'patapim' }), used = () => b.events.filter(e => e[0] === 'u').length; p.charge = 0;
  for (let i = 0; i < SUPER_TAPS - 1; i++) b.vote(me, 'patapim'); go(); assert.equal(used(), 0); b.vote(me, 'patapim'); go(); assert.equal(used(), 1); assert.ok(q.hp < HP); assert.equal(me.fuel, 0); go(); assert.equal(used(), 1);
  for (let i = 0; i < SUPER_TAPS; i++) b.vote(me, 'patapim'); go(); assert.equal(used(), 1, 'too soon'); b.handle(id, { t: 'super', for: 'constructor' }); b.now += 3; go(); assert.equal(used(), 2);
});
test('everyone starts on the sand, inside the tide line', () => { for (let s = 1; s < 30; s++) for (const f of make(s).list) assert.ok(f.x > 60 && f.x < WORLD.w - 60 && f.y > 215 && f.y < WORLD.h - 70); assert.ok(RING.max > Math.hypot(WORLD.w, WORLD.h) / 2); });
test('battles loop forever', () => { const b = make(); for (let i = 0; i < 3; i++) { until(b, 'WIN'); until(b, 'READY'); } });
test('names are cleaned', () => { assert.equal(cleanName('F.u.c.k'), 'Someone'); assert.equal(cleanName('  गीता  '), 'गीता'); assert.equal(cleanName('x'.repeat(50)).length, 14); });
