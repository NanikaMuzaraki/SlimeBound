'use strict';
/* Turns the running game into small messages and back.
   Every kind of thing on screen is a list in SYNC: full() describes a new one, dyn() the parts that change. The host remembers the last
   dyn() it sent for each thing and only sends what is new, changed or gone. Positions are in tenths of a pixel at most. */
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const E_STATE = ['idle', 'chase', 'windup', 'attack', 'recover'];
const FORMS = Object.keys(EVOLUTIONS);
/* Keeps recent positions so things glide between updates. */
const Glide = {
  push(o, t, x, y, z = 0) { const b = o.glide = o.glide || [], l = b[b.length - 1]; if (l) { if (t <= l.t) return; if (dist(l.x, l.y, x, y) > 70) b.push({ ...l, t: t - 1 }); else if (t - l.t > 120) b.push({ ...l, t: t - 50 }); } else { o.x = x; o.y = y; o.z = z; } b.push({ t, x, y, z }); if (b.length > 14) b.splice(0, b.length - 14); },
  at(o, t) { const b = o.glide; if (!b || !b.length) return; while (b.length > 2 && b[1].t <= t) b.shift(); const p = b[0], q = b[1]; if (!q || t <= p.t) { o.x = p.x; o.y = p.y; o.z = p.z; return; } const k = clamp((t - p.t) / (q.t - p.t), 0, 1); o.x = lerp(p.x, q.x, k); o.y = lerp(p.y, q.y, k); o.z = lerp(p.z, q.z, k); },
};
const byId = id => G.players.find(q => q.id === id) || null;
const SYNC = {
  p: { // players: what everyone can see of each other
    list: () => G.players, id: q => q.id, full: q => [q.name, q.char],
    dyn: q => [r1(q.x), r1(q.y), r1(q.z), r2(q.aim), Math.ceil(q.hp), q.maxHp, Math.round(q.shieldHp), q.shield, FORMS.indexOf(q.form), (q.moving ? 1 : 0) | (q.dead ? 2 : 0) | (q.dashT > 0 ? 4 : 0) | (q.angryT > 0 ? 8 : 0) | (q.happyT > 0 ? 16 : 0) | (q.air ? 32 : 0), r1(q.hurtT), r1(q.inv), q.swing ? [r2(q.swing.t), r2(q.swing.a), q.swing.dir, q.swing.heavy ? 1 : 0] : 0, q.morph ? [r1(q.morph.t), q.morph.from, q.morph.to] : 0, r1(q.mendT), r1(q.squash), Math.round(q.reach)],
    make: (f, id) => { const q = byId(id) || new Player(CHARACTERS[f[1]] ? f[1] : 'baby', {}); q.id = id; q.name = f[0]; if (!G.players.includes(q)) G.players.push(q); return q; },
    set(q, d, t) {
      const form = FORMS[d[8]] || 'baby'; if (q.form !== form) { q.form = form; q.recalc(); } Glide.push(q, t, d[0], d[1], d[2]); q.auth = { x: d[0], y: d[1], z: d[2] }; if (q !== G.me) q.aim = d[3]; q.hp = d[4]; q.maxHp = d[5]; q.shieldHp = d[6]; q.shield = d[7];
      const f = d[9], was = q.dead; q.moving = !!(f & 1); q.dead = !!(f & 2); if (q.dead && !was) q.deadT = 0; q.dashing = !!(f & 4); q.angryT = f & 8 ? .2 : 0; q.happyT = f & 16 ? .2 : 0; q.flying = !!(f & 32); q.hurtT = d[10]; q.inv = d[11];
      if (d[12]) q.swing = { t: d[12][0], a: d[12][1], dir: d[12][2], heavy: !!d[12][3] }; const m = d[13]; if (!m) q.morph = null; else if (EVOLUTIONS[m[1]] && EVOLUTIONS[m[2]] && !q.morph) q.morph = { t: m[0], from: m[1], to: m[2], dur: 2.3 }; q.mendT = d[14]; q.squash = d[15]; q.reach = d[16]; q.lx = Math.cos(q.aim) * 1.6; q.ly = Math.sin(q.aim);
    },
    drop(q) { G.players = G.players.filter(o => o !== q); FX.burst(q.x, q.y - 6, '#8f88ad', 16, 80); },
  },
  e: { // monsters
    list: () => G.enemies.filter(e => !e.dead), full: e => [e.type, e.elite ? 1 : 0, e.affix, e.maxHp, r1(e.atk), r1(e.def), e.name, e.room, e.small ? 1 : 0],
    dyn: e => [r1(e.x), r1(e.y), r1(e.z), Math.max(0, Math.ceil(e.hp)), Math.max(0, E_STATE.indexOf(e.state)), r2(e.aim), r1(Math.max(0, e.st)), (e.moving ? 1 : 0) | (e.burnT > 0 ? 2 : 0) | (e.poiT > 0 ? 4 : 0) | (e.chillT > 0 ? 8 : 0) | (e.freezeT > 0 ? 16 : 0) | (e.stunT > .2 ? 32 : 0) | (e.immune ? 64 : 0) | (e.hidden ? 128 : 0) | (e.guarding ? 256 : 0) | (e.alert ? 512 : 0) | (e.flash > 0 ? 1024 : 0), r1(Math.max(0, e.spawnT)), e.phase || 0, e.guard || 0, r1(e.fade ?? 1), e.tg ? e.tg.id : 0, e.aura || 0, e.cut ? r2(e.cut.a) : 0, e.art || 0],
    make(f, id) { if (!ENEMIES[f[0]] && !BOSSES[f[0]]) return null; const e = new Enemy(f[0], 0, 0, { elite: !!f[1], affix: ELITE_AFFIXES[f[2]] ? f[2] : undefined, room: f[7], small: !!f[8] }); e.maxHp = f[3]; e.atk = f[4]; e.def = f[5]; e.name = f[6]; e.nid = id; G.enemies.push(e); return e; },
    set(e, d, t) { Glide.push(e, t, d[0], d[1], d[2]); e.hp = d[3]; e.state = E_STATE[d[4]]; e.aim = d[5]; e.st = d[6]; const f = d[7], on = (b, v = .3) => f & b ? v : 0; e.moving = !!(f & 1); e.burnT = on(2); e.poiT = on(4); e.chillT = on(8); e.freezeT = on(16); e.stunT = on(32); e.immune = !!(f & 64); e.hidden = !!(f & 128); e.guarding = !!(f & 256); e.alert = !!(f & 512); e.flash = on(1024, .1); e.spawnT = d[8]; e.phase = d[9]; e.guard = d[10]; if (d[11] < 1 || e.fade !== undefined) e.fade = d[11]; e.tg = byId(d[12]); e.aura = d[13] || null; e.cut = d[14] ? { a: d[14] } : null; e.art = d[15] && SPR[d[15]] ? d[15] : undefined; },
    drop(e) { e.dead = true; G.enemies = G.enemies.filter(o => o !== e); },
  },
  k: { // loot on the ground
    list: () => G.pickups, full: k => [k.kind, k.color || 0, k.part || 0, k.it ? [k.it.id, k.it.r] : 0], dyn: k => [Math.round(k.x), Math.round(k.y)],
    make(f) { if (f[3] ? !EQUIPMENT[f[3][0]] || !RARITY[f[3][1]] : f[0] === 'part' ? !PARTS[f[2]] : f[0] !== 'essence' && !PICKUPS[f[0]]) return null; const k = { x: 0, y: 0, kind: f[0], color: f[1] || '#b6ffa0', part: f[2], it: f[3] ? { id: f[3][0], r: f[3][1] } : null, vx: 0, vy: 0, t: 1, br: 3, r: 3 }; G.pickups.push(k); return k; }, set: (k, d, t) => Glide.push(k, t, d[0], d[1]), drop(k) { G.pickups = G.pickups.filter(o => o !== k); },
  },
  s: { // projectiles fly straight, so only homing ones need updates
    list: () => Combat.shots.items.filter(s => s.on), full: s => [r1(s.x), r1(s.y), r1(s.vx), r1(s.vy), s.r, s.kind, s.color, s.mine ? 1 : 0, s.el, r1(s.life)], dyn: s => s.home ? [r1(s.x), r1(s.y), r1(s.vx), r1(s.vy)] : 0,
    make(f) { const s = Combat.shoot({ x: f[0], y: f[1], a: 0, spd: 0, r: f[4], kind: f[5], color: f[6], mine: !!f[7], el: ELEMENTS[f[8]] ? f[8] : 'none', life: f[9] }); s.vx = f[2]; s.vy = f[3]; return s; }, set(s, d) { if (d) [s.x, s.y, s.vx, s.vy] = d; }, drop(s) { s.on = false; },
  },
  z: { // patches of fire, webs, clouds
    list: () => Combat.zones, full: z => [r1(z.x), r1(z.y), z.r, r1(z.t), z.kind, z.mine ? 1 : 0, r2(z.max), z.follow ? z.follow.id : 0, r1(z.vx || 0), r1(z.vy || 0), r1(z.age)], dyn: () => 0,
    make(f) { const z = { x: f[0], y: f[1], r: f[2], t: f[3], kind: f[4], mine: !!f[5], max: f[6], follow: f[7] ? byId(f[7]) : null, vx: f[8], vy: f[9], age: f[10], p: G.me }; Combat.zones.push(z); return z; }, set() {}, drop(z) { Combat.zones = Combat.zones.filter(o => o !== z); },
  },
  h: { // warnings on the ground, shockwaves, lasers
    list: () => Combat.hazards, full: h => [h.type, r1(h.x || 0), r1(h.y || 0), h.r || 0, r2(h.t), h.delay || 0, h.el || 'none', h.max || 0, h.spd || 0, h.rot || 0, h.warn || 0, h.dur || 0], dyn: h => h.type === 'laser' ? [r2(h.a), h.len, r1(h.x || 0), r1(h.y || 0)] : 0,
    make(f) { const h = { type: f[0], x: f[1], y: f[2], r: f[3], t: f[4], delay: f[5], el: ELEMENTS[f[6]] ? f[6] : 'none', max: f[7], spd: f[8], rot: f[9], warn: f[10], dur: f[11], a: 0, len: 0 }; Combat.hazards.push(h); return h; }, set(h, d) { if (d) [h.a, h.len, h.x, h.y] = d; }, drop(h) { Combat.hazards = Combat.hazards.filter(o => o !== h); },
  },
  l: { // things thrown in an arc
    list: () => Combat.lobs, full: l => [r1(l.x0), r1(l.y0), r1(l.x1), r1(l.y1), l.dur, l.color, l.size, r2(l.t)], dyn: () => 0,
    make(f) { const l = { x0: f[0], y0: f[1], x1: f[2], y1: f[3], dur: f[4], color: f[5], size: f[6], t: f[7], p: G.me }; Combat.lobs.push(l); return l; }, set() {}, drop(l) { Combat.lobs = Combat.lobs.filter(o => o !== l); },
  },
  o: { // chests, shops, characters, bodies
    list: () => G.map.objects, full: o => [o.type, o.room, r1(o.x), r1(o.y), o.npc || 0, o.species || 0, o.rare ? 1 : 0], dyn: o => o.used ? 1 : 0,
    make(f, id) { if (f[5] && !ENEMIES[f[5]] || f[4] && !NPCS[f[4]]) return null; const o = { type: f[0], room: f[1], x: f[2], y: f[3], nid: id, used: false }; if (f[4]) o.npc = f[4]; if (f[5]) { o.species = f[5]; o.rare = !!f[6]; o.img = SPR[ENEMIES[f[5]].art][0]; o.t = 0; } G.map.objects.push(o); return o; }, set(o, d) { o.used = !!d; }, drop(o) { G.map.objects = G.map.objects.filter(q => q !== o); },
  },
  q: { // ground hazards
    list: () => G.map.patches, full: q => [q.kind, r1(q.x), r1(q.y), r1(q.r), q.room, q.t === undefined ? -1 : r1(q.t), q.corrupt ? 1 : 0], dyn: q => q.kind === 'vent' ? (q.cd < .4 ? 0 : 1) : q.cd > 0 ? 1 : 0,
    make(f) { const q = { kind: f[0], x: f[1], y: f[2], r: f[3], room: f[4], cd: 0 }; if (f[5] >= 0) q.t = f[5]; if (f[6]) q.corrupt = 1; G.map.patches.push(q); return q; }, set(q, d) { q.cd = d; }, drop(q) { G.map.patches = G.map.patches.filter(o => o !== q); },
  },
  r: { // rooms
    list: () => G.map.rooms, id: r => r.i + 1, full: () => 0, dyn: r => [r.state, r.locked ? 1 : 0, r.cracks ? 1 : 0, r.type],
    make: (f, id) => G.map.rooms[id - 1] || null, set(r, d) { r.state = d[0]; if (!!d[1] !== !!r.locked) G.map.setGates(r, !!d[1]); if (!d[2] && r.cracks) { for (const [x, y] of r.cracks) G.map.t[G.map.idx(x, y)] = T_FLOOR; r.cracks = null; } }, drop() {},
  },
};
const Sync = {
  sent: {}, live: {},
  /* Host: forget what was sent, so the next collect() describes everything. */
  reset() { for (const k in SYNC) this.sent[k] = new Map(); },
  id: (S, o) => S.id ? S.id(o) : G.oid(o),
  collect() {
    const out = {}; for (const k in SYNC) {
      const S = SYNC[k], was = this.sent[k], now = new Map(), a = [], u = [], x = [];
      for (const o of S.list()) { const id = this.id(S, o), d = S.dyn(o), s = JSON.stringify(d); now.set(id, s); if (!was.has(id)) a.push([id, S.full(o), d]); else if (was.get(id) !== s) u.push([id, d]); }
      for (const id of was.keys()) if (!now.has(id)) x.push(id); this.sent[k] = now; if (a.length || u.length || x.length) out[k] = [a, u, x];
    } return out;
  },
  all() { const out = {}; for (const k in SYNC) { const S = SYNC[k]; out[k] = [S.list().map(o => [this.id(S, o), S.full(o), S.dyn(o)]), [], []]; } return out; },
  /* Guest. */
  clear() { for (const k in SYNC) this.live[k] = new Map(); },
  apply(m, t) {
    for (const k in SYNC) { if (!m[k]) continue; const S = SYNC[k], L = this.live[k], [a, u, x] = m[k];
      for (const id of x) { const o = L.get(id); if (o) S.drop(o); L.delete(id); }
      for (const [id, f, d] of a) { const o = S.make(f, id); if (o) { L.set(id, o); S.set(o, d, t); } }
      for (const [id, d] of u) { const o = L.get(id); if (o) S.set(o, d, t); }
    }
  },

  /* ---------- One floor ---------- */
  pack(a) { let s = '', i = 0; while (i < a.length) { let n = 1; while (i + n < a.length && a[i + n] === a[i]) n++; s += a[i] + n.toString(36) + '.'; i += n; } return s; },
  unpack(s, n) { const a = new Uint8Array(n); let i = 0; for (const c of s.split('.')) if (c) { const v = +c[0], k = parseInt(c.slice(1), 36); a.fill(v, i, i + k); i += k; } if (i !== n) throw new Error('bad map'); return a; },
  waves: { out: w => (w || []).map(l => ({ l: [...l], e: l.elite ? 1 : 0 })), in: w => (w || []).map(o => { const l = o.l.filter(k => ENEMIES[k]); if (o.e) l.elite = true; return l; }) },
  floorOut() { const m = G.map; return { f: m.floor, arena: !!m.arena, t: this.pack(m.t), seen: this.pack(m.seen), rooms: m.rooms.map(r => { const o = { ...r, waves: this.waves.out(r.waves), locked: 0 }; return o; }), torches: m.torches.map(o => [o.x, o.y]), decals: m.decals.map(d => [d.x, d.y, d.v]) }; },
  floorIn(d) {
    const m = Object.create(Dungeon.prototype), def = FLOORS[d.f - 1]; if (!def) throw new Error('bad floor'); const w = CELL_W * GRID + 4, h = CELL_H * GRID + 4, n = w * h;
    Object.assign(m, { arena: d.arena, floor: d.f, def, w, h, t: this.unpack(d.t, n), seen: this.unpack(d.seen, n), lock: new Uint8Array(n), fade: new Float32Array(n), flow: new Int16Array(n).fill(-1), flowQ: new Int32Array(n), objects: [], patches: [], rooms: d.rooms.map(r => ({ ...r, waves: this.waves.in(r.waves), locked: false })), torches: d.torches.map(([x, y]) => ({ x, y })), decals: d.decals.map(([x, y, v]) => ({ x, y, v })) });
    m.tiles = buildTileset(def.tiles); const s = m.rooms[0]; m.computeFlow(s.cx, s.cy, 9999); m.reach = m.flow.slice(); return m;
  },

  /* ---------- A player's private side ---------- */
  KEYS: RUN_FIELDS.filter(k => k !== 'hp' && k !== 'char' && k !== 'stats'), BUILD: ['level', 'form', 'upgrades', 'mutations', 'fusions', 'equip', 'bonusHp'], CDS: ['spit', 'attack', 'dash', 's0', 's1', 's2', 'devour'], TIMERS: ['burnT', 'poiT', 'chillT', 'webT', 'rageT', 'hasteT', 'iceT', 'ironT', 'mossT'],
  val: (q, k) => k === 'xp' || k === 'essence' ? r1(q[k]) : q[k],
  run(q) { const o = {}; for (const k of this.KEYS) o[k] = this.val(q, k); o.stats = q.stats; o.hp = q.hp; return JSON.parse(JSON.stringify(o)); },
  /* Only the fields that changed since this player last heard. */
  mine(q, last, stats) {
    const o = {}, put = (k, v) => { const s = JSON.stringify(v ?? null); if (last[k] !== s) { last[k] = s; o[k] = v ?? null; } }; for (const k of this.KEYS) put(k, this.val(q, k)); if (stats) put('stats', q.stats);
    put('offer', q.offer); put('bounty', q.bounty); put('cd', this.CDS.map(k => r1(q.cd[k]))); put('tm', this.TIMERS.reduce((a, k, i) => a | (q[k] > 0 ? 1 << i : 0), 0)); const own = {}; for (const b of G.map.objects) if (b.own && b.own[q.id]) own[b.nid] = b.own[q.id]; put('own', own); return o;
  },
  /* Returns the names of the fields that changed. */
  take(q, o) {
    const ks = Object.keys(o); for (const k of ks) { const v = o[k]; if (this.KEYS.includes(k) || k === 'stats' || k === 'offer' || k === 'bounty') q[k] = v; else if (k === 'cd') this.CDS.forEach((c, i) => { q.cd[c] = v[i]; }); else if (k === 'tm') this.TIMERS.forEach((c, i) => { q[c] = v >> i & 1 ? .5 : 0; }); else if (k === 'own') for (const b of G.map.objects) if (v[b.nid]) b.own = { [q.id]: v[b.nid] }; }
    q.held = o.tm ?? q.held; if (ks.some(k => this.BUILD.includes(k))) { const hp = q.hp; q.recalc(); q.hp = hp; } return ks;
  },
};
