'use strict';
/* Damage, status effects, projectiles, ground zones and telegraphed hazards. */
const DOT_COL = { fire: '#ffb03c', poison: '#d79aff' };
const Combat = {
  shots: new Pool(260, () => ({ hit: new Set() })), zones: [], hazards: [], lobs: [],
  clear() { this.shots.clear(); this.zones = []; this.hazards = []; this.lobs = []; },
  /* The player hits an enemy. mul scales Attack. */
  hit(e, o) {
    if (e.dead || e.spawnT > 0 || e.immune) { if (e.immune) FX.num(e.x, e.y - e.h, 'IMMUNE', '#8ab4ff'); return 0; }
    const p = G.p, el = o.el || 'none'; let d = p.atk * o.mul * (o.skill ? 1 + p.m.skillDmg : 1) * p.elemMult(el) * (p.rageT ? 1.3 : 1) * rand(.9, 1.1);
    if (e.el && el === e.el) d *= .5; if ((el === 'fire' && e.el === 'ice') || (el === 'ice' && e.el === 'fire')) d *= 1.5;
    if (e.freezeT > 0) d *= p.path('ice') === 5 ? 1.6 : 1.2;
    e.by = p; const crit = chance(p.crit); if (crit) d *= p.critDmg;
    d *= 100 / (100 + e.def * 5); if (e.affix === 'shielded' && e.guard > 0) { e.guard--; d *= .3; FX.num(e.x, e.y - e.h - 6, 'BLOCK', '#8ab4ff'); }
    d = Math.max(1, Math.round(d)); e.hp -= d; p.stats.dealt += d; e.flash = .1; e.alert = true;
    FX.num(e.x, e.y - e.h, crit ? d + '!' : d, crit ? '#ffe14a' : ELEMENTS[el].color, crit ? 2 : 1); Snd.play(crit ? 'crit' : 'hit');
    FX.burst(e.x, e.y - e.h / 2, ELEMENTS[el].color, crit ? 9 : 4, 80); if (crit) { G.hitstop(.04); G.shake(2); }
    if (o.kb) this.knock(e, o.fx ?? p.x, o.fy ?? p.y, o.kb);
    if (p.lifesteal && !o.noLeech) p.heal(d * p.lifesteal, true);
    if (!o.noProc) this.procs(e, el, o); else if (o.apply) this.apply(e, o.apply);
    if (e.hp <= 0) this.kill(e); return d;
  },
  procs(e, el, o) {
    const m = G.p.m; if (el !== 'none' && el !== 'thunder') this.apply(e, el);
    if (chance(m.burn)) this.apply(e, 'fire'); if (chance(m.chill)) this.apply(e, 'ice'); if (chance(m.venom)) this.apply(e, 'poison'); if (chance(m.sticky)) e.slowT = 2;
    if (chance(m.shock) && !o.chain) this.chain(e, 2, .4);
  },
  apply(e, el, n = 1) {
    const p = e.by = G.p;
    if (el === 'fire') { e.burnT = 3; e.burnD = p.atk * .3 * p.elemMult('fire'); }
    if (el === 'poison') { e.poiT = 5; e.poiN = Math.min(8, e.poiN + n); e.poiD = p.atk * .1 * p.elemMult('poison'); }
    if (el === 'ice') { e.chillT = 2.5; e.chillN += n; if (e.chillN >= 3) this.freeze(e, 1.2); }
  },
  freeze(e, t) { e.chillN = 0; if (e.boss) { e.chillT = 3; return; } if (e.freezeT <= 0) { e.freezeT = t; Snd.play('freeze'); FX.burst(e.x, e.y - 6, '#dffaff', 8, 50); } },
  /* Damage over time and thorns: no crits, no procs. */
  raw(e, d, color) { if (e.dead || e.immune) return; d = Math.max(1, Math.round(d)); e.hp -= d; G.p.stats.dealt += d; FX.num(e.x, e.y - e.h, d, color); if (e.hp <= 0) this.kill(e); },
  chain(from, n, mul, skill) { const seen = new Set([from]); let c = from; for (let i = 0; i < n; i++) { const nx = G.nearest(c.x, c.y, 85, e => !seen.has(e)); if (!nx) break; seen.add(nx); FX.bolt(c.x, c.y - 8, nx.x, nx.y - 8); this.hit(nx, { mul, el: 'thunder', noProc: true, skill }); nx.stunT = Math.max(nx.stunT, nx.boss ? 0 : .15); c = nx; } if (seen.size > 1) Snd.play('zap'); },
  knock(e, x, y, f) { if (e.boss) return; const a = Math.atan2(e.y - y, e.x - x), k = f * (e.def0.heavy ? .3 : 1) * (e.elite ? .6 : 1); e.kx = Math.cos(a) * k; e.ky = Math.sin(a) * k; },
  area(x, y, r, o) { let n = 0; for (const e of [...G.enemies]) if (!e.dead && dist(x, y, e.x, e.y) < r + e.r) { this.hit(e, { fx: x, fy: y, ...o }); n++; if (o.stun && !e.boss) e.stunT = o.stun; if (o.freeze) this.freeze(e, o.freeze); } G.hitProps(x, y, r); return n; },
  kill(e) {
    if (e.dead) return; e.dead = true; const p = G.p; p.stats.kills++;
    Snd.play(e.boss ? 'bossdie' : 'die'); FX.corpse(e.sprite(), e.x, e.y + 2, e.scale); FX.burst(e.x, e.y - e.h / 2, e.color, e.boss ? 60 : 12, e.boss ? 170 : 90); if (!e.boss) G.hitstop(.025);
    G.everyone(() => Save.rec('bestiary', e.type, 1));
    if (p.m.explode && !e.boss) { FX.ring(e.x, e.y, 36, '#ff8a3c', .25, 3); Snd.play('explode'); for (const o of [...G.enemies]) if (!o.dead && dist(o.x, o.y, e.x, e.y) < 36 + o.r) this.raw(o, p.atk * p.m.explode, '#ffb03c'); }
    if (p.path('fire') >= 4 && e.burnT > 0) { FX.ring(e.x, e.y, 42, '#ff5a3c', .3, 3); FX.burst(e.x, e.y, '#ffb03c', 14, 120); for (const o of [...G.enemies]) if (!o.dead && dist(o.x, o.y, e.x, e.y) < 42 + o.r) { this.raw(o, p.atk * .8 * p.elemMult('fire'), '#ffb03c'); this.apply(o, 'fire'); } }
    if (p.path('poison') === 5 && e.poiT > 0) for (const o of G.enemies) if (!o.dead && dist(o.x, o.y, e.x, e.y) < 70) { this.apply(o, 'poison', Math.ceil(e.poiN / 2)); FX.bolt(e.x, e.y - 6, o.x, o.y - 6, '#c98af0'); }
    if (e.affix === 'volcanic') for (let i = 0; i < 8; i++) this.shoot({ x: e.x, y: e.y, a: i / 8 * TAU, spd: 75, dmg: e.atk * .7, el: 'fire', kind: 'orb' });
    if (e.def0.puddle) this.zone({ x: e.x, y: e.y, r: 20, t: 3.5, kind: 'poison', el: 'poison', dmg: e.atk * .25, mine: false });
    if (ENEMIES[e.type]) { G.everyone(() => World.count('kill', e.type)); if ((e.elite || e.def0.rare) && !e.eaten) World.husk(e); else if (e.elite) G.everyone(() => World.count('husk')); }
    Items.dropFor(e); if (e.boss) G.bossDied(e);
  },
  shoot(o) { const s = this.shots.get(); s.hit.clear(); Object.assign(s, { vx: Math.cos(o.a) * o.spd, vy: Math.sin(o.a) * o.spd, r: 4, life: 3, pierce: 0, mine: false, el: 'none', kind: 'orb', home: 0, mul: 1, skill: false, dmg: 0, t: 0, zone: null, web: 0, p: G.p, nid: 0 }, o); s.color = o.color || ELEMENTS[s.el].color; return s; },
  zone(o) { const z = { t: 3, kind: 'poison', mul: 0, dmg: 0, el: 'none', tick: rand(.1, .3), mine: true, age: 0, p: G.p, ...o }; z.max = z.t; if (this.zones.length > 45) this.zones.shift(); this.zones.push(z); return z; },
  /* Enemy telegraphs: circle fills up, then lands. */
  circle(x, y, r, delay, dmg, el = 'none', cb) { this.hazards.push({ type: 'circle', x, y, r, t: 0, delay, dmg, el, cb }); },
  shockwave(x, y, max, spd, dmg, el = 'none', delay = 0) { this.hazards.push({ type: 'wave', x, y, r: 6, max, spd, dmg, el, t: -delay }); },
  laser(b, a, rot, dur, dmg, warn = .9) { this.hazards.push({ type: 'laser', src: b, a, rot, dur, dmg, warn, t: 0, len: 0 }); },
  strike(x, y, delay, dmg) { this.circle(x, y, 17, delay, dmg, 'thunder', () => { FX.bolt(x + rand(-10, 10), y - 130, x, y); Snd.play('zap'); }); },
  lob(x0, y0, x1, y1, dur, color, cb, size = 5) { this.lobs.push({ x0, y0, x1, y1, dur, color, cb, size, t: 0, p: G.p }); },
  update(dt) {
    const P = G.players, map = G.map, here = q => P.includes(q);
    for (const s of this.shots.items) {
      if (!s.on) continue; if (s.mine && !here(s.p)) { s.on = false; continue; } s.life -= dt; s.t += dt; if (s.life <= 0) { s.on = false; continue; }
      if (s.home) { const tg = s.mine ? G.nearest(s.x, s.y, 120) : G.closest(s.x, s.y); if (tg) { const a = Math.atan2(s.vy, s.vx), sp = Math.hypot(s.vx, s.vy), n = a + clamp(angDiff(a, Math.atan2(tg.y - 5 - s.y, tg.x - s.x)), -s.home * dt, s.home * dt); s.vx = Math.cos(n) * sp; s.vy = Math.sin(n) * sp; } }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (map.solid(Math.floor(s.x / TILE), Math.floor((s.y + 4) / TILE), 1)) { s.on = false; FX.burst(s.x, s.y, s.color, 4, 40); if (s.mine) map.breakCrack(s.x, s.y, 6); continue; }
      if (s.el === 'fire' && chance(dt * 20)) FX.part(s.x, s.y, 0, -10, .3, '#ffb03c', 2);
      if (s.mine) {
        G.hitProps(s.x, s.y, 3);
        for (const e of G.enemies) if (!e.dead && !(e.spawnT > 0) && !s.hit.has(e) && dist(s.x, s.y, e.x, e.y - e.h * .4) < s.r + e.r + 2) { s.hit.add(e); G.as(s.p, () => this.hit(e, { mul: s.mul, el: s.el, kb: 60, fx: s.x - s.vx, fy: s.y - s.vy, skill: s.skill, noProc: s.noProc, apply: s.noProc ? s.el : null })); if (s.pierce-- <= 0) { s.on = false; break; } }
      } else for (const p of P) if (s.on && dist(s.x, s.y, p.x, p.y - 5) < s.r + p.r - 1 && !p.air && p.dashT <= 0 && !p.dead) { if (p.hurt(s.dmg, s.el, { x: s.x - s.vx, y: s.y - s.vy, hp: 0 }) && s.web) p.webT = s.web; if (p.inv > 0) { s.on = false; FX.burst(s.x, s.y, s.color, 5, 50); } }
    }
    for (const z of this.zones) {
      if (z.mine && !here(z.p)) { z.t = 0; continue; } z.t -= dt; z.age += dt; z.tick -= dt; if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; } if (z.vx) { z.x += z.vx * dt; z.y += z.vy * dt; }
      if (z.tick > 0) { if (z.mine && z.slow) for (const e of G.enemies) if (dist(z.x, z.y, e.x, e.y) < z.r + 4) e.slowT = Math.max(e.slowT, .25); continue; } z.tick = z.every || .5;
      if (z.mine) { G.as(z.p, () => { for (const e of [...G.enemies]) if (!e.dead && dist(z.x, z.y, e.x, e.y) < z.r + e.r * .6) this.hit(e, { mul: z.mul, el: z.el, noProc: true, apply: z.el, skill: z.skill, noLeech: true }); }); }
      else for (const p of P) if (!p.air && !p.dead && dist(z.x, z.y, p.x, p.y) < z.r + 2) { if (z.kind === 'web') p.webT = .6; else if (p.dashT <= 0 && p.hurtT <= 0) { p.dot(z.dmg * (1 - p.res[z.el])); if (z.el === 'poison') p.poiT = 1.2; } }
    }
    this.zones = this.zones.filter(z => z.t > 0);
    for (const h of [...this.hazards]) {
      h.t += dt;
      if (h.type === 'circle' && h.t >= h.delay) { h.done = true; if (h.cb) h.cb(h); FX.ring(h.x, h.y, h.r, ELEMENTS[h.el].color, .25, 3); FX.burst(h.x, h.y, h.el === 'none' ? '#c8c0b0' : ELEMENTS[h.el].color, 10, 90); G.shake(2); if (h.dmg) for (const p of P) if (dist(h.x, h.y, p.x, p.y) < h.r + 3) p.hurt(h.dmg, h.el, { x: h.x, y: h.y, hp: 0 }); }
      if (h.type === 'wave' && h.t > 0) { h.r += h.spd * dt; if (h.r > h.max) h.done = true; for (const p of P) if (Math.abs(dist(h.x, h.y, p.x, p.y) - h.r) < 6 && map.los(h.x, h.y, p.x, p.y, 1)) p.hurt(h.dmg, h.el, { x: h.x, y: h.y, hp: 0 }); }
      if (h.type === 'laser') { if (h.src.dead || h.t > h.warn + h.dur) { h.done = true; continue; } h.x = h.src.x; h.y = h.src.y - (h.src.type === 'core' ? 0 : 10); const on = h.t > h.warn; if (on) h.a += h.rot * dt; let L = 0; const cx = Math.cos(h.a), cy = Math.sin(h.a); while (L < 340 && !map.solid(Math.floor((h.x + cx * L) / TILE), Math.floor((h.y + cy * L) / TILE), 1)) L += 5; h.len = L; if (on) { for (const p of P) { const dx = p.x - h.x, dy = p.y - 4 - h.y, al = dx * cx + dy * cy; if (al > 0 && al < L && Math.abs(-dx * cy + dy * cx) < 5 + p.r * .5) p.hurt(h.dmg, 'none', { x: h.x, y: h.y, hp: 0 }); } if (chance(dt * 30)) FX.burst(h.x + cx * L, h.y + cy * L, '#ff8a9a', 2, 60); } }
    }
    this.hazards = this.hazards.filter(h => !h.done);
    for (const l of [...this.lobs]) { l.t += dt; if (l.t >= l.dur) { l.done = true; if (here(l.p)) G.as(l.p, () => l.cb(l.x1, l.y1)); } }
    this.lobs = this.lobs.filter(l => !l.done);
  },
  drawGround(g, cam, t) {
    const Z = { sticky: ['#46c45e', '#86ea78'], poison: ['#7a35b0', '#c4f04a'], fire: ['#c8401c', '#ffb03c'], web: ['#8a86a0', '#d8d4e8'], cloud: ['#7a35b0', '#c98af0'], blizzard: ['#66b8f0', '#ffffff'], ice: ['#66b8f0', '#dffaff'] };
    for (const z of this.zones) {
      const c = Z[z.kind], x = z.x - cam.x, y = z.y - cam.y, r = z.r * Math.min(1, z.age * 6), a = Math.min(1, z.t * 2); if (x < -80 || y < -80 || x > G.W + 80 || y > G.H + 80) continue;
      pixelDisc(g, x, y, r, c[0], (z.kind === 'cloud' || z.kind === 'blizzard' ? .22 : .42) * a); pixelRing(g, x, y, r, c[z.mine ? 0 : 1], 1, .7 * a);
      g.fillStyle = c[1]; const n = Math.ceil(z.r / 5); for (let i = 0; i < n; i++) { const h = hash2(i, z.max * 1000 | 0), an = h * TAU + (z.kind === 'blizzard' ? t * 3 : z.kind === 'cloud' ? t * .6 : 0), rr = r * hash2(i + 9, 3) * .9, ph = (t * 1.5 + h * 3) % 1; g.globalAlpha = a * (1 - ph) * .9; const s = z.kind === 'fire' ? 2 + (1 - ph) * 2 : 2; g.fillRect(Math.round(x + Math.cos(an) * rr), Math.round(y + Math.sin(an) * rr * .85 - (z.kind === 'web' ? 0 : ph * (z.kind === 'fire' ? 9 : 5))), s, s); }
      g.globalAlpha = 1;
      if (z.kind === 'web') { g.globalAlpha = .5 * a; g.strokeStyle = '#d8d4e8'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 4; i++) { const q = i / 4 * Math.PI; g.moveTo(x - Math.cos(q) * r, y - Math.sin(q) * r * .85); g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r * .85); } g.stroke(); g.globalAlpha = 1; }
    }
    for (const h of this.hazards) {
      const x = h.x - cam.x, y = h.y - cam.y;
      if (h.type === 'circle') { const k = clamp(h.t / h.delay, 0, 1); pixelDisc(g, x, y, h.r, '#ff3a4a', .16); pixelDisc(g, x, y, h.r * k, '#ff3a4a', .28); pixelRing(g, x, y, h.r, '#ff6a6a', 2, .9); }
      if (h.type === 'wave' && h.t > 0) { const c = h.el === 'none' ? '#ffd0a0' : ELEMENTS[h.el].color; const n = Math.ceil(h.r * TAU / 5); for (let i = 0; i < n; i++) { const a = i / n * TAU, hh = 4 + ((i * 7) % 5); g.fillStyle = i % 2 ? c : '#fff'; g.fillRect(Math.round(x + Math.cos(a) * h.r), Math.round(y + Math.sin(a) * h.r - hh), 2, hh); } }
    }
  },
  draw(g, cam, t) {
    for (const h of this.hazards) if (h.type === 'laser' && h.x !== undefined) { const x = h.x - cam.x, y = h.y - cam.y, X = x + Math.cos(h.a) * h.len, Y = y + Math.sin(h.a) * h.len, on = h.t > h.warn; for (const [w, c] of on ? [[11 + Math.sin(t * 40) * 2, '#a8235a'], [7, '#ff5a7a'], [3, '#fff']] : [[1, '#ff6a6a']]) { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = on ? .85 : .4 + .4 * (Math.floor(t * 12) % 2); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } g.globalAlpha = 1; }
    for (const s of this.shots.items) {
      if (!s.on) continue; const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y); if (x < -20 || y < -20 || x > G.W + 20 || y > G.H + 20) continue; const a = Math.atan2(s.vy, s.vx);
      if (s.kind === 'arrow' || s.kind === 'shard') { const L = s.kind === 'arrow' ? 11 : 9, c = Math.cos(a), q = Math.sin(a); for (let i = 0; i < L; i++) { g.fillStyle = s.kind === 'shard' ? (i > L - 4 ? '#fff' : s.color) : i > L - 4 ? '#e9e4d0' : i < 3 ? '#ff7a6a' : '#a5672f'; const w = s.kind === 'shard' ? (i > L - 3 || i < 2 ? 2 : 3) : i > L - 4 || i < 2 ? 2 : 1; g.fillRect(Math.round(x + c * (i - L / 2) - w / 2), Math.round(y + q * (i - L / 2) - w / 2), w, w); } }
      else if (s.kind === 'bone') { g.save(); g.translate(x, y); g.rotate(s.t * 14); g.drawImage(OBJ.bone, -8, -3); g.restore(); }
      else { const r = Math.max(2, Math.round(s.r + Math.sin(s.t * 20) * .6)), c = s.mine ? s.color : s.el === 'none' ? '#ff5a9a' : s.color; g.fillStyle = s.mine ? '#1a1430' : '#2a0818'; g.fillRect(x - r - 1, y - r + 1, r * 2 + 2, r * 2 - 2); g.fillRect(x - r + 1, y - r - 1, r * 2 - 2, r * 2 + 2); g.fillStyle = c; g.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); g.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 2, 2); }
    }
    for (const l of this.lobs) { const k = l.t / l.dur, x = lerp(l.x0, l.x1, k) - cam.x, gy = lerp(l.y0, l.y1, k) - cam.y, y = gy - Math.sin(k * Math.PI) * 38, s = l.size; g.fillStyle = 'rgba(6,3,14,.4)'; g.fillRect(Math.round(x - s), Math.round(gy), s * 2, 2); g.fillStyle = '#1a1430'; g.fillRect(Math.round(x - s - 1), Math.round(y - s), s * 2 + 2, s * 2); g.fillRect(Math.round(x - s + 1), Math.round(y - s - 1), s * 2 - 2, s * 2 + 2); g.fillStyle = l.color; g.fillRect(Math.round(x - s), Math.round(y - s + 2), s * 2, s * 2 - 4); g.fillRect(Math.round(x - s + 2), Math.round(y - s), s * 2 - 4, s * 2); g.fillStyle = '#fff'; g.fillRect(Math.round(x - s + 1), Math.round(y - s + 2), 2, 2); }
  },
};
