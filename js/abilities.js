'use strict';
/* The player's basic attack, bounce, absorption and learned skills. */
const Abilities = {
  dmg(id) { return ABILITIES[id].dmg * (1 + .25 * (G.p.skills[id] - 1)); },
  cooldown(id, p = G.p) { return ABILITIES[id].cd * (1 - p.cdr) * (1 - .06 * ((p.skills[id] || 1) - 1)); },
  attack(p) {
    p.step = p.comboT ? (p.step + 1) % 3 : 0; const S = COMBO[p.step]; p.cd.attack = .5 / p.atkSpd * S.delay; p.comboT = p.cd.attack + .7; let a = p.aim;
    if (!/^Mouse/.test(Save.data.binds.attack)) { const n = G.nearest(p.x, p.y, 110); a = n ? Math.atan2(n.y - p.y, n.x - p.x) : Math.hypot(p.vx, p.vy) > 10 ? Math.atan2(p.vy, p.vx) : a; }
    p.combo++; p.swing = { t: 0, a, dir: p.combo % 2 ? 1 : -1, heavy: S.heavy }; if (S.hop && Math.cos(a) * p.vx + Math.sin(a) * p.vy >= 0) { p.kx += Math.cos(a) * S.hop; p.ky += Math.sin(a) * S.hop; } p.angryT = .3; p.squashV = -3; Snd.play('attack' + (p.el === 'none' ? '' : p.el));
    this.strike(p, a, S.mul, S.heavy); if (p.m.twin) G.after(.1, () => { if (!p.dead) { p.swing = { t: 0, a, dir: p.combo % 2 ? -1 : 1 }; this.strike(p, a, .5); } });
    const n = p.m.shards; for (let i = 0; i < n; i++) Combat.shoot({ x: p.x, y: p.y - 6, a: a + (i - (n - 1) / 2) * .22, spd: 210, life: .8, mul: .4, mine: true, el: p.el, color: SLIME_PAL[p.pal][3] });
    if (p.path('fire') >= 4) Combat.shoot({ x: p.x, y: p.y - 6, a, spd: 200, life: .7, mul: .45, mine: true, el: 'fire', pierce: 1 });
    if (p.path('ice') >= 4) Combat.shoot({ x: p.x, y: p.y - 6, a, spd: 250, life: .7, mul: .4, mine: true, el: 'ice', kind: 'shard', pierce: 1 });
    if (p.path('thunder') === 5 && p.combo % 4 === 0) { const e = G.nearest(p.x, p.y, 170); if (e) this.lightning(e, 1.5); }
  },
  /* Ranged secondary attack, one version per element. */
  spit(p) {
    p.cd.spit = SPIT.cd * (1 - p.cdr) / Math.sqrt(p.atkSpd); p.squashV = 4; p.angryT = .25; const a = p.aim, m = G.mouseWorld(), o = { x: p.x, y: p.y - 6, mine: true, skill: true, color: SLIME_PAL[p.pal][3] }; Snd.play(p.el === 'none' || p.el === 'poison' ? 'shoot' : 'attack' + p.el);
    if (p.el === 'fire') Combat.shoot({ ...o, a, spd: 220, life: .9, r: 7, mul: 1.35, el: 'fire', pierce: 2 });
    else if (p.el === 'ice') for (const k of [-.14, 0, .14]) Combat.shoot({ ...o, a: a + k, spd: 270, life: .8, r: 4, mul: .55, el: 'ice', kind: 'shard', pierce: 1 });
    else if (p.el === 'thunder') for (const k of [0, .1]) G.after(k, () => Combat.shoot({ ...o, x: p.x, y: p.y - 6, a, spd: 380, life: .6, r: 4, mul: .7, el: 'thunder', pierce: 3 }));
    else if (p.el === 'poison') { const r = Math.min(125, dist(p.x, p.y, m.x, m.y)); Combat.lob(p.x, p.y, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, .32, '#c4f04a', (x, y) => { FX.burst(x, y, '#c4f04a', 12, 90); Combat.area(x, y, 22, { mul: .8, el: 'poison', skill: true, kb: 40 }); Combat.zone({ x, y, r: 20, t: 2.5, kind: 'poison', el: 'poison', mul: .15, skill: true }); }); }
    else Combat.shoot({ ...o, a, spd: 230, life: .8, r: 6, mul: 1.2 });
  },
  /* Third strike of the combo, once the slime has an element. */
  finisher(p, e) {
    const s = p.stage - 2, x = e.x, y = e.y;
    if (p.el === 'fire') { Snd.play('explode'); FX.ring(x, y, 30, '#ffb03c', .25, 3); FX.burst(x, y - 4, '#ff8a3c', 14, 130); Combat.area(x, y, 28, { mul: .3 + .1 * s, el: 'fire', noProc: true, apply: 'fire', skill: true }); }
    if (p.el === 'ice') { FX.ring(x, y, 30, '#dffaff', .25, 2); for (const o of G.enemies) if (!o.dead && dist(o.x, o.y, x, y) < 32) Combat.apply(o, 'ice'); }
    if (p.el === 'poison') { FX.burst(x, y - 4, '#c4f04a', 14, 90); for (const o of G.enemies) if (!o.dead && dist(o.x, o.y, x, y) < 32) Combat.apply(o, 'poison', 2); }
    if (p.el === 'thunder') Combat.chain(e, 1 + s, .35);
  },
  strike(p, a, mul, heavy) {
    let hits = 0, first = null;
    for (const e of [...G.enemies]) { if (e.dead) continue; const d = dist(p.x, p.y, e.x, e.y); if (d > p.reach * (heavy ? 1.2 : 1) + e.r) continue; if (d > e.r + 8 && Math.abs(angDiff(a, Math.atan2(e.y - p.y, e.x - p.x))) > (heavy ? 1.45 : 1.1)) continue; Combat.hit(e, { mul, el: p.el, kb: heavy ? 260 : 130 }); hits++; first = first || e; }
    const rx = p.x + Math.cos(a) * p.reach * .7, ry = p.y - 3 + Math.sin(a) * p.reach * .7; G.hitProps(rx, ry, 13); G.map.breakCrack(rx, ry, 10);
    if (first && p.path('thunder') >= 3) Combat.chain(first, p.stage - 2, .45);
    if (first && p.path('poison') >= 4 && chance(.4)) Combat.zone({ x: first.x, y: first.y, r: 18, t: 3, kind: 'poison', el: 'poison', mul: .15 });
    if (heavy) { FX.burst(rx, ry, SLIME_PAL[p.pal][3], 8, 110); if (first) { this.finisher(p, first); G.hitstop(.03); Snd.play('slam'); } }
    if (hits) G.shake(heavy ? 3 : 1);
  },
  lightning(e, mul, skill) { FX.bolt(e.x + rand(-14, 14), e.y - 150, e.x, e.y); FX.ring(e.x, e.y, 20, '#ffe96a', .2); Snd.play('zap'); Combat.area(e.x, e.y, 18, { mul, el: 'thunder', skill, stun: .3 }); },
  dash(p, ix, iy) {
    if (p.cd.dash || p.dashT > 0 || p.air) return; p.cd.dash = p.dashCd; p.dashT = .19; p.dashA = ix || iy ? Math.atan2(iy, ix) : p.aim; p.inv = Math.max(p.inv, .26); p.dashHit = new Set(); p.trailT = 0; Snd.play('dash'); FX.burst(p.x, p.y, SLIME_PAL[p.pal][3], 8, 60);
  },
  dashStep(p, dt) {
    FX.part(p.x + rand(-5, 5), p.y - rand(0, 9), 0, 0, .35, SLIME_PAL[p.pal][3], 3);
    p.trailT -= dt; if (p.path('fire') >= 3 && p.trailT <= 0) { p.trailT = .04; Combat.zone({ x: p.x, y: p.y, r: 12, t: 2.5, kind: 'fire', mul: .35, el: 'fire' }); }
    const mul = p.m.dashDmg + (p.path('thunder') >= 4 ? 1.2 : 0); if (!mul) return;
    for (const e of [...G.enemies]) if (!e.dead && !p.dashHit.has(e) && dist(p.x, p.y, e.x, e.y) < p.r + e.r + 6) { p.dashHit.add(e); Combat.hit(e, { mul, el: p.path('thunder') >= 4 ? 'thunder' : p.el, kb: 120, skill: true }); if (p.path('thunder') >= 4) { FX.bolt(p.x, p.y - 8, e.x, e.y - 8); if (!e.boss) e.stunT = .4; } }
  },
  /* Furthest walkable point toward a target, stopping at walls. */
  landing(p, x, y, max) {
    const a = Math.atan2(y - p.y, x - p.x), d = Math.min(max, dist(p.x, p.y, x, y)); let bx = p.x, by = p.y;
    for (let q = 4; q <= d; q += 4) { const X = p.x + Math.cos(a) * q, Y = p.y + Math.sin(a) * q; if (G.map.boxHits(X, Y, p.br, 1)) break; if (!G.map.boxHits(X, Y, p.br, 0)) { bx = X; by = Y; } }
    return [bx, by];
  },
  use(p, i) {
    const id = p.slots[i]; if (!id || p.air || p.dashT > 0) return; if (p.cd['s' + i] > 0) return Snd.play('deny');
    p.cd['s' + i] = this.cooldown(id); p.angryT = .4; p.squashV = 5; this.cast[id].call(this, p, this.dmg(id), G.mouseWorld());
  },
  devour(p) {
    if (p.air) return; if (p.cd.devour > 0) return Snd.play('deny'); p.cd.devour = DEVOUR.cd * (1 - p.cdr); const R = 66, th = .25 + p.m.devour; let ate = 0;
    Snd.play('devour'); FX.ring(p.x, p.y, R, '#ff7a9a', .3, 2); for (let i = 0; i < 22; i++) { const a = rand(TAU), r = rand(30, R); FX.part(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, -Math.cos(a) * r * 3, -Math.sin(a) * r * 3, .3, '#ff9ab0', 2, 0, 0); }
    for (const k of G.pickups) if (dist(k.x, k.y, p.x, p.y) < 220) k.pull = true;
    for (const e of [...G.enemies]) { if (e.dead || e.spawnT > 0 || dist(p.x, p.y, e.x, e.y) > R + e.r) continue; if (!e.boss && !e.immune && e.hp / e.maxHp <= th) { ate++; e.eaten = true; FX.text(e.x, e.y - e.h, 'GULP', '#ff7a9a'); p.heal(6 + p.maxHp * .05); if (p.upgrades.king) { p.bonusHp++; p.recalc(); } Combat.kill(e); } else { Combat.hit(e, { mul: DEVOUR.dmg, el: 'none', skill: true }); if (!e.boss) { const a = Math.atan2(p.y - e.y, p.x - e.x); e.kx = Math.cos(a) * 160; e.ky = Math.sin(a) * 160; } } }
    if (ate) { p.happyT = 1; p.cd.devour *= .5; p.squashV = 8; }
  },
  cast: {
    slam(p, d, m) { const [x, y] = this.landing(p, m.x, m.y, 100); Snd.play('dash'); p.air = { t: 0, dur: .42, x0: p.x, y0: p.y, x1: x, y1: y, cb: () => { Snd.play('slam'); G.shake(6); FX.ring(p.x, p.y, 42 + p.r, SLIME_PAL[p.pal][3], .3, 3); FX.burst(p.x, p.y, SLIME_PAL[p.pal][2], 18, 130); Combat.area(p.x, p.y, 40 + p.r, { mul: d, el: p.el, kb: 220, skill: true }); } }; },
    splash(p, d) { Snd.play('splash'); G.shake(3); FX.ring(p.x, p.y, 50, SLIME_PAL[p.pal][3], .3, 3); FX.burst(p.x, p.y - 5, SLIME_PAL[p.pal][2], 24, 160, 120); Combat.area(p.x, p.y, 48, { mul: d, el: p.el, kb: 200, skill: true }); for (let i = 0; i < 8; i++) Combat.shoot({ x: p.x, y: p.y - 5, a: i / 8 * TAU + .2, spd: 170, life: .6, mul: d * .3, mine: true, el: p.el, color: SLIME_PAL[p.pal][3], skill: true }); },
    trap(p, d, m) { const a = Math.atan2(m.y - p.y, m.x - p.x), r = Math.min(130, dist(p.x, p.y, m.x, m.y)); Snd.play('shoot'); Combat.lob(p.x, p.y, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, .4, '#86ea78', (x, y) => { Snd.play('splash'); FX.burst(x, y, '#86ea78', 12, 80); Combat.zone({ x, y, r: 42, t: 6, kind: 'sticky', mul: d, el: p.el, slow: true, skill: true }); }); },
    flameburst(p, d) { Snd.play('explode'); G.shake(5); FX.ring(p.x, p.y, 60, '#ff8a3c', .35, 4); FX.burst(p.x, p.y, '#ffb03c', 34, 190); FX.burst(p.x, p.y, '#f0502c', 20, 140); Combat.area(p.x, p.y, 58, { mul: d, el: 'fire', kb: 240, skill: true }); },
    inferno(p, d) { Snd.play('explode'); for (let i = 0; i < 14; i++) Combat.shoot({ x: p.x, y: p.y - 5, a: i / 14 * TAU, spd: 165, life: 1.3, r: 6, mul: d, mine: true, el: 'fire', pierce: 9, skill: true }); G.shake(4); },
    meteor(p, d) { for (let i = 0; i < 10; i++) G.after(i * .22, () => { const e = chance(.75) && G.enemies.length ? pick(G.enemies) : null, x = e ? e.x + rand(-12, 12) : p.x + rand(-100, 100), y = e ? e.y + rand(-12, 12) : p.y + rand(-80, 80); Combat.lob(x - 50, y - 90, x, y, .45, '#ff8a3c', (X, Y) => { Snd.play('explode'); G.shake(5); FX.ring(X, Y, 40, '#ffb03c', .3, 4); FX.burst(X, Y, '#ff8a3c', 20, 160); Combat.area(X, Y, 36, { mul: d, el: 'fire', kb: 160, skill: true }); Combat.zone({ x: X, y: Y, r: 22, t: 2.5, kind: 'fire', mul: .3, el: 'fire' }); }, 7); }); },
    iceshards(p, d) { Snd.play('attackice'); for (let i = -3; i <= 3; i++) Combat.shoot({ x: p.x, y: p.y - 6, a: p.aim + i * .13, spd: 260, life: .9, r: 5, mul: d, mine: true, el: 'ice', kind: 'shard', pierce: 3, skill: true }); },
    frostnova(p, d) { Snd.play('freeze'); FX.ring(p.x, p.y, 84, '#dffaff', .4, 4); FX.burst(p.x, p.y, '#a8e6ff', 40, 220); FX.flash('#a8e6ff', .2); Combat.area(p.x, p.y, 82, { mul: d, el: 'ice', skill: true, freeze: 2.4 }); },
    blizzard(p, d) { Snd.play('freeze'); FX.flash('#dffaff', .3); Combat.zone({ x: p.x, y: p.y, follow: p, r: 88, t: 6, kind: 'blizzard', mul: d, el: 'ice', slow: true, every: .5, skill: true }); },
    toxicglob(p, d, m) { const a = Math.atan2(m.y - p.y, m.x - p.x), r = Math.min(150, dist(p.x, p.y, m.x, m.y)); Snd.play('shoot'); Combat.lob(p.x, p.y, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, .4, '#c4f04a', (x, y) => { Snd.play('splash'); FX.burst(x, y, '#c4f04a', 20, 120); Combat.area(x, y, 34, { mul: d, el: 'poison', kb: 60, skill: true }); Combat.zone({ x, y, r: 38, t: 5, kind: 'poison', mul: d * .22, el: 'poison', skill: true }); }); },
    poisoncloud(p, d) { Snd.play('cast'); Combat.zone({ x: p.x, y: p.y, r: 66, t: 6, kind: 'cloud', mul: d, el: 'poison', slow: true, vx: Math.cos(p.aim) * 22, vy: Math.sin(p.aim) * 22, skill: true }); FX.burst(p.x, p.y, '#c98af0', 30, 110); },
    plague(p, d) { Snd.play('devour'); FX.flash('#9a4fd0', .3); for (const e of [...G.enemies]) if (!e.dead && dist(p.x, p.y, e.x, e.y) < 260) { FX.bolt(p.x, p.y - 6, e.x, e.y - 6, '#c98af0'); Combat.apply(e, 'poison', 8); Combat.hit(e, { mul: d, el: 'poison', skill: true }); } },
    chainbolt(p, d, m) { const e = G.nearest(m.x, m.y, 70) || G.nearest(p.x, p.y, 170); if (!e) { FX.bolt(p.x, p.y - 8, p.x + Math.cos(p.aim) * 90, p.y + Math.sin(p.aim) * 90); return Snd.play('zap'); } FX.bolt(p.x, p.y - 8, e.x, e.y - 8); Snd.play('zap'); Combat.hit(e, { mul: d, el: 'thunder', skill: true, kb: 80 }); Combat.chain(e, 5, d * .75, true); },
    electroburst(p, d) { Snd.play('zap'); G.shake(4); FX.ring(p.x, p.y, 70, '#ffe96a', .3, 3); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; FX.bolt(p.x, p.y - 6, p.x + Math.cos(a) * 66, p.y + Math.sin(a) * 60); } Combat.area(p.x, p.y, 68, { mul: d, el: 'thunder', skill: true, kb: 100, stun: 1.5 }); },
    tempest(p, d) { FX.flash('#ffe96a', .3); p.storm = { t: 5, n: 0, every: .28, fn: () => { const c = G.enemies.filter(e => !e.dead && dist(e.x, e.y, p.x, p.y) < 210); if (c.length) this.lightning(pick(c), d, true); else FX.bolt(p.x + rand(-90, 90), p.y - 150, p.x + rand(-90, 90), p.y + rand(-60, 60)); } }; },
  },
};
