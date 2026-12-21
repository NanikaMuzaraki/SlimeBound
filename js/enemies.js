'use strict';
/* Enemy state machine: idle > chase > windup > attack > recover, plus retreat for ranged types. */
class Enemy {
  constructor(type, x, y, o = {}) {
    const d = this.def0 = ENEMIES[type] || BOSSES[type], f = G.floor - 1, c = G.corruption, L = G.loop; this.type = type; this.boss = !!BOSSES[type]; this.elite = !!o.elite;
    const hm = this.boss ? (1 + .3 * c) * (L ? Math.max(1, 30000 / d.hp) * Math.pow(2, L) : 1) * (G.mode === 'rush' ? .8 : 1) : (1 + .6 * f + .13 * f * f) * (1 + .3 * c) * (L ? (1 + 7 / (f + 1)) * Math.pow(1.7, L) : 1), am = this.boss ? (1 + .2 * c) * (L ? Math.max(1, 28 / d.atk) * Math.pow(1.5, L) : 1) : (1 + .24 * f) * (1 + .2 * c) * (L ? (1 + 1.6 / (f + 1)) * Math.pow(1.45, L) : 1);
    const crew = 1 + (this.boss ? .8 : .6) * (G.players.length - 1); // bigger parties meet tougher monsters
    this.maxHp = this.hp = Math.round(d.hp * hm * crew * (o.elite ? 3.2 : 1) * (o.hp || 1)); this.atk = d.atk * am * (o.elite ? 1.35 : 1); this.def = d.def + f * .5; this.el = d.el || (o.elite && d.eliteEl) || null;
    this.scale = d.scale || (o.elite ? 1.5 : 1); this.r = d.r * (o.elite ? 1.35 : 1); this.br = this.boss ? 7 : Math.min(7, d.r); this.name = o.elite ? d.elite : d.name;
    this.affix = o.elite ? o.affix || pick(Object.keys(ELITE_AFFIXES)) : null; if (this.affix === 'shielded') this.guard = 8;
    const im = SPR[d.art][0]; this.h = im.height * this.scale; this.color = this.boss ? '#ff8a7a' : d.color || Object.values(ART[d.art].pal)[0];
    Object.assign(this, { x, y, kx: 0, ky: 0, state: 'idle', st: 0, cd: rand(.3, 1.2), aim: 0, t: rand(9), alert: !!o.alert, wait: rand(2, 3.4), spawnT: o.spawn ? .8 : 0, side: chance(.5) ? 1 : -1, wx: 0, wy: 0, wt: 0, flash: 0, burnT: 0, burnD: 0, poiT: 0, poiN: 0, poiD: 0, chillT: 0, chillN: 0, freezeT: 0, stunT: 0, slowT: 0, dotT: 0, dead: false, moving: false, room: o.room, small: o.small, blink: 2, summonT: 5, z: 0 });
  }
  sprite() { const s = SPR[this.art || this.def0.art]; if (this.def0.fly && s.length > 1) return s[Math.floor(this.t * 9) % 2]; return s[this.moving || this.boss ? Math.floor(this.t * (this.boss ? 3 : 7)) % s.length : 0]; }
  get mode() { return this.def0.phase ? 2 : this.def0.fly ? 1 : 0; }
  walk(dx, dy, s, dt) { this.moving = true; return G.map.move(this, dx * s * dt, dy * s * dt, this.mode); }
  /* Burns and poison are credited to whoever caused them. */
  ail(d, color) { G.as(G.players.includes(this.by) ? this.by : G.p, () => Combat.raw(this, d, color)); }
  update(dt) {
    const p = G.p; if (this.spawnT > 0) { this.spawnT -= dt; if (this.spawnT <= 0) FX.burst(this.x, this.y - 6, '#c98af0', 10, 70); return; }
    this.t += dt; this.moving = false; for (const k of ['flash', 'burnT', 'poiT', 'chillT', 'freezeT', 'stunT', 'slowT', 'cd', 'blink']) if (this[k] > 0) this[k] -= dt; if (this.poiT <= 0) this.poiN = 0; if (this.chillT <= 0) this.chillN = 0;
    this.dotT += dt; if (this.dotT > .5) { this.dotT -= .5; if (this.burnT > 0) { this.ail(this.burnD * .5, DOT_COL.fire); FX.part(this.x + rand(-5, 5), this.y - rand(4, 14), 0, -25, .5, '#ff8a3c', 2); } if (!this.dead && this.poiT > 0) { this.ail(this.poiD * this.poiN * .5, DOT_COL.poison); FX.part(this.x + rand(-5, 5), this.y - rand(4, 14), 0, -20, .5, '#c4f04a', 2); } if (this.dead) return; }
    if (Math.abs(this.kx) + Math.abs(this.ky) > 5) { G.map.move(this, this.kx * dt, this.ky * dt, this.mode); this.kx *= Math.exp(-8 * dt); this.ky *= Math.exp(-8 * dt); }
    if (this.freezeT > 0 || this.stunT > 0) { if (this.state === 'windup') this.state = 'chase'; return; }
    if (this.boss) return Bosses.update(this, dt);
    const d = dist(this.x, this.y, p.x, p.y), sp = this.def0.speed * (this.slowT > 0 ? .4 : this.chillT > 0 ? .55 : 1) * (this.affix === 'swift' ? 1.5 : 1);
    if (p.dead) return;
    if (this.state === 'idle') {
      this.wait -= dt; this.wt -= dt; if (this.wt <= 0) { this.wt = rand(.6, 1.8); const a = rand(TAU); const go = chance(.5); this.wx = go ? Math.cos(a) : 0; this.wy = go ? Math.sin(a) : 0; } if (this.wx || this.wy) this.walk(this.wx, this.wy, sp * .35, dt);
      const inRoom = p.room && p.room.i === this.room; if (this.alert || (inRoom && (this.wait < 0 || (d < 115 && G.map.los(this.x, this.y, p.x, p.y))))) { this.state = 'chase'; this.alert = true; FX.text(this.x, this.y - this.h - 2, '!', '#ffe14a', 2); }
      return;
    }
    if (this.elite) this.eliteTick(dt, d);
    AI[this.def0.ai](this, dt, sp, d, p);
    for (const o of G.enemies) if (o !== this && !o.dead && !o.boss) { const dx = this.x - o.x, dy = this.y - o.y, q = dx * dx + dy * dy, m = this.r + o.r; if (q < m * m && q > .01) { const l = Math.sqrt(q); G.map.move(this, dx / l * 26 * dt, dy / l * 26 * dt, this.mode); } }
  }
  eliteTick(dt, d) {
    if (this.affix === 'summoner') { this.summonT -= dt; if (this.summonT <= 0) { this.summonT = 7; if (G.enemies.length < 10) { Snd.play('cast'); G.spawnNear(this, G.map.rollEnemy(), 1); } } }
    if (this.affix === 'volcanic') { this.summonT -= dt; if (this.summonT <= 0) { this.summonT = 2.6; Combat.circle(G.p.x, G.p.y, 20, .9, this.atk * .8, 'fire'); } }
    if (this.affix === 'shielded' && this.guard <= 0) { this.summonT -= dt; if (this.summonT <= 0) { this.summonT = 6; this.guard = 5; } }
  }
  strike(mult = 1) { const p = G.p; if (p.hurt(this.atk * mult, this.el || 'none', this)) { if (this.affix === 'vampiric') { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .08); FX.num(this.x, this.y - this.h, '+', '#ff5a6e'); } return true; } }
  draw(g, cam) {
    const foe = this.tg || G.p, x = Math.round(this.x - cam.x), y = Math.round(this.y - cam.y), s = this.scale; if (this.hidden || x < -60 || y < -60 || x > G.W + 60 || y > G.H + 90) return;
    if (this.spawnT > 0) { const k = 1 - this.spawnT / .8; pixelRing(g, x, y, this.r * 2 * k + 3, '#c98af0', 2, .9); pixelRing(g, x, y, this.r * 1.2, '#7048c0', 1, k); return; }
    const im = this.sprite(), fly = this.def0.fly ? 5 + Math.sin(this.t * 5) * 2.5 : 0, hop = this.moving && !fly ? Math.abs(Math.sin(this.t * 9)) * 2 : 0;
    let w = im.width * s, h = im.height * s, ox = 0; const wind = this.state === 'windup', q = wind ? 1 - this.st / this.def0.wind : 0;
    if (wind) { h *= 1 - q * .16; w *= 1 + q * .12; ox = -Math.cos(this.aim) * q * 4; } if (this.state === 'attack') { h *= 1.06; } if (this.freezeT > 0) ox = 0; const bz = this.z;
    g.fillStyle = 'rgba(6,3,14,.38)'; const sw = Math.round(im.width * s * .62); g.fillRect(x - (sw >> 1), y, sw, 2); g.fillRect(x - (sw >> 1) + 2, y - 1, sw - 4, 4);
    if (this.elite) { g.globalAlpha = .3 + .12 * Math.sin(this.t * 4); const c = ELITE_AFFIXES[this.affix].color, G2 = glow(c); g.drawImage(G2, x - w * .9, y - h * 1.3, w * 1.8, h * 1.8); g.globalAlpha = 1; }
    const dx = Math.round(x - w / 2 + ox), dy = Math.round(y - h + 3 - fly - hop - bz), flip = this.def0.weapon && foe.x < this.x;
    if (this.fade < 1) g.globalAlpha = this.fade; g.drawImage(im, dx, dy, Math.round(w), Math.round(h)); g.globalAlpha = 1;
    if (this.flash > 0 || (wind && Math.floor(this.t * 14) % 2)) { g.globalAlpha = this.flash > 0 ? .85 : .35; g.drawImage(silhouette(im, '#ffffff'), dx, dy, Math.round(w), Math.round(h)); g.globalAlpha = 1; }
    const tint = this.freezeT > 0 ? ['#8fdcff', .65] : this.burnT > 0 ? ['#ff7a2c', .2] : this.poiT > 0 ? ['#a04fe0', .28] : this.chillT > 0 ? ['#8fdcff', .28] : null; if (tint) { g.globalAlpha = tint[1]; g.drawImage(silhouette(im, tint[0]), dx, dy, Math.round(w), Math.round(h)); g.globalAlpha = 1; }
    if (this.type === 'skeleton' || this.type === 'gatekeeper') { g.save(); g.translate(x + (flip ? -8 : 8) * s, y - 7 * s); g.scale(flip ? -s : s, s); g.rotate(wind ? -1.4 * q : this.state === 'attack' ? 1 : -.5); g.drawImage(OBJ.bone, -2, -3); g.restore(); }
    if (this.type === 'goblin') { const a = wind ? this.aim : Math.atan2(foe.y - this.y, foe.x - this.x); g.save(); g.translate(x + Math.cos(a) * 8 * s, y - 7 * s + Math.sin(a) * 6 * s); g.rotate(a); g.drawImage(OBJ.bow, -3 * s, -8 * s, 8 * s, 16 * s); g.restore(); if (wind) { g.globalAlpha = .25 + q * .5; g.strokeStyle = '#ff6a6a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + Math.cos(this.aim) * 170, y - 7 + Math.sin(this.aim) * 170); g.stroke(); g.globalAlpha = 1; } }
    if (this.stunT > .2 && this.freezeT <= 0) for (let i = 0; i < 3; i++) { const a = this.t * 6 + i * 2.1; g.fillStyle = '#ffe14a'; g.fillRect(x + Math.cos(a) * 9, y - h - 2 + Math.sin(a) * 3, 2, 2); }
    if (this.boss) Bosses.drawExtra(g, this, x, y);
    if (this.affix === 'shielded' && this.guard > 0) pixelRing(g, x, y - h * .4, w * .65, '#8ab4ff', 2, .8);
    if (!this.boss && this.hp < this.maxHp || this.elite) { const rare = this.def0.rare; const bw = this.elite || rare ? 34 : 18, bx = x - (bw >> 1), by = Math.round(y - h - 5 - fly); g.fillStyle = '#120d1c'; g.fillRect(bx - 1, by - 1, bw + 2, 4); g.fillStyle = this.elite ? '#ff8a3c' : '#e04468'; g.fillRect(bx, by, Math.max(0, Math.round(bw * this.hp / this.maxHp)), 2); if (rare) drawText(g, this.name, x, by - 11, '#ffe58a'); if (this.elite) { drawText(g, this.name, x, by - 21, '#ffd35a'); drawText(g, ELITE_AFFIXES[this.affix].name, x, by - 11, ELITE_AFFIXES[this.affix].color); } }
  }
}
const setState = (e, s, t = 0) => { e.state = s; e.st = t; };
/* Shared melee cycle used by several creatures. */
function meleeCycle(e, dt, d, p) {
  const D = e.def0; e.st -= dt;
  if (e.state === 'windup') { if (e.st <= 0) { setState(e, 'attack', .22); e.didHit = false; Snd.play('enemyatk'); } return true; }
  if (e.state === 'attack') { const s = D.lunge * (e.elite ? 1.2 : 1); G.map.move(e, Math.cos(e.aim) * s * dt, Math.sin(e.aim) * s * dt, e.mode); e.moving = true; if (!e.didHit && d < e.r + p.r + 6) { e.didHit = true; e.strike(); } if (e.st <= 0) { setState(e, 'recover', .45); e.cd = D.cd * rand(.8, 1.3); } return true; }
  if (e.state === 'recover') { if (e.st <= 0) setState(e, 'chase'); return true; }
  return false;
}
const windup = (e, p) => { setState(e, 'windup', e.def0.wind); e.aim = Math.atan2(p.y - e.y, p.x - e.x); };
const AI = {
  melee(e, dt, sp, d, p) { if (meleeCycle(e, dt, d, p)) return; if (d < e.def0.range + e.r && e.cd <= 0) return windup(e, p); if (d > e.r + p.r + 4) { const [x, y] = G.map.steer(e, p); e.walk(x, y, sp, dt); } },
  spider(e, dt, sp, d, p) {
    if (meleeCycle(e, dt, d, p)) return; if (d < e.def0.range + 6 && e.cd <= 0 && G.map.los(e.x, e.y, p.x, p.y, 0)) return windup(e, p);
    const [x, y] = G.map.steer(e, p), near = d < 60, k = e.cd > 0 && near ? -.35 : 1; if (Math.floor(e.t * 1.2) % 2 && !near) { e.walk(x, y, sp * 1.15, dt); } else if (e.walk(x * k - y * e.side * .9, y * k + x * e.side * .9, sp * .75, dt)) e.side *= -1;
  },
  bat(e, dt, sp, d, p) { if (meleeCycle(e, dt, d, p)) return; if (d < e.def0.range && e.cd <= 0) return windup(e, p); const a = Math.atan2(p.y - e.y, p.x - e.x) + Math.sin(e.t * 3.1 + e.side) * 1.3 + (e.cd > .5 ? Math.PI * .6 * e.side : 0); e.walk(Math.cos(a), Math.sin(a), sp, dt); },
  archer(e, dt, sp, d, p) {
    e.st -= dt; const see = G.map.los(e.x, e.y - 4, p.x, p.y - 4);
    if (e.state === 'windup') { if (e.st > .18) e.aim = Math.atan2(p.y - 5 - (e.y - 7), p.x - e.x); if (e.st <= 0) { const n = e.elite ? 3 : 1; for (let i = 0; i < n; i++) Combat.shoot({ x: e.x, y: e.y - 7, a: e.aim + (i - (n - 1) / 2) * .2, spd: 190, dmg: e.atk, kind: 'arrow', r: 3 }); Snd.play('shoot'); setState(e, 'chase'); e.cd = e.def0.cd * rand(.8, 1.3); } return; }
    if (d < 62) { const a = Math.atan2(e.y - p.y, e.x - p.x) + e.side * .4; if (e.walk(Math.cos(a), Math.sin(a), sp * 1.1, dt)) e.side *= -1; if (e.cd <= -.6 && see) windup(e, p); return; }
    if (see && d < e.def0.range && e.cd <= 0) return windup(e, p); if (d > e.def0.range * .75 || !see) { const [x, y] = G.map.steer(e, p); e.walk(x, y, sp, dt); } else { const a = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / 2 * e.side; if (e.walk(Math.cos(a), Math.sin(a), sp * .5, dt)) e.side *= -1; }
  },
  golem(e, dt, sp, d, p) {
    e.st -= dt; if (e.state === 'windup') { if (e.st <= 0) { setState(e, 'recover', .9); e.cd = e.def0.cd; Snd.play('slam'); G.shake(5); const n = e.elite ? 10 : e.def0.burst || 0; for (let i = 0; i < n; i++) Combat.shoot({ x: e.x, y: e.y - 4, a: i / n * TAU, spd: 90, dmg: e.atk * .6, el: 'fire' }); } return; }
    if (e.state === 'recover') { if (e.st <= 0) setState(e, 'chase'); return; }
    if (d < e.def0.range + 4 && e.cd <= 0) { windup(e, p); return Combat.circle(e.x, e.y, 38 * (e.elite ? 1.3 : 1), e.def0.wind, e.atk, e.el || 'none'); } if (d > e.r + p.r + 3) { const [x, y] = G.map.steer(e, p); e.walk(x, y, sp, dt); }
  },
  mage(e, dt, sp, d, p) {
    e.st -= dt; if (e.state === 'windup') { if (chance(dt * 30)) FX.part(e.x + rand(-12, 12), e.y - 10 + rand(-12, 12), 0, 0, .3, '#ff6ae0', 2); if (e.st <= 0) { const n = e.elite ? 5 : 3, a = Math.atan2(p.y - e.y, p.x - e.x); for (let i = 0; i < n; i++) Combat.shoot({ x: e.x, y: e.y - 10, a: a + (i - (n - 1) / 2) * .5, spd: 82, dmg: e.atk, home: 1.2, life: 3.4, r: 4 }); Snd.play('cast'); setState(e, 'chase'); e.cd = e.def0.cd * rand(.8, 1.2); } return; }
    if (d < 55 && e.blink <= 0) { const s = G.map.freeSpot(G.map.rooms[e.room] || G.room, 80, p); FX.burst(e.x, e.y - 8, '#8263cf', 14, 90); e.x = s.x; e.y = s.y; FX.burst(e.x, e.y - 8, '#ff6ae0', 14, 90); Snd.play('cast'); e.blink = 3.5; e.cd = Math.max(e.cd, .5); return; }
    const see = G.map.los(e.x, e.y, p.x, p.y); if (see && d < e.def0.range && e.cd <= 0) return windup(e, p); if (d > 110 || !see) { const [x, y] = G.map.steer(e, p); e.walk(x, y, sp, dt); }
  },
  wisp(e, dt, sp, d, p) {
    e.st -= dt; if (e.state === 'windup') { if (e.st <= 0) { const n = e.elite ? 3 : 1; const f = () => { if (e.dead) return; const a = Math.atan2(p.y - 5 - e.y + 8, p.x - e.x); for (let i = 0; i < n; i++) Combat.shoot({ x: e.x, y: e.y - 8, a: a + (i - (n - 1) / 2) * .3, spd: e.el === 'thunder' ? 170 : 115, dmg: e.atk, el: e.el, r: 4 }); Snd.play('shoot'); }; f(); if (e.el === 'thunder') G.after(.15, f); setState(e, 'chase'); e.cd = e.def0.cd * rand(.8, 1.3); } return; }
    if (d < e.def0.range && e.cd <= 0 && G.map.los(e.x, e.y, p.x, p.y)) return windup(e, p); const a = Math.atan2(p.y - e.y, p.x - e.x), k = clamp((d - 72) / 30, -1, 1), b = Math.PI / 2 * e.side; if (e.walk(Math.cos(a) * k + Math.cos(a + b) * .7, Math.sin(a) * k + Math.sin(a + b) * .7, sp, dt)) e.side *= -1;
  },
};
