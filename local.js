// Stands in for the server: same messages as server.js, but the battle runs on this page.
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
