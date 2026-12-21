'use strict';
/* Five optional raid bosses, one behind the raid gate on each of floors 2, 3, 4, 6 and 7.
   Raid bosses have several stacked health bars and change their pattern on the last one. */
Object.assign(BOSSES, {
  cinderhog: { name: 'Grumbal the Cinderhog', raid: 2, bars: 3, hp: 3000, atk: 17, def: 3, r: 17, xp: 130, art: 'cinderhog', el: 'fire', title: 'Raid boss: the furnace that charges', desc: 'A boar with a furnace for a belly. Bait it into walls to stun it.' },
  tidecrab: { name: 'Tick-Tock Tidecrab', raid: 3, bars: 3, hp: 6000, atk: 20, def: 8, r: 18, xp: 180, art: 'tidecrab', title: 'Raid boss: always on time', desc: 'A clock grows from its shell. The hands are lasers. Keep moving with them.' },
  duelist: { name: 'Sir Hollow, the Moonlit Coat', raid: 4, bars: 4, hp: 11000, atk: 25, def: 5, r: 11, xp: 240, art: 'duelist', title: 'Raid boss: a duel, if you please', desc: 'An empty coat with perfect manners. Do not hit it while its guard is up.' },
  moth: { name: 'Vesperine, Moth of Winter', raid: 6, bars: 4, hp: 28000, atk: 28, def: 5, r: 15, xp: 310, art: 'moth', el: 'ice', title: 'Raid boss: snow falls from her wings', desc: 'Her wing dust freezes the floor and her spirals close in from outside.' },
  bell: { name: 'Dolorous, the Last Bell', raid: 7, bars: 5, hp: 44000, atk: 30, def: 9, r: 18, xp: 400, art: 'bell', title: 'Raid boss: it tolls for slimes', desc: 'Every toll sends a ring. Count the beats, then bounce through.' },
});
const RAID_ORDER = Object.keys(BOSSES).filter(k => BOSSES[k].raid);
function bakeRaids() {
  const two = f => [0, 1].map(f);
  SPR.cinderhog = two(f => {
    const p = new Px(58, 46), F = ['#3a1a1c', '#5c2a24', '#83402e', '#a85c3c', '#cf8456'], H = ['#c8401c', '#ff8a2c', '#ffd35a', '#fff6c0'];
    for (const [x, k] of [[13, f], [23, 1 - f], [31, f], [40, 1 - f]]) p.box(x, 34 - k, 6, 10 + k, F);
    p.ell(29, 24, 24, 16, F); for (let i = 0; i < 11; i++) { const x = 9 + i * 4, h = 5 + (i * 5 + f * 3) % 6; p.line(x, 13 - Math.sin(i / 10 * Math.PI) * 5, x + 1, 9 - h - Math.sin(i / 10 * Math.PI) * 3, i % 2 ? '#ff8a2c' : '#ffd35a', 2); }
    p.ell(29, 30, 13, 10, F); p.ell(29, 34, 7, 5, ['#83402e', '#cf8456', '#eaa878']); p.rect(26, 33, 2, 3, '#2a1014'); p.rect(31, 33, 2, 3, '#2a1014');
    for (const s of [-1, 1]) { p.line(29 + s * 8, 36, 29 + s * 13, 28, '#fff0d0', 3); p.rect(28 + s * 7, 25, 3, 3, '#ffd35a'); p.ell(29 + s * 11, 19, 4, 4, F); p.ell(29 + s * 19, 24, 3, 5, H); }
    return p.outline().canvas();
  });
  SPR.tidecrab = two(f => {
    const p = new Px(68, 48), C = ['#123c48', '#1c6a78', '#2c98a0', '#5cc8c0', '#a8f0e0'];
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) p.line(34 + s * 15, 34 + i * 2, 34 + s * (24 + i * 2), 40 + i * 2 - ((i + f) % 2) * 3, '#1c6a78', 3); p.line(34 + s * 18, 28, 34 + s * 27, 20 - f, '#2c98a0', 4); p.ell(34 + s * 27, 13 - f, 7, 8, C); p.line(34 + s * 27, 4 - f, 34 + s * 25, 13 - f, '#0a1c24', 2); }
    p.ell(34, 32, 20, 13, C); p.ell(34, 20, 16, 16, R_GOLD); p.ell(34, 20, 13, 13, ['#c9b898', '#f0e4c8', '#fffaf0']);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.rect(34 + Math.cos(a) * 10.5, 20 + Math.sin(a) * 10.5, 2, 2, '#4c2a1c'); }
    for (const s of [-1, 1]) { p.line(34 + s * 6, 37, 34 + s * 7, 33, '#1c6a78', 2); p.rect(33 + s * 7, 34, 4, 4, '#1a1424'); p.rect(34 + s * 7, 35, 1, 1, '#fff'); } p.rect(30, 41, 9, 1, '#0a1c24');
    return p.outline().canvas();
  });
  SPR.duelist = two(f => {
    const p = new Px(44, 50), S = ['#2c3454', '#4a5884', '#7c8cb8', '#b8c8e4', '#f0f6ff'];
    for (let y = 18; y < 47; y++) { const w = 6 + (y - 18) * .33 + Math.sin(y * .5 + f * 3) * .9; for (let x = -w; x <= w; x++) p.set(22 + x, y, Math.abs(x) < 1.2 ? '#171c34' : x < -w * .4 ? S[2] : x < w * .4 ? S[1] : S[0]); }
    p.ell(14, 20, 5, 4, S); p.ell(30, 20, 5, 4, S); p.box(9, 22, 5, 13, S); p.rect(17, 17, 11, 3, '#c8d4f0'); for (const y of [24, 29, 34]) p.rect(20, y, 1, 1, '#ffd35a');
    p.rect(18, 10, 8, 8, '#10142a'); p.rect(19, 13, 2, 1, '#a8f0ff'); p.rect(23, 13, 2, 1, '#a8f0ff');
    p.rect(10, 8, 24, 2, S[1]); p.box(16, 0, 12, 9, S); p.rect(16, 6, 12, 2, '#ffd35a'); p.line(28, 5, 35, 0, '#a8f0ff', 2);
    return p.outline().canvas();
  });
  SPR.moth = two(f => {
    const p = new Px(72, 50), W = ['#4a68a8', '#7098d8', '#a4c8f4', '#d4ecff', '#ffffff'], d = f * 4;
    for (const s of [-1, 1]) { p.ell(36 + s * 19, 17 + d, 16, 14 - d * .6, W); p.ell(36 + s * 14, 35 - d * .5, 10, 10, W); p.ell(36 + s * 21, 16 + d, 6, 5, ['#3a2a78', '#6a4ab8', '#c0a0ff']); p.rect(36 + s * 21 - 1, 15 + d, 2, 2, '#fff'); p.ell(36 + s * 14, 36, 3, 3, ['#6a4ab8', '#c0a0ff']); p.line(36 + s * 2, 9, 36 + s * 9, 0, '#d4ecff', 1); p.rect(35 + s * 9, 0, 2, 3, '#fff'); }
    p.ell(36, 30, 5, 14, ['#6a7090', '#a0a8c8', '#dce4f8', '#ffffff']); for (const y of [27, 32, 37]) p.rect(32, y, 9, 1, '#7a80a4'); p.ell(36, 17, 8, 5, ['#a0a8c8', '#dce4f8', '#ffffff']); p.ell(36, 11, 6, 6, ['#a0a8c8', '#dce4f8', '#ffffff']);
    p.rect(32, 10, 3, 4, '#2a1a58'); p.rect(38, 10, 3, 4, '#2a1a58'); p.rect(32, 10, 1, 1, '#fff'); p.rect(38, 10, 1, 1, '#fff');
    return p.outline().canvas();
  });
  SPR.bell = two(f => {
    const p = new Px(58, 60), G2 = ['#3a2a1c', '#6a4a24', '#a0742c', '#d8a840', '#ffe08a'], s = f ? 1 : -1;
    p.ell(29 + s * 3, 51, 5, 6, ['#3a3a4c', '#767686', '#c0bfc6']);
    for (let y = 9; y < 49; y++) { const k = (y - 9) / 40, w = 9 + Math.pow(k, 1.1) * 9 + (k > .86 ? (k - .86) * 34 : 0) + Math.sin(Math.min(1, k * 3) * Math.PI / 2) * 5; for (let x = -w; x <= w; x++) { const q = x / w, i = q < -.7 ? 2 : q < -.3 ? 4 : q < .25 ? 3 : q < .7 ? 2 : 1; p.set(29 + x, y, G2[((x + y) & 1) && i > 0 && Math.abs(q) > .62 ? i - 1 : i]); } }
    p.rect(12, 41, 35, 2, '#6a4a24'); p.rect(16, 16, 27, 1, '#6a4a24'); p.ell(29, 6, 5, 5, G2); p.rect(27, 4, 4, 3, '#1a1018');
    for (const e of [-1, 1]) { p.line(29 + e * 5, 24, 29 + e * 11, 21, '#1a1018', 3); p.rect(28 + e * 8, 25, 4, 5, '#1a1018'); p.rect(29 + e * 8, 26, 2, 2, '#ff5a4a'); }
    p.rect(20, 34, 18, 4, '#1a1018'); for (let i = 0; i < 4; i++) p.rect(21 + i * 5, 34, 2, 2, '#ffe08a'); p.line(43, 28, 39, 34, '#3a2a1c'); p.line(39, 34, 42, 40, '#3a2a1c');
    return p.outline().canvas();
  });
}
const lastBar = b => b.phase >= BOSSES[b.type].bars - 1;
const bars = n => Array.from({ length: n - 1 }, (_, i) => 1 - (i + 1) / n);
Object.assign(Bosses.sets, {
  cinderhog: { phases: bars(3), rest: 1, shout: ['The furnace roars', 'Last bar: it burns everything it touches'], idle: (b, dt, p) => B.walk(b, dt, p, 38), attacks: [
    { w: 3, *run(b, p) { for (let i = 0; i < (lastBar(b) ? 3 : 1); i++) { const a = Math.atan2(p.y - b.y, p.x - b.x); FX.text(b.x, b.y - b.h, '!', '#ff5a6e', 2); b.flash = .5; for (let t = 0; t < .55; t += b.dt) { FX.part(b.x - Math.cos(a) * 14, b.y, -Math.cos(a) * 60, rand(-30, 0), .4, '#ffb03c', 3); yield 0; } let hit = false, wall = false; for (let t = 0; t < .85 && !wall; t += b.dt) { wall = G.map.move(b, Math.cos(a) * 255 * b.dt, Math.sin(a) * 255 * b.dt, 1); if (!hit && dist(b.x, b.y, p.x, p.y) < b.r + p.r + 2) hit = p.hurt(b.atk * 1.2, 'fire', b); if (chance(b.dt * 9)) Combat.zone({ x: b.x, y: b.y, r: 14, t: 3, kind: 'fire', el: 'fire', dmg: b.atk * .25, mine: false }); yield 0; } if (wall) { G.shake(9); Snd.play('slam'); FX.text(b.x, b.y - b.h, 'DAZED', '#ffe14a'); b.noTouch = true; yield lastBar(b) ? .7 : 1.7; b.noTouch = false; } } } },
    { w: 2, *run(b, p) { for (let i = 0; i < 3 + (b.phase || 0); i++) { B.fan(b, B.ang(b, p), 4 + (b.phase || 0), 1.1, 110 + i * 10, { el: 'fire' }); yield .4; } } },
    { w: 2, *run(b, p) { for (let i = 0; i < 6; i++) Combat.circle(p.x + rand(-75, 75), p.y + rand(-50, 50), 24, .8 + i * .1, b.atk, 'fire'); yield 1.5; } } ] },
  tidecrab: { phases: bars(3), rest: 1, shout: ['The hands speed up', 'Last bar: midnight'], idle(b, dt, p) { const a = Math.atan2(p.y - b.y, p.x - b.x), s = Math.floor(b.t * .6) % 2 ? 1 : -1; G.map.move(b, (-Math.sin(a) * s + Math.cos(a) * .3) * 46 * dt, (Math.cos(a) * s + Math.sin(a) * .3) * 46 * dt); }, attacks: [
    { w: 2.6, *run(b, p) { const a = B.ang(b, p), v = (.6 + (b.phase || 0) * .14) * pick([-1, 1]); Combat.laser(b, a + Math.PI / 2, v, 3.2, b.atk); Combat.laser(b, a + Math.PI, v * .4, 3.2, b.atk); if (lastBar(b)) Combat.laser(b, a - Math.PI / 2, v, 3.2, b.atk); yield 1.2; for (let i = 0; i < 4; i++) { B.ring(b, 6, 70, { color: '#a8f0e0' }, i * .5); yield .75; } } },
    { w: 2, *run(b) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; Combat.circle(b.x + Math.cos(a) * 62, b.y + Math.sin(a) * 52, 18, .7, b.atk); if (b.phase) Combat.circle(b.x + Math.cos(a + Math.PI) * 105, b.y + Math.sin(a + Math.PI) * 85, 20, .7, b.atk); Snd.play('click'); yield .13; } yield .8; } },
    { w: 2, *run(b, p) { for (let i = 0; i < 3 + (b.phase || 0); i++) { B.fan(b, B.ang(b, p) + (i % 2 ? .2 : -.2), 5, 1, 130, { color: '#5cc8c0', r: 5 }); yield .4; } } },
    { phase: 1, w: 1.6, *run(b, p) { yield* B.leap(b, p.x, p.y, 48); Combat.shockwave(b.x, b.y, 170, 115, b.atk); yield .8; } } ] },
  duelist: { phases: bars(4), rest: .8, shout: ['"Better."', '"Again."', 'Last bar: Sir Hollow draws the second blade'], idle(b, dt, p) { const a = Math.atan2(p.y - b.y, p.x - b.x), k = clamp((dist(b.x, b.y, p.x, p.y) - 65) / 25, -1, 1); G.map.move(b, (Math.cos(a) * k - Math.sin(a) * .8) * 60 * dt, (Math.sin(a) * k + Math.cos(a) * .8) * 60 * dt); }, attacks: [
    { w: 3, *run(b, p) { const n = 2 + (b.phase || 0); for (let i = 0; i < n; i++) { const a = Math.atan2(p.y - b.y, p.x - b.x); b.cut = { a, t: 0 }; yield lastBar(b) ? .3 : .42; b.cut = null; Snd.play('attack'); FX.bolt(b.x, b.y - 10, b.x + Math.cos(a) * 95, b.y - 10 + Math.sin(a) * 95, '#a8f0ff'); yield* B.charge(b, a, 430, .23, 1); yield .14; } yield .4; } },
    { w: 2, *run(b, p) { b.guarding = true; b.immune = true; FX.text(b.x, b.y - b.h, 'EN GARDE', '#a8f0ff'); const hp0 = p.combo; let punished = false; for (let t = 0; t < 1.5; t += b.dt) { if (p.combo > hp0 && dist(b.x, b.y, p.x, p.y) < p.reach + b.r) { punished = true; break; } yield 0; } b.immune = b.guarding = false; if (punished) { FX.text(b.x, b.y - b.h, 'RIPOSTE', '#ff5a6e'); yield .28; B.fan(b, B.ang(b, p), 7, .9, 230, { kind: 'shard', color: '#a8f0ff', r: 3 }); } else { FX.text(b.x, b.y - b.h, 'OPENING', '#ffe14a'); yield 1.3; } } },
    { w: 2, *run(b, p) { for (let i = 0; i < 4 + (b.phase || 0); i++) { const a = B.ang(b, p); for (const o of lastBar(b) ? [-.35, .35] : [0]) B.fan(b, a + o, 3, .25, 175, { kind: 'shard', color: '#b8c8e4', r: 3 }); yield .28; } } },
    { phase: 2, w: 2, *run(b, p) { for (let i = 0; i < 3; i++) { FX.burst(b.x, b.y - 12, '#a8f0ff', 14, 90); yield* B.leap(b, p.x, p.y, 34, 1.1, .5); B.ring(b, 12, 120, { kind: 'shard', color: '#a8f0ff', r: 3 }); yield .25; } } } ] },
  moth: { phases: bars(4), rest: .85, shout: ['Snow begins to fall', 'Her wings beat faster', 'Last bar: the long winter'], idle(b, dt) { const rm = G.map.rooms[b.room], tx = rm.cx * 16 + Math.cos(b.t * .7) * 95, ty = rm.cy * 16 + Math.sin(b.t * 1.4) * 50; G.map.move(b, clamp(tx - b.x, -1, 1) * 62 * dt, clamp(ty - b.y, -1, 1) * 62 * dt, 1); }, attacks: [
    { w: 3, *run(b) { const s = pick([-1, 1]); let o = rand(TAU); for (let i = 0; i < 20; i++) { for (let k = 0; k < 4 + (lastBar(b) ? 2 : 0); k++) Combat.shoot({ x: b.x, y: b.y - 14, a: o + k * TAU / (4 + (lastBar(b) ? 2 : 0)), spd: 92, dmg: b.atk * .7, el: 'ice', life: 4 }); if (i % 3 === 0) Snd.play('shoot'); o += .24 * s; yield .11; } } },
    { w: 2.2, *run(b, p) { const n = 16, gap = randInt(0, n - 1), R = 112, x = p.x, y = p.y; for (let i = 0; i < n; i++) { if ((i - gap + n) % n < 3) continue; const a = i / n * TAU; const sx = x + Math.cos(a) * R, sy = y + Math.sin(a) * R; if (!G.map.solid(sx >> 4, sy >> 4, 1)) Combat.shoot({ x: sx, y: sy, a: a + Math.PI, spd: 62, dmg: b.atk * .7, el: 'ice', kind: 'shard', life: 2.4, r: 3 }); } Snd.play('freeze'); yield 1.5; } },
    { w: 2, *run(b, p) { for (let i = 0; i < 6; i++) Combat.lob(b.x, b.y - 24, p.x + rand(-80, 80), p.y + rand(-55, 55), .7, '#d4ecff', (X, Y) => Combat.zone({ x: X, y: Y, r: 26, t: 6, kind: 'ice', el: 'ice', dmg: b.atk * .2, mine: false })); yield 1; } },
    { phase: 1, w: 2, *run(b, p) { for (let i = 0; i < 2 + (b.phase || 0); i++) { const a = Math.atan2(p.y - b.y, p.x - b.x); FX.text(b.x, b.y - b.h, '!', '#8fdcff', 2); yield .45; const it = B.charge(b, a, 280, .5); let r = it.next(); while (!r.done) { if (chance(b.dt * 14)) for (const s of [-1, 1]) Combat.shoot({ x: b.x, y: b.y - 8, a: a + s * Math.PI / 2, spd: 65, dmg: b.atk * .6, el: 'ice', kind: 'shard', r: 3 }); yield 0; r = it.next(); } yield .15; } } } ] },
  bell: { phases: bars(5), rest: .8, shout: ['The second toll', 'The third toll', 'The fourth toll', 'Last bar: nobody is left to ring it'], idle: (b, dt, p) => B.walk(b, dt, p, 26 + (b.phase || 0) * 4), attacks: [
    { w: 3, *run(b) { const beat = lastBar(b) ? .55 : .8, n = 3 + (b.phase >> 1 || 0); for (let i = 0; i < n; i++) { b.flash = .15; Snd.play('bossintro'); G.shake(4); FX.text(b.x, b.y - b.h, 'TOLL', '#ffe08a'); Combat.shockwave(b.x, b.y, 240, 135, b.atk); if (b.phase > 1) B.ring(b, 8, 80, { color: '#ffe08a' }, i * .4); yield beat; } yield .4; } },
    { w: 2.4, *run(b, p) { for (let i = 0; i < 2 + (b.phase >> 1 || 0); i++) { yield* B.leap(b, p.x, p.y, 54, 1.3, .85); Combat.shockwave(b.x, b.y, 130, 140, b.atk * .8); yield .55; } } },
    { w: 2, *run(b, p) { for (let i = 0; i < 4; i++) { for (let k = -2; k <= 2; k++) { if (i % 2) Combat.strike(p.x + k * 34, p.y + rand(-6, 6), .8, b.atk); else Combat.strike(p.x + rand(-6, 6), p.y + k * 30, .8, b.atk); } yield .6; } } },
    { phase: 1, w: 2, *run(b, p) { const n = 3 + (lastBar(b) ? 1 : 0), a = rand(TAU); for (let i = 0; i < n; i++) Combat.laser(b, a + i / n * TAU, .45, 3, b.atk, 1.1); yield 4.3; } },
    { phase: 2, w: 1.5, *run(b, p) { B.summon(b, 'skeleton', 3, 6); B.fan(b, B.ang(b, p), 9, 1.8, 105, { color: '#ffe08a', home: .4 }); yield 1; } } ] },
});
const drawExtraBase = Bosses.drawExtra;
Bosses.drawExtra = (g, b, x, y) => {
  drawExtraBase(g, b, x, y);
  if (b.type === 'tidecrab') { const cy = y - 27 - b.z; for (const [L, s, w] of [[9, 2.2, 1], [6, .4, 2]]) { g.strokeStyle = '#4c2a1c'; g.lineWidth = w; g.beginPath(); g.moveTo(x, cy); g.lineTo(x + Math.cos(b.t * s) * L, cy + Math.sin(b.t * s) * L); g.stroke(); } }
  if (b.type === 'duelist') { const a = b.cut ? b.cut.a : b.guarding ? -Math.PI / 2 : Math.atan2((b.tg || G.p).y - b.y, (b.tg || G.p).x - b.x); for (const o of lastBar(b) ? [-.4, .4] : [0]) { const bx = x + Math.cos(a) * 8, by = y - 18 - b.z, L = 26; for (let i = 0; i < L; i++) { g.fillStyle = i < 4 ? '#ffd35a' : i % 5 ? '#a8f0ff' : '#ffffff'; g.fillRect(Math.round(bx + Math.cos(a + o) * i), Math.round(by + Math.sin(a + o) * i), 2, 2); } } if (b.cut) { g.globalAlpha = .5; g.strokeStyle = '#ff6a6a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + Math.cos(a) * 110, y - 10 + Math.sin(a) * 110); g.stroke(); g.globalAlpha = 1; } }
};
