'use strict';
/* Where a player's orders come from: this keyboard and mouse, or the network (see coop.js). */
const LocalControl = { held: a => Input.held(a), pressed: a => Input.pressed(a), mouse: () => G.mouseWorld(), get auto() { return !/^Mouse/.test(Save.data.binds.attack); } };
class Player {
  /* anc: this player's permanent Ancestral Pool bonuses. */
  constructor(charId, anc) {
    this.anc = anc || Save.data.ancestral;
    Object.assign(this, {
      id: 1, name: 'You', ctl: LocalControl, pending: [], offer: null, room: null, near: null, morph: null, deadT: 0, mendT: 0,
      char: charId, level: 1, xp: 0, gold: 0, essence: 0, crystals: 0, shards: 0, materials: 0, parts: {}, fusions: {}, bounty: null, potions: 1 + (this.anc.satchel || 0), rerolls: this.anc.choice || 0,
      form: 'baby', upgrades: {}, mutations: {}, absorbed: {}, skills: { slam: 1, splash: 1 }, slots: ['slam', 'splash', null], equip: { core: null, gem: null, charm: null, relic: null }, bag: [], usedRevive: false, bonusHp: 0, statues: 0,
      stats: { kills: 0, bosses: 0, dealt: 0, taken: 0, absorbed: 0, essence: 0, gold: 0, elites: 0 },
      x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, r: 6, br: 5, z: 0, face: 0, aim: 0, lx: 0, ly: 0, hp: 1, shieldHp: 0,
      step: 0, comboT: 0, iceT: 0, ironT: 0, mossT: 0, cd: { spit: 0, attack: 0, dash: 0, s0: 0, s1: 0, s2: 0, devour: 0 }, inv: 0, hurtT: 0, sinceHurt: 9, dashT: 0, dashA: 0, air: null, swing: null, combo: 0, squash: 0, squashV: 0, moveT: 0, trailT: 0, blinkT: 3, angryT: 0, happyT: 0,
      burnT: 0, poiT: 0, chillT: 0, webT: 0, dotT: 0, rageT: 0, hasteT: 0, storm: null, dead: false, t: 0,
    });
    this.recalc(); this.hp = this.maxHp; this.shieldHp = this.shield;
  }
  get evo() { return EVOLUTIONS[this.form]; }
  get el() { return this.evo.el; }
  get stage() { return this.evo.stage; }
  /* Stage of an elemental path, or 0 when on another path. */
  path(el) { return this.el === el ? this.stage : 0; }
  recalc() {
    const m = {}; for (const k in STAT_INFO) m[k] = 0;
    const add = (mods, n = 1) => { for (const k in mods) m[k] = (m[k] || 0) + mods[k] * n; };
    add(CHARACTERS[this.char].mods); add(this.evo.mods);
    for (const k in this.upgrades) { const u = UPGRADES.find(u => u.id === k); if (u) add(u.mods, this.upgrades[k]); }
    for (const k in this.mutations) { const u = MUTATIONS[k]; add(u.mods, this.mutations[k] * (u.syn && u.syn === this.el ? 2 : 1)); }
    for (const k in this.fusions) add(FUSIONS[k].mods);
    for (const k in this.equip) if (this.equip[k]) add(Items.mods(this.equip[k]));
    for (const k in ANCESTRAL) if (ANCESTRAL[k].mods) add(ANCESTRAL[k].mods, this.anc[k] || 0);
    const L = this.level - 1, old = this.maxHp || 0; this.m = m;
    this.maxHp = Math.round((100 + 8 * L + m.maxHp + this.bonusHp) * (1 + m.hpPct));
    this.atk = (10 + 1.2 * L + m.atk) * (1 + m.atkPct);
    this.def = 2 + .3 * L + m.def;
    this.speed = clamp(4 * (1 + m.spdPct), 2.5, 7);
    this.atkSpd = clamp(1 + m.asPct, .5, 3);
    this.crit = clamp(.05 + m.crit, 0, .75); this.critDmg = clamp(1.5 + m.critDmg, 1, 4);
    this.cdr = clamp(m.cdr, 0, .5); this.dr = clamp(m.dr, 0, .5); this.dashCd = DASH.cd * (1 - clamp(m.dashCd, 0, .65));
    this.evade = clamp(m.evade, 0, .35); this.lifesteal = clamp(m.lifesteal, 0, .15); this.shield = m.shield; this.reach = (24 + this.stage * 3) * (1 + Math.min(m.range, .8));
    this.res = { none: 0, fire: clamp(m.resFire, -.3, .8), ice: clamp(m.resIce, -.3, .8), poison: clamp(m.resPoison, 0, .8), thunder: clamp(m.resThunder, 0, .8) };
    this.r = [0, 6, 7, 8, 9, 10][this.stage];
    if (old && this.maxHp > old) this.hp += this.maxHp - old; this.hp = Math.min(this.hp, this.maxHp);
  }
  elemMult(el) { return el && el !== 'none' ? 1 + this.m[el] + this.m.elem : 1; }
  heal(n, quiet) { if (this.dead) return; const a = Math.min(n, this.maxHp - this.hp); if (a <= 0) return; this.hp += a; if (!quiet && a >= 1) FX.num(this.x, this.y - 22, '+' + Math.round(a), '#7fe88a'); }
  hurt(raw, el, src) { return G.as(this, () => this.wound(raw, el, src)); }
  wound(raw, el = 'none', src) {
    if (this.dead || this.inv > 0 || this.dashT > 0 || this.air || G.evo || this.morph || G.over || this.god) return false;
    if (chance(this.evade)) { this.inv = .35; FX.num(this.x, this.y - 22, 'MISS', '#c8d8f0'); return false; }
    let d = raw * (100 / (100 + this.def * 5)) * (1 - this.dr) * (this.ironT ? .75 : 1) * (1 - this.res[el]) * rand(.9, 1.1); d = Math.max(1, Math.round(d));
    this.sinceHurt = 0; this.stats.taken += d; if (G.boss) G.boss.touched = true;
    if (this.shieldHp > 0) { const s = Math.min(this.shieldHp, d); this.shieldHp -= s; d -= s; FX.num(this.x, this.y - 24, '-' + Math.round(s), '#8ab4ff'); }
    if (d > 0) { this.hp -= d; FX.num(this.x, this.y - 22, '-' + d, '#ff5a6e', d > this.maxHp * .2 ? 2 : 1); }
    if (src) { const a = Math.atan2(this.y - src.y, this.x - src.x); this.kx = Math.cos(a) * 170; this.ky = Math.sin(a) * 170; if (this.m.thorns && src.hp > 0 && !src.dead) Combat.raw(src, this.atk * this.m.thorns, '#e9e4d0'); }
    if (el === 'fire') this.burnT = 2.5; if (el === 'poison') this.poiT = 4; if (el === 'ice') this.chillT = 2;
    this.inv = .55; this.hurtT = .3; this.squashV = 6; Snd.play('hurt'); G.shake(d > this.maxHp * .2 ? 6 : 3); FX.burst(this.x, this.y - 6, SLIME_PAL[this.pal][3], 8, 70, 160); UI.hurtFlash();
    if (this.hp <= 0) this.die(); return true;
  }
  dot(d) { G.as(this, () => this.sting(d)); }
  sting(d) { if (this.dead || this.god || this.morph) return; this.hp -= d; this.stats.taken += d; FX.num(this.x, this.y - 20, '-' + Math.max(1, Math.round(d)), '#c98af0'); if (this.hp <= 0) this.die(); }
  die() {
    if (this.m.revive && !this.usedRevive) { this.usedRevive = true; this.hp = this.maxHp * .5; this.inv = 2.5; FX.flash('#86ea78', .6); FX.ring(this.x, this.y, 90, '#86ea78', .6, 3); Snd.play('evolve'); UI.toast('Second Body: you reform', 'heart', '#ffb03c'); for (const e of G.enemies) if (dist(e.x, e.y, this.x, this.y) < 90) Combat.knock(e, this.x, this.y, 260); return; }
    this.hp = 0; this.dead = true; this.deadT = this.mendT = 0; this.air = null; this.z = 0; G.playerDied();
  }
  revive(k) { this.dead = false; this.deadT = this.mendT = 0; this.hp = this.maxHp * k; this.burnT = this.poiT = 0; this.inv = 2.5; this.happyT = 1; FX.ring(this.x, this.y, 60, '#86ea78', .5, 3); FX.burst(this.x, this.y - 6, '#86ea78', 24, 110); Snd.play('level'); }
  get pal() { return this.el !== 'none' ? this.el : CHARACTERS[this.char].pal; }
  update(dt) {
    this.t += dt; for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    for (const k of ['inv', 'hurtT', 'burnT', 'poiT', 'chillT', 'webT', 'rageT', 'hasteT', 'comboT', 'iceT', 'ironT', 'mossT', 'angryT', 'happyT']) this[k] = Math.max(0, this[k] - dt);
    this.sinceHurt += dt; this.squashV += (-this.squash * 260 - this.squashV * 14) * dt; this.squash += this.squashV * dt;
    this.blinkT -= dt; if (this.blinkT < -.12) this.blinkT = rand(2, 5);
    if (this.dead) return;
    if (this.morph) { this.morph.t += dt; this.vx = this.vy = 0; this.moving = false; if (this.morph.t >= this.morph.dur) Evo.finish(this.morph.to); return; }
    if (this.m.regen) this.heal(this.m.regen * dt, true);
    if (this.mossT) this.heal(this.maxHp * .015 * dt, true);
    if (this.shield && this.sinceHurt > 5) this.shieldHp = Math.min(this.shield, this.shieldHp + this.shield * dt * .5);
    this.dotT += dt; if (this.dotT > .5) { this.dotT = 0; const b = 1 + G.floor * .7; if (this.burnT) this.dot(b * 1.3 * (1 - this.res.fire)); if (this.poiT && !this.dead) this.dot(b * (1 - this.res.poison)); if (this.dead) return; }
    // movement
    const C = this.ctl; let ix = (C.held('right') ? 1 : 0) - (C.held('left') ? 1 : 0), iy = (C.held('down') ? 1 : 0) - (C.held('up') ? 1 : 0); const il = Math.hypot(ix, iy); if (il) { ix /= il; iy /= il; }
    const m = C.mouse(); this.aim = Math.atan2(m.y - (this.y - 6), m.x - this.x); this.lx = Math.cos(this.aim) * 1.6; this.ly = Math.sin(this.aim);
    this.steer(this, ix, iy, dt);
    if (this.air) {
      const a = this.air; a.t += dt; const q = Math.min(1, a.t / a.dur); this.x = lerp(a.x0, a.x1, q); this.y = lerp(a.y0, a.y1, q); this.z = Math.sin(q * Math.PI) * 30; this.squash = -.25;
      if (q >= 1) { this.air = null; this.z = 0; this.squashV = 9; this.inv = Math.max(this.inv, .15); a.cb(); }
    } else if (this.dashT > 0) {
      this.dashT -= dt; const s = 330 * (this.path('thunder') >= 4 ? 1.35 : 1); G.map.move(this, Math.cos(this.dashA) * s * dt, Math.sin(this.dashA) * s * dt); Abilities.dashStep(this, dt); this.squash = .3;
    } else { G.map.move(this, (this.vx + this.kx) * dt, (this.vy + this.ky) * dt); }
    this.kx *= Math.exp(-9 * dt); this.ky *= Math.exp(-9 * dt);
    const moving = il > 0 && !this.air; if (moving) { const o = this.moveT; this.moveT += dt * (this.speed * .55); if (Math.floor(o) !== Math.floor(this.moveT)) { Snd.play('move'); FX.part(this.x + rand(-4, 4), this.y, 0, 0, .5, SLIME_PAL[this.pal][1], 2); } } else this.moveT = Math.ceil(this.moveT * 1) - .0001;
    this.moving = moving;
    if (moving && this.path('fire') === 5) { this.trailT -= dt; if (this.trailT <= 0) { this.trailT = .22; Combat.zone({ x: this.x, y: this.y, r: 11, t: 2, kind: 'fire', mul: .3, el: 'fire' }); } }
    if (this.path('ice') >= 4) for (const e of G.enemies) if (dist(e.x, e.y, this.x, this.y) < 62) e.slowT = Math.max(e.slowT, .2);
    if (this.storm) { this.storm.t -= dt; this.storm.n -= dt; if (this.storm.n <= 0) { this.storm.n = this.storm.every; this.storm.fn(); } if (this.storm.t <= 0) this.storm = null; }
    if (this.swing) { this.swing.t += dt; if (this.swing.t > .18) this.swing = null; }
    // actions
    if (C.held('attack') && !this.cd.attack && !this.air && this.dashT <= 0) Abilities.attack(this);
    if (C.held('spit') && !this.cd.spit && !this.air && this.dashT <= 0) Abilities.spit(this);
    if (C.pressed('dash')) Abilities.dash(this, ix, iy);
    [0, 1, 2].forEach(i => { if (C.pressed('skill' + (i + 1))) Abilities.use(this, i); });
    if (C.pressed('devour')) Abilities.devour(this);
    if (C.pressed('potion')) this.drink();
  }
  /* Walking speed, shared with the guest's own-movement prediction. b is whatever is being moved. */
  steer(b, ix, iy, dt) {
    const fast = this.speed * 22 * (this.hasteT ? 1.2 : 1) * (this.chillT ? .65 : 1) * (this.webT ? .5 : 1) * (this.swing ? .8 : 1);
    const k = 1 - Math.exp((this.iceT ? -2.4 : -14) * dt); b.vx = lerp(b.vx, ix * fast, k); b.vy = lerp(b.vy, iy * fast, k);
  }
  drink() { if (this.potions < 1) { UI.toast('No potions left', 'potion', '#ff5a6e'); return Snd.play('deny'); } if (this.hp >= this.maxHp) return; this.potions--; this.heal(this.maxHp * .4); this.burnT = this.poiT = 0; this.happyT = 1; Snd.play('potion'); FX.burst(this.x, this.y - 8, '#ff7a8a', 14, 60); }
  draw(g, cam) {
    const x = this.x - cam.x, y = this.y - cam.y, [w] = SLIME_SIZE[this.stage];
    g.fillStyle = 'rgba(6,3,14,.4)'; const sw = w * (.9 - this.z * .008); g.fillRect(Math.round(x - sw / 2 + 2), Math.round(y - 1), Math.round(sw - 4), 3); g.fillRect(Math.round(x - sw / 2), Math.round(y), Math.round(sw), 1);
    const f = this.moveT % 1, hop = this.moving ? Math.abs(Math.sin(f * Math.PI)) * 5 : 0;
    let sq = this.squash + (this.moving ? (f < .15 || f > .9 ? .22 : -.1) : Math.sin(this.t * 3.2) * .07);
    if (this.dead) sq = Math.min(.5, this.deadT * .9);
    const expr = this.dead ? 4 : this.hurtT > 0 ? 2 : this.happyT > 0 ? 5 : this.angryT > 0 ? 3 : this.blinkT < 0 ? 1 : 0;
    if (this.inv > 0 && this.hurtT <= 0 && !this.dead && Math.floor(this.t * 16) % 2) g.globalAlpha = .55;
    const lx = this.swing ? Math.cos(this.swing.a) * 5 * Math.sin(this.swing.t / .18 * Math.PI) : 0, ly = this.swing ? Math.sin(this.swing.a) * 5 * Math.sin(this.swing.t / .18 * Math.PI) : 0;
    drawSlime(g, x + lx, y + ly + 1 - hop - this.z, { pal: this.pal, el: this.el, stage: this.stage, squash: sq, lx: this.lx, ly: this.ly, expr, t: this.t, flash: this.hurtT > .2 ? '#ffffff' : null }); g.globalAlpha = 1;
    if (this.shieldHp > 0) pixelRing(g, x, y - 7, w * .75 + 3 + Math.sin(this.t * 3), '#8ab4ff', 1, .3 + .5 * this.shieldHp / this.shield);
    if (this.swing) this.drawSwing(g, x, y - 6);
  }
  drawSwing(g, x, y) {
    const s = this.swing, k = s.t / .18, C = SLIME_PAL[this.pal], R = this.reach + (s.heavy ? 9 : 2);
    for (let i = 0; i < 26; i++) { const q = i / 25; if (q > k * 1.6 || q < k * 1.6 - .9) continue; const a = s.a + (q - .5) * 2.1 * s.dir, wid = Math.sin(q * Math.PI) * (s.heavy ? 12 : 7) * (1 - k * .4); for (let j = 0; j < wid; j += 2) { g.fillStyle = j < 2 ? '#fff' : j < 4 ? C[3] : C[2]; g.fillRect(Math.round(x + Math.cos(a) * (R - j) - 1), Math.round(y + Math.sin(a) * (R - j) - 1), 2, 2); } }
  }
}
/* Fields copied when a run is saved at the start of each floor. */
const RUN_FIELDS = ['char', 'level', 'xp', 'gold', 'essence', 'crystals', 'shards', 'materials', 'parts', 'fusions', 'potions', 'rerolls', 'form', 'upgrades', 'mutations', 'absorbed', 'skills', 'slots', 'equip', 'bag', 'usedRevive', 'bonusHp', 'stats', 'hp'];
