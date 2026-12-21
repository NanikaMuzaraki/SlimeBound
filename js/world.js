'use strict';
/* Everything in a floor that is not a fight: ground hazards, random events, characters, bodies, requests. */
const HAZARD = { spore: { n: [2, 3], r: 11 }, web: { n: [2, 4], r: 22 }, vent: { n: [3, 5], r: 18 }, ice: { n: [3, 4], r: 34 }, pool: { n: [2, 4], r: 20 } };
Object.assign(ROOM_INFO, { arena: ['Arena', '#8ab4ff'] });
const World = {
  /* Called once per generated floor. */
  furnish(map) {
    const put = (type, r, x, y, o = {}) => map.objects.push({ type, room: r.i, x: x * TILE + 8, y: y * TILE + 8, used: false, ...o }), H = HAZARD[map.def.hazard], f = map.floor;
    for (const r of map.rooms) {
      if (r.type === 'start') put('npc', r, r.cx - 4, r.cy - 2, { npc: FLOOR_NPC[f - 1] });
      if (r.type === 'shop') put('forge', r, r.cx + 4, r.cy + 2);
      if (H && (['normal', 'elite', 'challenge'].includes(r.type) || (r.type === 'boss' && map.def.hazard === 'ice'))) for (let k = randInt(...H.n); k--;) { const s = map.freeSpot(r); if (dist(s.x, s.y, r.cx * 16 + 8, r.cy * 16 + 8) > 30) map.patches.push({ kind: map.def.hazard, room: r.i, x: s.x, y: s.y, r: H.r * rand(.85, 1.15), cd: rand(1, 4) }); }
    }
    const free = shuffle(map.rooms.filter(r => r.type === 'normal')); for (let k = f === 1 ? 1 : 2; k-- && free.length;) { const r = free.pop(); r.ev = weighted(Object.keys(EVENTS).filter(e => f >= (EVENTS[e].min || 1) && !map.rooms.some(q => q.ev === e)), e => EVENTS[e].w); }
    if (!Save.data.memories[f] && free.length) { const r = free.pop(), s = map.freeSpot(r); put('memory', r, (s.x - 8) / TILE, (s.y - 8) / TILE); }
  },

  /* ---------- Ground hazards ---------- */
  update(dt) {
    const m = G.map, fighting = G.room && (G.room.state === 'fight' || G.boss);
    for (const q of m.patches) {
      if (q.t !== undefined && (q.t -= dt) <= 0) { q.gone = true; continue; } q.cd = Math.max(0, (q.cd || 0) - dt); for (const p of G.players) {
      const inside = dist(q.x, q.y, p.x, p.y) < q.r + 2 && !p.air && !p.dead, on = inside && p.dashT <= 0;
      if (q.kind === 'web' && on) p.webT = Math.max(p.webT, .15);
      if (q.kind === 'ice' && inside) p.iceT = .1;
      if (q.kind === 'pool' && on && !q.cd) { q.cd = .55; p.dot((2 + G.floor) * (1 - p.res.poison)); }
      if (q.kind === 'spore' && on && !q.cd) { q.cd = 5; Snd.play('splash'); Combat.circle(q.x, q.y, 32, .65, 6 + G.floor * 2, 'poison', () => this.scorch(q.x, q.y, 32, 'poison')); }
      }
      if (q.kind === 'vent' && fighting && q.room === G.room.i && !q.cd) { q.cd = rand(3.2, 5); Combat.circle(q.x, q.y, q.r + 6, 1.1, 8 + G.floor * 2.5, 'fire', () => { this.scorch(q.x, q.y, q.r + 6, 'fire'); Snd.play('explode'); for (let i = 0; i < 12; i++) FX.part(q.x + rand(-8, 8), q.y, rand(-20, 20), rand(-150, -60), .6, pick(['#ff8a3c', '#ffe58a']), 3, 160); }); }
    }
    if (m.patches.some(q => q.gone)) m.patches = m.patches.filter(q => !q.gone);
    for (const p of G.players) if (p.bounty && p.bounty.floor !== G.floor) p.bounty = null;
    this.qT = (this.qT || 0) - dt; if (this.qT <= 0) { this.qT = 1; Quests.check(); }
  },
  /* Hazards also hurt monsters, so they can be used. */
  scorch(x, y, r, el) { for (const e of [...G.enemies]) if (!e.dead && !e.boss && e.el !== el && dist(x, y, e.x, e.y) < r + e.r) { Combat.raw(e, G.p.atk * 1.5, ELEMENTS[el].color); if (!e.dead) Combat.apply(e, el); } },
  drawPatches(g, cam, t) {
    const m = G.map; for (const q of m.patches) {
      const x = q.x - cam.x, y = q.y - cam.y, r = q.r; if (x < -50 || y < -50 || x > G.W + 50 || y > G.H + 50 || !m.seen[m.idx(q.x >> 4, q.y >> 4)]) continue; const a = q.t !== undefined ? Math.min(1, q.t) : 1, h = i => hash2(i + (q.x | 0), q.y | 0);
      if (q.kind === 'web') { g.globalAlpha = .4; g.strokeStyle = '#d8d4e8'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 4; i++) { const an = i / 4 * Math.PI + h(1); g.moveTo(x - Math.cos(an) * r, y - Math.sin(an) * r * .85); g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * .85); } g.stroke(); for (const k of [.4, .7, 1]) pixelRing(g, x, y, r * k, '#d8d4e8', 1, .35); }
      if (q.kind === 'ice') { pixelDisc(g, x, y, r, '#bfeaff', .2 * a); pixelRing(g, x, y, r, '#e6fbff', 1, .5 * a); g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { g.globalAlpha = a * (.25 + .3 * Math.sin(t * 2 + i * 2)); g.fillRect(Math.round(x + (h(i) - .5) * r * 1.3), Math.round(y + (h(i + 5) - .5) * r), 6, 1); } }
      if (q.kind === 'pool') { pixelDisc(g, x, y, r, '#7a1c4a', .6 * a); pixelDisc(g, x, y, r * .7, '#c83a7a', .35 * a); pixelRing(g, x, y, r, '#ff7ab0', 1, .6 * a); g.fillStyle = '#ffb0d0'; for (let i = 0; i < 4; i++) { const ph = (t * .7 + h(i)) % 1; g.globalAlpha = a * (1 - ph); g.fillRect(Math.round(x + (h(i + 3) - .5) * r * 1.2), Math.round(y + (h(i + 8) - .5) * r - ph * 5), 2, 2); } }
      if (q.kind === 'vent') { const hot = q.cd < .4 ? 1 : .35; pixelDisc(g, x, y, 9, '#1a0a0a', .9); pixelDisc(g, x, y, 6, '#ff7a2c', hot); pixelRing(g, x, y, 10, '#7a4a3c', 3, 1); }
      if (q.kind === 'spore') { g.globalAlpha = q.cd ? .45 : 1; for (const [dx, dy, s] of [[-6, 2, 4], [4, -2, 5], [2, 6, 3]]) { g.fillStyle = '#e8d8b8'; g.fillRect(Math.round(x + dx), Math.round(y + dy), 2, 4); g.fillStyle = '#7a35b0'; g.fillRect(Math.round(x + dx - s + 1), Math.round(y + dy - 2), s * 2, 3); g.fillStyle = '#c4f04a'; g.fillRect(Math.round(x + dx - s + 2), Math.round(y + dy - 2), 2, 1); } }
      g.globalAlpha = 1;
    }
  },

  /* ---------- Random events ---------- */
  enter(r) {
    for (const q of G.players) q.clean = { room: r.i, taken: q.stats.taken }; if (!r.ev) return; const E = EVENTS[r.ev], herd = n => Array.from({ length: n }, () => G.map.rollEnemy());
    UI.banner(E.name, E.desc, 3000, 'event'); Snd.play('event');
    if (r.ev === 'migration') { const k = G.map.rollEnemy(), n = 5 + (G.floor >> 1); r.waves.push(Array(n).fill(k), Array(n).fill(k)); }
    if (r.ev === 'rare') { const s = G.map.freeSpot(r, 70, G.p); G.enemies.push(new Enemy('drake', s.x, s.y, { room: r.i, alert: true, spawn: true })); }
    if (r.ev === 'corrupted') { r.waves.push(herd(4)); for (let i = 0; i < 6; i++) { const s = G.map.freeSpot(r, 40, G.p); G.map.patches.push({ kind: 'pool', room: r.i, x: s.x, y: s.y, r: 20, corrupt: 1 }); } }
    if (r.ev === 'hunt') { const l = []; l.elite = true; r.waves.push(l); }
  },
  clear(r) {
    const p = G.p; G.everyone(q => { if (q.clean && q.clean.room === r.i && q.stats.taken === q.clean.taken) this.count('clean'); }); if (!r.ev) return; G.everyone(() => Save.rec('total', 'events', 1));
    const spot = (type, o) => { const s = G.map.freeSpot(r, 36, p); G.map.objects.push({ type, room: r.i, x: s.x, y: s.y, used: false, ...o }); };
    if (r.ev === 'migration') spot('chest'); if (r.ev === 'treasure') { spot('chest'); G.shake(5); Snd.play('secret'); UI.toast('The floor gives way to a hidden chest', 'coin', '#ffd35a'); }
    if (r.ev === 'corrupted') { spot('rareChest'); G.map.patches = G.map.patches.filter(q => !(q.corrupt && q.room === r.i)); UI.toast('The corruption drains away', 'star', '#b6ffa0'); }
    if (r.ev === 'evoshrine') spot('evoshrine'); if (r.ev === 'echo') spot('echo'); r.ev = null;
  },

  /* ---------- Bodies: elites and rare creatures must be consumed by hand ---------- */
  husk(e) { G.map.objects.push({ type: 'husk', species: e.type, rare: !!e.def0.rare, img: e.sprite(), room: e.room, x: e.x, y: e.y, used: false, t: 0 }); },
  consume(o) {
    o.used = true; G.everyone(() => this.digest(o)); },
  digest(o) {
    const p = G.p, c = MUTATIONS[Object.keys(MUTATIONS).find(k => MUTATIONS[k].src === o.species)]; Snd.play('devour'); Snd.play('evolve'); p.happyT = 1.6; p.squashV = 10; FX.ring(o.x, o.y, 46, '#ff7a9a', .5, 3);
    for (let i = 0; i < 40; i++) { const a = rand(TAU), k = rand(4, 20); FX.part(o.x + Math.cos(a) * k, o.y - 6 + Math.sin(a) * k, (p.x - o.x) * 2 - Math.cos(a) * 20, (p.y - o.y) * 2 - Math.sin(a) * 20, .55, c ? c.color : '#ff7a9a', 3, 0, 1); }
    Save.rec('total', 'husks', 1); p.bonusHp += 4; p.recalc(); p.heal(p.maxHp * .2); FX.text(p.x, p.y - 34, 'CONSUMED', '#ff7a9a', 2); Progress.absorb(o.species, o.rare ? 1 : 5); Progress.gainXP(8 + G.floor * 5); if (o.rare) Progress.unlock('drakeeater');
    UI.toast(`Consumed ${ENEMIES[o.species][o.rare ? 'name' : 'elite']}: +4 max health${c ? `, ${c.name} grows` : ''}`, 'mouth', '#ff7a9a', 3200);
  },

  /* ---------- Requests from the Forgotten Guardian ---------- */
  offer() {
    const f = G.floor, sp = G.map.rollEnemy(), o = pick([{ kind: 'kill', key: sp, need: 6, text: `Defeat 6 of these on this floor: ${ENEMIES[sp].name}` }, { kind: 'husk', need: 1, text: 'Consume the body of an elite on this floor' }, { kind: 'clean', need: 2, text: 'Clear 2 rooms on this floor without being hit' }]);
    return { ...o, n: 0, floor: f, reward: pick(['equip', 'material', 'gold']) };
  },
  REWARD: { equip: 'a rare item', material: 'mutation material', gold: '80 gold and two monster cores' },
  count(kind, key) {
    const b = G.p && G.p.bounty; if (!b || b.done || b.kind !== kind || (b.key && b.key !== key) || b.floor !== G.floor) return; if (++b.n < b.need) return; b.done = true; const p = G.p;
    if (b.reward === 'equip') Items.give(Items.roll(p.m.luck + 1, 'rare')); else if (b.reward === 'material') Items.collect({ kind: 'material' }); else { Items.gold(80); p.parts.core = (p.parts.core || 0) + 2; }
    Save.rec('total', 'bounties', 1); Snd.play('chest'); UI.toast(`Request complete: ${this.REWARD[b.reward]}`, 'star', '#7ef0e0', 3500);
  },
  /* The line under the minimap. */
  goal() {
    const p = G.p, b = p.bounty, m = Modes.goal(); if (m) return m; const boss = G.map.def.boss, main = G.portal ? 'Take the way down' : `Defeat the ${BOSSES[G.boss && G.boss.type === 'core' ? 'core' : boss].name.replace(/^The /, '')}`;
    return main + (b && b.floor === G.floor && !b.done ? `|${b.kind === 'kill' ? ENEMIES[b.key].name : b.kind === 'husk' ? 'Consume an elite' : 'Rooms unhurt'} ${b.n}/${b.need}` : '');
  },

  /* ---------- Interaction ---------- */
  label(o) { return { npc: 'Talk', forge: 'Use the fusing pool', memory: 'Remember', husk: 'Consume', evoshrine: 'Touch the crystal', echo: 'Face the echo' }[o.type]; },
  interact(o) {
    const p = G.p, r = G.map.rooms[o.room];
    switch (o.type) {
      case 'npc': G.own(o).say = null; UI.show('npc', { o }); break;
      case 'forge': UI.show('craft'); break;
      case 'husk': this.consume(o); G.everyone(() => this.count('husk')); break;
      case 'memory': { o.used = true; const f = G.floor; G.everyone(() => Save.rec('memories', f)); Snd.play('secret'); FX.burst(o.x, o.y - 8, '#ffc0e8', 30, 90); UI.show('memory', { f }); break; }
      case 'evoshrine': o.used = true; Snd.play('evolve'); FX.burst(o.x, o.y - 14, '#7ef0e0', 34, 120); G.everyone(q => { Items.collect({ kind: 'crystal' }); q.essence += 15 + G.floor * 5; }); break;
      case 'echo': o.used = true; r.echo = true; G.spawnBoss(FLOORS[randInt(0, Math.min(G.floor - 2, 6))].boss, r, { echo: true, hp: .55 }); break;
    }
  },
  img(o) { if (o.type === 'npc') return OBJ['npc_' + NPCS[o.npc].art]; if (o.type === 'husk') return o.img; if (o.type === 'forge' || o.type === 'memory') return OBJ[o.type]; return null; },
  tall: o => ['merchant', 'raidgate', 'fountain', 'npc', 'echo', 'evoshrine'].includes(o.type),
  wide: o => ['merchant', 'raidgate', 'npc', 'forge', 'husk', 'echo'].includes(o.type),
  drawHusk(g, o, cam, t) {
    const w = Math.round(o.img.width * 1.4), h = Math.round(o.img.height * .7), x = Math.round(o.x - w / 2 - cam.x), y = Math.round(o.y + 5 - h - cam.y), k = .5 + .5 * Math.sin(t * 4); g.globalAlpha = .35 + .25 * k; g.drawImage(glow('#ff7a9a'), x - 8, y - 10, w + 16, h + 20); g.globalAlpha = 1;
    g.drawImage(o.img, x, y, w, h); g.globalAlpha = .45; g.drawImage(silhouette(o.img, '#4a1a3c'), x, y, w, h); g.globalAlpha = .9; g.fillStyle = '#ffc0d0'; const q = (t * .6) % 1; g.fillRect(Math.round(o.x - cam.x - 6 + k * 12), Math.round(y - q * 8), 2, 2); g.globalAlpha = 1;
  },
};
