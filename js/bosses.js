'use strict';
/* Each boss is a set of attack generators. yield <seconds> waits; yield 0 waits one frame. */
const Bosses = {
  update(b, dt) {
    b.dt = dt * (b.chillT > 0 || b.slowT > 0 ? .8 : 1); const p = G.p; if (p.dead) return;
    const S = this.sets[b.type], ph = S.phases.filter(v => b.hp / b.maxHp <= v).length;
    if (ph > (b.phase || 0)) { b.phase = ph; b.script = this.phaseShift(b, S); b.pause = 0; }
    if (!b.touchT) b.touchT = 0; b.touchT -= dt; if (!b.z && !b.noTouch && b.touchT <= 0) for (const q of G.players) if (!q.dead && dist(b.x, b.y, q.x, q.y) < b.r + q.r - 2) { b.touchT = .8; q.hurt(b.atk * .7, b.el || 'none', b); }
    b.pause = (b.pause || 0) - b.dt; if (b.pause > 0) { if (S.idle && b.drift !== false) S.idle(b, b.dt, p); return; }
    if (!b.script) { let opts = S.attacks.filter(a => (a.phase || 0) <= (b.phase || 0) && a !== b.lastA); if (!opts.length) opts = S.attacks; b.lastA = weighted(opts, a => a.w || 1); b.script = b.lastA.run(b, p); b.drift = false; }
    const r = b.script.next(); if (r.done) { b.script = null; b.drift = true; b.pause = (S.rest || 1) * (1 - .22 * (b.phase || 0)); } else b.pause = r.value || 0;
  },
  *phaseShift(b, S) { b.immune = true; b.z = 0; b.noTouch = false; Combat.shots.items.forEach(s => { if (!s.mine) s.on = false; }); Combat.hazards = []; Snd.play('bossintro'); G.shake(8); FX.flash('#ff3a58', .3); FX.ring(b.x, b.y, 120, '#ff5a7a', .6, 4); UI.toast(S.shout[(b.phase - 1) % S.shout.length], 'skull', '#ff5a6e'); for (const q of G.players) if (dist(b.x, b.y, q.x, q.y) < 70) { const a = Math.atan2(q.y - b.y, q.x - b.x); q.kx = Math.cos(a) * 320; q.ky = Math.sin(a) * 320; } yield 1.1; b.immune = false; if (S.onPhase) S.onPhase(b); },
  ang: (b, p) => Math.atan2(p.y - 5 - (b.y - 10), p.x - b.x),
  ring(b, n, spd, o = {}, off = 0) { for (let i = 0; i < n; i++) Combat.shoot({ x: b.x, y: b.y - 8, a: off + i / n * TAU, spd, dmg: b.atk * .8, life: 4, ...o }); Snd.play('shoot'); },
  fan(b, a, n, spread, spd, o = {}) { for (let i = 0; i < n; i++) Combat.shoot({ x: b.x, y: b.y - 8, a: a + (n > 1 ? (i / (n - 1) - .5) * spread : 0), spd, dmg: b.atk * .8, life: 4, ...o }); Snd.play('shoot'); },
  summon(b, type, n, cap = 6) { for (let i = 0; i < n; i++) if (G.enemies.filter(e => !e.boss && !e.dead).length < cap) G.spawnNear(b, type, .55); Snd.play('cast'); },
  /* Telegraphed leap to a point. */
  *leap(b, x, y, r, dmgMul = 1.1, dur = .75) { const rm = G.map.rooms[b.room], x0 = b.x, y0 = b.y; x = clamp(x, rm.x * 16 + 22, (rm.x + rm.w) * 16 - 22); y = clamp(y, rm.y * 16 + 26, (rm.y + rm.h) * 16 - 10); Combat.circle(x, y, r, dur, b.atk * dmgMul); for (let t = 0; t < dur; t += b.dt) { const k = t / dur; b.x = lerp(x0, x, k); b.y = lerp(y0, y, k); b.z = Math.sin(k * Math.PI) * 70; yield 0; } b.x = x; b.y = y; b.z = 0; Snd.play('slam'); G.shake(8); },
  *charge(b, a, spd, dur, dmgMul = 1.1) { let hit = false; for (let t = 0; t < dur; t += b.dt) { b.moving = true; if (G.map.move(b, Math.cos(a) * spd * b.dt, Math.sin(a) * spd * b.dt, 1)) return true; if (!hit && dist(b.x, b.y, G.p.x, G.p.y) < b.r + G.p.r + 2) hit = G.p.hurt(b.atk * dmgMul, b.el || 'none', b); FX.part(b.x + rand(-10, 10), b.y, 0, 0, .4, '#c8c0b0', 3); yield 0; } return false; },
  walk(b, dt, p, s) { const d = dist(b.x, b.y, p.x, p.y); if (d < b.r + p.r + 4) return; const [x, y] = G.map.steer(b, p); G.map.move(b, x * s * dt, y * s * dt); b.moving = true; },
};
const B = Bosses;
Bosses.sets = {
  gatekeeper: { phases: [.5], rest: 1.1, shout: ['The gatekeeper remembers its duty'], idle: (b, dt, p) => B.walk(b, dt, p, 46), attacks: [
    { w: 3, *run(b, p) { b.state = 'windup'; b.st = .55; const a = B.ang(b, p); b.aim = a; Combat.circle(b.x + Math.cos(a) * 34, b.y + Math.sin(a) * 34, 34, .55, b.atk); yield .55; b.state = 'attack'; Snd.play('enemyatk'); yield* B.charge(b, a, 170, .2, .8); b.state = 'chase'; yield .35; } },
    { w: 2, *run(b, p) { for (let i = 0; i < (b.phase ? 3 : 2); i++) { B.fan(b, B.ang(b, p), b.phase ? 5 : 3, .9, 130, { kind: 'bone', r: 5 }); yield .45; } } },
    { w: 1.4, *run(b) { B.summon(b, 'skeleton', 2, 3); yield 1; } },
    { phase: 1, w: 2, *run(b, p) { for (let i = 0; i < 2; i++) { yield* B.leap(b, p.x, p.y, 38, 1, .7); B.ring(b, 10, 90, { kind: 'bone', r: 5 }); yield .4; } } } ] },
  overlord: { phases: [.6, .3], rest: 1.1, shout: ['The caverns bloom', 'Spores fill the air'], idle: (b, dt, p) => B.walk(b, dt, p, 24), attacks: [
    { w: 3, *run(b, p) { for (let i = 0; i <= (b.phase || 0); i++) { yield* B.leap(b, p.x, p.y, 46); B.ring(b, 8 + (b.phase || 0) * 2, 80, { color: '#ff9ab0' }, rand(1)); yield .45; } } },
    { w: 2, *run(b) { for (let i = 0; i < 3; i++) { B.ring(b, 12, 72 + i * 14, { color: '#ffc0a0' }, i * .13); yield .42; } } },
    { w: 1.6, *run(b) { B.summon(b, 'mushroom', 2 + (b.phase || 0), 5); yield 1.1; } },
    { phase: 1, w: 2, *run(b, p) { for (let i = 0; i < 5; i++) { const x = p.x + rand(-60, 60), y = p.y + rand(-45, 45); Combat.lob(b.x, b.y - 20, x, y, .7, '#c98af0', (X, Y) => { Snd.play('splash'); Combat.zone({ x: X, y: Y, r: 24, t: 5, kind: 'poison', el: 'poison', dmg: b.atk * .25, mine: false }); FX.burst(X, Y, '#c98af0', 10, 70); }); yield .16; } yield .5; } } ] },
  queen: { phases: [.6, .3], rest: .95, shout: ['The nest is awake', 'She will not share her larder'], idle(b, dt, p) { const a = Math.atan2(p.y - b.y, p.x - b.x), d = dist(b.x, b.y, p.x, p.y), k = clamp((d - 90) / 40, -1, 1); G.map.move(b, (Math.cos(a) * k - Math.sin(a) * .8) * 58 * dt, (Math.sin(a) * k + Math.cos(a) * .8) * 58 * dt); b.moving = true; }, attacks: [
    { w: 2, *run(b, p) { for (let i = 0; i < 3 + (b.phase || 0); i++) { const x = p.x + p.vx * .5 + rand(-20, 20), y = p.y + p.vy * .5 + rand(-20, 20); Combat.lob(b.x, b.y - 10, x, y, .55, '#e8e4f8', (X, Y) => { Combat.zone({ x: X, y: Y, r: 30, t: 7, kind: 'web', mine: false, every: .1 }); }); Snd.play('shoot'); yield .25; } } },
    { w: 3, *run(b, p) { for (let i = 0; i < 1 + (b.phase || 0); i++) { const a = Math.atan2(p.y - b.y, p.x - b.x); FX.text(b.x, b.y - b.h, '!', '#ff5a6e', 2); b.flash = .4; yield .5; yield* B.charge(b, a, 270, .55); yield .25; } } },
    { w: 2.4, *run(b, p) { for (let i = 0; i < 3; i++) { B.fan(b, B.ang(b, p), 5 + (b.phase || 0) * 2, 1.2, 120 + i * 12, { el: 'poison' }); yield .38; } } },
    { w: 1.4, *run(b) { B.summon(b, 'spider', 2 + (b.phase || 0), 5); yield 1; } },
    { phase: 1, w: 2, *run(b, p) { yield* B.leap(b, p.x, p.y, 50); B.ring(b, 16, 95, { el: 'poison' }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; Combat.zone({ x: b.x + Math.cos(a) * 55, y: b.y + Math.sin(a) * 45, r: 18, t: 4, kind: 'poison', el: 'poison', dmg: b.atk * .22, mine: false }); } yield .6; } } ] },
  ancient: { phases: [.65, .3], rest: 1.15, shout: ['Its wards flare', 'The ruins are coming down'], idle: (b, dt, p) => B.walk(b, dt, p, 22 + (b.phase || 0) * 7), attacks: [
    { w: 3, *run(b) { for (let i = 0; i <= (b.phase || 0); i++) { b.flash = .3; for (let t = 0; t < .5; t += b.dt) { b.z = Math.sin(t / .5 * Math.PI) * 16; yield 0; } b.z = 0; Snd.play('slam'); G.shake(9); Combat.shockwave(b.x, b.y, 210, 120, b.atk); yield .55; } } },
    { w: 2.4, *run(b, p) { for (let i = 0; i < 6 + (b.phase || 0) * 3; i++) { const x = p.x + rand(-55, 55), y = p.y + rand(-45, 45); Combat.circle(x, y, 22, .85, b.atk); Combat.lob(x, y - 160, x, y, .85, '#9998a4', () => Snd.play('slam'), 8); yield .16; } yield .7; } },
    { w: 2, *run(b, p) { const a = Math.atan2(p.y - b.y, p.x - b.x); FX.text(b.x, b.y - b.h, '!', '#ff5a6e', 2); b.flash = .5; yield .65; const wall = yield* B.charge(b, a, 230, 1.1, 1.3); if (wall) { G.shake(10); Snd.play('slam'); B.ring(b, 14, 85, { color: '#c0bfc6' }); yield 1.2; } } },
    { phase: 1, w: 2, *run(b, p) { const a = B.ang(b, p); Combat.laser(b, a - .7, .75, 2, b.atk); if (b.phase > 1) Combat.laser(b, a - .7 + Math.PI, .75, 2, b.atk); yield 3; } } ] },
  guardian: { phases: [.7, .35], rest: .85, shout: ['The oath breaks', 'All four elements at once'], idle(b, dt, p) { const a = Math.atan2(p.y - b.y, p.x - b.x), d = dist(b.x, b.y, p.x, p.y), k = clamp((d - 85) / 40, -1, 1); G.map.move(b, (Math.cos(a) * k + Math.sin(a) * .5) * 48 * dt, (Math.sin(a) * k - Math.cos(a) * .5) * 48 * dt, 1); }, attacks: [
    { w: 2, *run(b, p) { b.aura = 'fire'; for (let i = 0; i < 4 + (b.phase || 0); i++) { B.ring(b, 12, 95, { el: 'fire' }, i * .2); if (b.phase > 1) Combat.strike(p.x, p.y, .8, b.atk); yield .4; } } },
    { w: 2, *run(b, p) { b.aura = 'ice'; for (let i = 0; i < 5; i++) { B.fan(b, B.ang(b, p) + (i % 2 ? .12 : -.12), 6 + (b.phase || 0), 1, 165, { el: 'ice', kind: 'shard', r: 3 }); yield .33; } } },
    { w: 2, *run(b, p) { b.aura = 'thunder'; for (let i = 0; i < 9 + (b.phase || 0) * 4; i++) { const lead = i % 3 ? 0 : .6; Combat.strike(p.x + p.vx * lead + (i % 3 === 2 ? rand(-50, 50) : 0), p.y + p.vy * lead + (i % 3 === 2 ? rand(-40, 40) : 0), .7, b.atk); yield .2; } yield .4; } },
    { w: 1.6, *run(b, p) { b.aura = 'poison'; for (let i = 0; i < 6; i++) { Combat.lob(b.x, b.y - 20, p.x + rand(-70, 70), p.y + rand(-50, 50), .6, '#c98af0', (X, Y) => { Combat.zone({ x: X, y: Y, r: 26, t: 6, kind: 'poison', el: 'poison', dmg: b.atk * .22, mine: false }); }); yield .12; } if (b.phase) B.ring(b, 14, 70, { el: 'poison', home: .5 }); yield .6; } },
    { w: 2, *run(b, p) { for (let i = 0; i < 1 + (b.phase || 0); i++) { FX.burst(b.x, b.y - 15, '#ff4ad0', 24, 120); b.noTouch = true; b.hidden = true; yield .35; const a = rand(TAU), rm = G.map.rooms[b.room]; b.x = clamp(p.x + Math.cos(a) * 60, rm.x * 16 + 20, (rm.x + rm.w) * 16 - 20); b.y = clamp(p.y + Math.sin(a) * 50, rm.y * 16 + 24, (rm.y + rm.h) * 16 - 10); b.hidden = false; FX.burst(b.x, b.y - 15, '#ff4ad0', 24, 120); Snd.play('cast'); Combat.circle(b.x, b.y, 48, .6, b.atk * 1.1); yield .6; b.noTouch = false; Snd.play('slam'); yield .2; } } } ] },
  core: { phases: [.66, .33], rest: .8, shout: ['The core cracks open', 'It tears itself loose'], idle(b, dt, p) { if (b.phase > 1) { const a = Math.atan2(p.y - b.y, p.x - b.x); G.map.move(b, Math.cos(a) * 34 * dt, Math.sin(a) * 34 * dt, 1); } }, attacks: [
    { w: 3, *run(b) { const s = pick([-1, 1]); let o = rand(TAU); const arms = 3 + (b.phase || 0); for (let i = 0; i < 30; i++) { for (let k = 0; k < arms; k++) Combat.shoot({ x: b.x, y: b.y, a: o + k / arms * TAU, spd: 88, dmg: b.atk * .7, life: 5 }); if (i % 3 === 0) Snd.play('shoot'); o += .21 * s; yield .09; } } },
    { w: 2, *run(b, p) { const a = B.ang(b, p), n = 2 + (b.phase || 0); for (let i = 0; i < n; i++) Combat.laser(b, a + .8 + i / n * TAU, .5, 3, b.atk, 1.1); yield 4.2; } },
    { w: 2, *run(b, p) { for (let i = 0; i < 12 + (b.phase || 0) * 4; i++) { if (i % 2) Combat.strike(p.x + rand(-15, 15), p.y + rand(-15, 15), .75, b.atk); else Combat.circle(p.x + rand(-90, 90), p.y + rand(-60, 60), 26, .95, b.atk, 'fire'); yield .16; } yield .5; } },
    { w: 1.5, *run(b) { b.immune = true; B.summon(b, pick(['ember', 'frost', 'spark']), 3, 7); if (b.phase) B.summon(b, 'mage', 1, 7); yield 1; b.immune = false; Combat.shockwave(b.x, b.y, 230, 110, b.atk); yield .7; } },
    { phase: 1, w: 2, *run(b) { for (let i = 0; i < 4; i++) { Combat.shockwave(b.x, b.y, 230, 125, b.atk, ['fire', 'ice', 'poison', 'thunder'][i]); B.ring(b, 10, 75, {}, i * .3); yield .75; } } },
    { phase: 2, w: 2.5, *run(b, p) { for (let i = 0; i < 3; i++) { yield* B.leap(b, p.x, p.y, 52, 1.2, .7); Combat.shockwave(b.x, b.y, 160, 130, b.atk); yield .4; } } } ] },
};
/* Extra drawing on top of the baked sprite. */
Bosses.drawExtra = (g, b, x, y) => {
  if (b.type === 'core') { const p = b.tg || G.p, a = Math.atan2(p.y - b.y, p.x - b.x), ex = x + Math.cos(a) * 5, ey = y - 29 - b.z + Math.sin(a) * 4, c = b.immune ? '#8ab4ff' : ['#e04468', '#ff8a3c', '#c040ff'][b.phase || 0]; g.fillStyle = c; g.fillRect(Math.round(ex - 5), Math.round(ey - 4), 10, 9); g.fillRect(Math.round(ex - 4), Math.round(ey - 5), 8, 11); g.fillStyle = '#1a0a18'; g.fillRect(Math.round(ex - 1), Math.round(ey - 4), 3, 9); g.fillStyle = '#fff'; g.fillRect(Math.round(ex - 3), Math.round(ey - 3), 2, 2); }
  if (b.type === 'guardian') PATHS.forEach((el, i) => { const a = b.t * 1.6 + i * TAU / 4, big = b.aura === el ? 5 : 3, X = Math.round(x + Math.cos(a) * 36), Y = Math.round(y - 26 + Math.sin(a) * 14); g.globalAlpha = .5; g.drawImage(glow(ELEMENTS[el].color), X - big * 3, Y - big * 3, big * 6, big * 6); g.globalAlpha = 1; g.fillStyle = ELEMENTS[el].color; g.fillRect(X - big, Y - big + 1, big * 2, big * 2 - 2); g.fillRect(X - big + 1, Y - big, big * 2 - 2, big * 2); g.fillStyle = '#fff'; g.fillRect(X - 1, Y - 1, 2, 2); });
  if (b.immune) pixelRing(g, x, y - b.h * .4, b.h * .6, '#8ab4ff', 2, .9);
};
