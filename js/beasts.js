'use strict';
/* Second-generation creatures, characters and world objects: art and behaviour. */
ART.magma = { ...ART.golem, pal: { s: '#4a3038', S: '#2e1c24', L: '#6e4a4a', c: '#ffd35a', m: '#f0602c' } };
function bakeBeasts() {
  const two = f => [0, 1].map(f);
  const wolf = (R, eye, belly) => two(f => {
    const p = new Px(30, 25);
    p.line(23, 13, 28, 7 + f, R[2], 3); p.line(27, 7 + f, 28, 5 + f, R[4], 2);
    for (const [x, k] of [[7, f], [12, 1 - f], [16, f], [20, 1 - f]]) p.box(x, 16 - k, 4, 7 + k, R);
    p.ell(15, 14, 10, 6, R); p.ell(15, 17, 6, 3, belly); p.ell(15, 9, 8, 6, R);
    for (const s of [-1, 1]) { const x = 15 + s * 5; p.line(x, 6, x + s, 1, R[2], 2); p.line(x, 6, x, 3, R[0]); p.rect(15 + (s < 0 ? -5 : 3), 8, 2, 2, eye); p.set(15 + (s < 0 ? -4 : 3), 8, '#1a1020'); }
    p.ell(15, 12, 4, 3, belly); p.rect(14, 10, 3, 2, '#1a1020'); p.rect(12, 14, 1, 2, '#fff'); p.rect(17, 14, 1, 2, '#fff');
    return p.outline().canvas();
  });
  SPR.wolf = wolf(['#2c2838', '#4a4458', '#6c667c', '#8f88a0', '#b8b0c8'], '#ffd35a', ['#8f88a0', '#c8c0d4']);
  SPR.frostwolf = wolf(['#2a4a78', '#4a78b0', '#7cb0dc', '#b0dcf8', '#f0fbff'], '#ff5a7a', ['#c8ecff', '#ffffff']);
  SPR.ghost = two(f => {
    const p = new Px(24, 27), R = ['#7a8cb8', '#a4b4d8', '#d0dcf4', '#ffffff'];
    p.ell(12, 10, 9, 9, R); for (let y = 10; y < 25; y++) for (let x = 3; x < 21; x++) { const w = Math.sin((x + f * 3) * 1.1) * 2.5; if (y < 21 + w) p.set(x, y, x < 7 ? R[2] : x > 16 ? R[0] : R[y > 17 ? 1 : 2]); }
    p.ell(8.5, 10, 2, 3, ['#1c2038']); p.ell(15.5, 10, 2, 3, ['#1c2038']); p.set(8, 9, '#7ef0e0'); p.set(15, 9, '#7ef0e0'); p.ell(12, 16, 2, 2.5, ['#1c2038']); p.rect(1, 13 - f, 3, 3, R[2]); p.rect(20, 12 + f, 3, 3, R[1]);
    return p.outline('#38406a').canvas();
  });
  SPR.salamander = two(f => {
    const p = new Px(36, 26), R = ['#5c1a1c', '#8f2c22', '#c84a28', '#f0702c', '#ffa84a'];
    p.line(27, 17, 33, 12 + f, R[1], 4); p.line(32, 12 + f, 34, 6 + f, R[3], 3); p.ell(34, 4 + f, 2, 3, ['#ffb03c', '#fff0a0']);
    for (const s of [-1, 1]) { p.line(18 + s * 9, 17, 18 + s * 14, 21 - (s > 0 ? f : 1 - f) * 2, R[1], 3); p.line(18 + s * 6, 20, 18 + s * 8, 23, R[1], 3); }
    p.ell(18, 15, 12, 7, R); for (let i = 0; i < 5; i++) p.line(10 + i * 4, 10 - (i === 2 ? 2 : 0), 10 + i * 4, 5 - (i === 2 ? 3 : 0) + ((i + f) % 2) * 2, i % 2 ? '#ffb03c' : '#ff7a2c', 2);
    p.ell(18, 17, 9, 6, R); p.ell(18, 20, 6, 3, ['#ffb03c', '#ffe58a']); for (const s of [-1, 1]) { p.rect(17 + s * 6, 13, 3, 3, '#ffe14a'); p.rect(18 + s * 6, 13, 1, 3, '#1a0a10'); } p.rect(14, 19, 9, 1, '#5c1a1c');
    return p.outline().canvas();
  });
  SPR.crawler = two(f => {
    const p = new Px(34, 25), R = ['#3a0d2e', '#6b1645', '#a02860', '#d84a80', '#ff9ab0'];
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (i + f) % 2 ? 2 : 0; p.line(17 + s * 7, 13 + i * 2, 17 + s * (12 + i), 9 + i * 4 - u, R[1], 2); p.line(17 + s * (12 + i), 9 + i * 4 - u, 17 + s * (14 + i), 16 + i * 3 - u, R[2], 2); }
    p.ell(17, 11, 10, 9, R); for (const [x, y] of [[12, 6], [20, 5], [16, 9]]) p.ell(x, y, 2.4, 2, ['#c4f04a', '#f0ffa0']); p.ell(17, 17, 7, 5, R);
    for (const x of [12, 15, 18, 21]) { p.rect(x, 15 + (x === 12 || x === 21 ? 0 : 1), 2, 2, '#fff'); p.set(x, 16, '#3a0d2e'); } p.line(13, 21, 15, 23, '#fff0d0', 2); p.line(21, 21, 19, 23, '#fff0d0', 2);
    return p.outline().canvas();
  });
  SPR.drake = two(f => {
    const p = new Px(56, 38), R = ['#6a4a1c', '#b8842c', '#f0c850', '#ffe89a', '#ffffff'], W = ['#f0602c', '#66b8f0', '#9a4fd0', '#ffe14a'], up = f ? 6 : -2;
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) p.line(28 + s * 7, 17, 28 + s * (25 - i * 3 - k * .4), 6 + up + i * 6 + k, W[i], 1); p.line(28 + s * 7, 16, 28 + s * 26, 5 + up, R[1], 2); }
    p.line(30, 27, 38, 34, R[2], 4); p.line(38, 34, 45, 32, R[3], 3); p.ell(28, 22, 9, 9, R); p.ell(28, 25, 5, 5, ['#fff0c0', '#ffffff']); p.ell(28, 11, 7, 6, R); p.ell(28, 14, 4, 3, R);
    for (const s of [-1, 1]) { p.line(28 + s * 5, 7, 28 + s * 8, 1, '#fff6d8', 2); p.rect(27 + s * 4, 10, 2, 3, '#2a1430'); p.set(27 + s * 4, 10, '#fff'); p.box(26 + s * 6, 29, 4, 5, R); } p.set(26, 15, '#6a4a1c'); p.set(29, 15, '#6a4a1c');
    return p.outline().canvas();
  });
  // characters
  const el = new Px(40, 42); el.ell(20, 28, 11, 12, R_CREAM); el.ell(20, 14, 19, 14, ['#5a3a6a', '#7a5490', '#a47cb8', '#cfa8dc'], { top: .25 }); for (const [x, y, r] of [[12, 8, 3], [25, 5, 3], [31, 12, 2], [19, 13, 2]]) el.ell(x, y, r, r * .8, ['#f0e4f8', '#ffffff']); el.line(13, 23, 17, 22, '#fff', 2); el.line(23, 22, 27, 23, '#fff', 2); el.rect(15, 26, 2, 2, '#2a1830'); el.rect(24, 26, 2, 2, '#2a1830'); el.ell(20, 34, 7, 7, ['#c8c0d0', '#f0ecf4', '#ffffff']); el.rect(18, 30, 5, 1, '#7a3b3b'); el.line(35, 18, 35, 41, '#7a4526', 2); OBJ.npc_elder = el.outline().canvas();
  const se = new Px(36, 46); se.box(6, 36, 24, 9, R_STONE); se.ell(18, 25, 11, 12, R_ARMOR); se.ell(6, 20, 6, 5, R_ARMOR); se.ell(30, 20, 6, 5, R_ARMOR); se.ell(18, 9, 7, 8, R_ARMOR); se.rect(13, 8, 11, 3, '#0d0818'); se.rect(15, 9, 2, 1, '#7ef0e0'); se.rect(20, 9, 2, 1, '#7ef0e0'); se.rect(4, 15, 6, 2, '#5d8a4c'); se.rect(14, 1, 8, 2, '#5d8a4c'); se.line(32, 8, 32, 44, '#a29cce', 2); se.line(30, 10, 35, 10, '#a29cce', 2); OBJ.npc_sentinel = se.outline().canvas();
  const ke = new Px(34, 42); for (const [x, h, w] of [[4, 18, 5], [25, 20, 5], [9, 26, 6], [19, 28, 6]]) { ke.box(x, 41 - h, w, h, ['#2c5a8c', '#4a94c8', '#8fdcff', '#dffaff']); ke.rect(x + 1, 40 - h, w - 2, 1, '#fff'); } ke.ell(17, 19, 9, 10, ['#3a2a68', '#5a4498', '#8a74d0', '#c0b0ff']); ke.rect(12, 17, 3, 4, '#fff'); ke.rect(20, 17, 3, 4, '#fff'); ke.rect(13, 18, 2, 2, '#1a1430'); ke.rect(20, 18, 2, 2, '#1a1430'); ke.line(17, 9, 17, 2, '#dffaff', 2); ke.ell(17, 3, 3, 3, ['#7ef0e0', '#ffffff']); OBJ.npc_keeper = ke.outline().canvas();
  const an = new Px(46, 36), AR = ['#1c4a40', '#3a7a68', '#68a890', '#a0d4b8', '#e8fff0']; an.ell(23, 22, 22, 13, AR); an.ell(23, 17, 16, 14, AR); an.rect(8, 9, 9, 2, '#5d8a4c'); an.rect(27, 4, 8, 2, '#5d8a4c'); an.rect(13, 18, 6, 1, '#143830'); an.rect(27, 18, 6, 1, '#143830'); an.rect(20, 24, 6, 1, '#143830'); an.ell(10, 29, 3, 2, AR); an.line(16, 25, 12, 31, '#e8fff0'); an.line(30, 25, 34, 31, '#e8fff0'); OBJ.npc_ancientslime = an.outline().canvas();
  // objects
  const fg = new Px(38, 30); fg.ell(19, 21, 18, 9, R_STONE); fg.ell(19, 18, 14, 6, ['#6a2f9c', '#c98af0', '#7ef0e0']); for (const [x, y] of [[12, 17], [20, 19], [25, 16]]) fg.rect(x, y, 3, 2, '#fff'); for (const x of [2, 33]) fg.box(x, 4, 5, 18, R_ARMOR); fg.rect(3, 2, 3, 3, '#ffb03c'); fg.rect(34, 2, 3, 3, '#ffb03c'); OBJ.forge = fg.outline().canvas();
  const mm = new Px(16, 20); for (let y = 0; y < 18; y++) { const w = y < 6 ? y : (17 - y) * .55; for (let x = -w; x <= w; x++) mm.set(8 + x, y + 1, x < -w * .3 ? '#ffffff' : x < w * .3 ? '#ffc0e8' : '#c86ab0'); } OBJ.memory = mm.outline('#4a1c44').canvas();
  const es = on => { const p = new Px(30, 38); p.box(3, 30, 24, 7, R_STONE); for (const [x, h] of [[4, 16], [22, 16], [11, 28]]) p.box(x, 32 - h, x === 11 ? 8 : 5, h, on ? ['#1f6a78', '#36b4c0', '#7ef0e0', '#efffff'] : R_STONE); return p.outline().canvas(); }; OBJ.evoshrine = es(true); OBJ.evoshrineOff = es(false);
  const ec = on => { const p = new Px(36, 40); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, r = i % 2 ? 16 : 14; p.rect(18 + Math.cos(a) * r, 19 + Math.sin(a) * r * 1.1, 3, 3, i % 9 ? '#4a4670' : '#a29cce'); } if (on) for (let i = 0; i < 60; i++) { const a = i * .5, r = i / 60 * 12; p.rect(18 + Math.cos(a) * r, 19 + Math.sin(a) * r * 1.1, 2, 2, i % 3 ? '#9a4fd0' : '#fbe4ff'); } return p.outline().canvas(); }; OBJ.echo = ec(true); OBJ.echoOff = ec(false);
}
Object.assign(AI, {
  wolf(e, dt, sp, d, p) {
    if (meleeCycle(e, dt, d, p)) return; const see = G.map.los(e.x, e.y, p.x, p.y, 0);
    if (see && d < e.def0.range && d > 22 && e.cd <= 0) { windup(e, p); e.aim = Math.atan2(p.y + p.vy * .15 - e.y, p.x + p.vx * .15 - e.x); return; }
    if (!see || d > 105) { const [x, y] = G.map.steer(e, p); return void e.walk(x, y, sp, dt); }
    const a = Math.atan2(p.y - e.y, p.x - e.x), k = e.cd > 0 ? clamp((d - 66) / 24, -1, 1) : 1; if (e.walk(Math.cos(a) * k - Math.sin(a) * e.side * .9, Math.sin(a) * k + Math.cos(a) * e.side * .9, sp * .85, dt)) e.side *= -1;
  },
  ghost(e, dt, sp, d, p) {
    e.fade = e.fade ?? 1; const solid = e.state === 'windup' || e.state === 'attack' || e.state === 'recover' || e.flash > 0; e.fade = clamp(e.fade + (solid ? 5 : -.8) * dt, .22, 1);
    if (meleeCycle(e, dt, d, p)) return; if (d < e.def0.range + e.r && e.cd <= 0) return windup(e, p);
    const a = Math.atan2(p.y - e.y, p.x - e.x) + Math.sin(e.t * 1.7) * .7, k = e.cd > .8 ? -.7 : 1; e.walk(Math.cos(a) * k, Math.sin(a) * k, sp * (e.cd > .8 ? .8 : 1.15), dt);
  },
  breather(e, dt, sp, d, p) {
    e.st -= dt;
    if (e.state === 'windup') { if (chance(dt * 24)) FX.part(e.x + rand(-6, 6), e.y - 10, 0, -30, .35, '#ffe58a', 2); if (e.st <= 0) { setState(e, 'attack', e.elite ? .75 : .5); e.puff = 0; } return; }
    if (e.state === 'attack') { e.puff -= dt; if (e.puff <= 0) { e.puff = .07; for (let i = 0; i < (e.elite ? 2 : 1); i++) Combat.shoot({ x: e.x + Math.cos(e.aim) * 10, y: e.y - 8, a: e.aim + rand(-.32, .32), spd: rand(120, 170), dmg: e.atk * .7, el: 'fire', life: .62, r: 4 }); Snd.play('attackfire'); } if (e.st <= 0) { setState(e, 'recover', .7); e.cd = e.def0.cd * rand(.8, 1.2); } return; }
    if (e.state === 'recover') { if (e.st <= 0) setState(e, 'chase'); return; }
    if (d < e.def0.range && e.cd <= 0 && G.map.los(e.x, e.y, p.x, p.y)) return windup(e, p); if (d > 34) { const [x, y] = G.map.steer(e, p); e.walk(x, y, sp, dt); }
  },
  drake(e, dt, sp, d, p) {
    e.st -= dt; e.breath = e.breath || 0; const el = PATHS[e.breath % 4];
    if (e.state === 'windup') { if (chance(dt * 40)) FX.part(e.x + rand(-14, 14), e.y - 18 + rand(-10, 10), 0, 0, .3, ELEMENTS[el].color, 3); if (e.st <= 0) { const a = Math.atan2(p.y - 5 - (e.y - 14), p.x - e.x), n = 5; if (e.breath % 2) for (let i = 0; i < 10; i++) Combat.shoot({ x: e.x, y: e.y - 14, a: i / 10 * TAU, spd: 95, dmg: e.atk * .8, el, r: 4 }); else for (let i = 0; i < n; i++) Combat.shoot({ x: e.x, y: e.y - 14, a: a + (i - 2) * .2, spd: 140, dmg: e.atk * .8, el, r: 5 }); Snd.play('attack' + el); e.breath++; setState(e, 'chase'); e.cd = e.def0.cd * rand(.8, 1.1); } return; }
    if (e.cd <= 0 && d < 170) return windup(e, p); const a = Math.atan2(p.y - e.y, p.x - e.x), k = clamp((d - 82) / 30, -1, 1); if (e.walk(Math.cos(a) * k - Math.sin(a) * e.side * .8, Math.sin(a) * k + Math.cos(a) * e.side * .8, sp, dt)) e.side *= -1;
  },
});
