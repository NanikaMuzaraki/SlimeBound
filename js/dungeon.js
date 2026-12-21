'use strict';
/* Procedural floors: a random room graph on a 5x5 grid, room templates, corridors, fog and pathfinding. */
const T_VOID = 0, T_FLOOR = 1, T_WALL = 2, T_ROCK = 3, T_PIT = 4, T_CRACK = 5;
const CELL_W = 27, CELL_H = 21, GRID = 5;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ROOM_INFO = {
  start: ['Start', '#8f88ad'], normal: ['Monsters', '#8f88ad'], elite: ['Elite', '#ff8a3c'], treasure: ['Treasure', '#ffd35a'], healing: ['Healing', '#ff7a8a'],
  shop: ['Shop', '#7ef0e0'], challenge: ['Challenge', '#ff5a4a'], boss: ['Boss', '#ff3a58'], secret: ['Secret', '#c98af0'], raid: ['Raid gate', '#ffb03c'],
};
class Dungeon {
  constructor(floor, arena) {
    this.arena = arena; this.patches = []; this.floor = floor; this.def = FLOORS[floor - 1];
    this.w = CELL_W * GRID + 4; this.h = CELL_H * GRID + 4;
    const n = this.w * this.h;
    this.t = new Uint8Array(n); this.lock = new Uint8Array(n); this.seen = new Uint8Array(n); this.fade = new Float32Array(n);
    this.flow = new Int16Array(n).fill(-1); this.flowQ = new Int32Array(n);
    this.rooms = []; this.objects = []; this.decals = []; this.torches = [];
    if (arena) this.rooms = [{ i: 0, gx: 2, gy: 2, links: [], type: 'arena', state: 'clear', waves: [] }];
    let tries = 0; while (!arena && !this.layout() && ++tries < 200);
    this.carve();
    this.tiles = buildTileset(this.def.tiles);
  }
  idx(x, y) { return y * this.w + x; }
  tile(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? T_WALL : this.t[y * this.w + x]; }
  layout() {
    const N = this.def.boss === 'hive' ? 9 : 9 + Math.min(this.floor, 3), cells = {}, key = (x, y) => x + ',' + y, rooms = [];
    const add = (gx, gy, from) => { const r = { i: rooms.length, gx, gy, links: [], type: 'normal', state: 'new', waves: [] }; rooms.push(r); cells[key(gx, gy)] = r; if (from) { r.links.push(from.i); from.links.push(r.i); } return r; };
    add(2, 2);
    let guard = 0;
    while (rooms.length < N && guard++ < 500) {
      const from = chance(.55) ? rooms[rooms.length - 1] : pick(rooms), [dx, dy] = pick(DIRS), x = from.gx + dx, y = from.gy + dy;
      if (x < 0 || y < 0 || x >= GRID || y >= GRID || cells[key(x, y)]) continue;
      if (DIRS.filter(d => cells[key(x + d[0], y + d[1])]).length > 2) continue;
      add(x, y, from);
    }
    if (rooms.length < N) return false;
    const d = this.bfsRooms(rooms, 0), ends = rooms.filter(r => r.i && r.links.length === 1).sort((a, b) => d[b.i] - d[a.i]);
    if (ends.length < 3 || d[ends[0].i] < 3) return false;
    rooms[0].type = 'start'; const boss = ends.shift(); boss.type = 'boss';
    for (const r of rooms) for (const dd of [[1, 0], [0, 1]]) { const o = cells[key(r.gx + dd[0], r.gy + dd[1])]; if (o && r !== boss && o !== boss && !r.links.includes(o.i) && chance(.25)) { r.links.push(o.i); o.links.push(r.i); } }
    const special = ['shop', 'treasure', 'healing', 'elite']; if (this.floor > 1) special.unshift('challenge'); if (RAID_ORDER.some(k => BOSSES[k].raid === this.floor)) special.unshift('raid');
    const pool = [...ends, ...shuffle(rooms.filter(r => r.type === 'normal' && !ends.includes(r) && !r.links.includes(0)))];
    for (const s of special) { const r = pool.shift(); if (r) r.type = s; }
    // the secret room hides behind a cracked wall
    const spots = []; for (const r of rooms) if (r !== boss) for (const [dx, dy] of DIRS) { const x = r.gx + dx, y = r.gy + dy; if (x >= 0 && y >= 0 && x < GRID && y < GRID && !cells[key(x, y)]) spots.push([x, y, r]); }
    if (spots.length) { const [x, y, host] = pick(spots), s = add(x, y); s.type = 'secret'; s.host = host.i; }
    this.rooms = rooms; return true;
  }
  bfsRooms(rooms, s) { const d = { [s]: 0 }, q = [s]; while (q.length) { const c = q.shift(); for (const n of rooms[c].links) if (d[n] === undefined) { d[n] = d[c] + 1; q.push(n); } } return d; }
  carve() {
    const big = { arena: [25, 17], boss: [21, 15], raid: [21, 15], secret: [9, 7], shop: [13, 9], healing: [11, 9], treasure: [11, 9], start: [13, 9] };
    for (const r of this.rooms) {
      r.cx = 2 + r.gx * CELL_W + (CELL_W >> 1); r.cy = 2 + r.gy * CELL_H + (CELL_H >> 1);
      [r.w, r.h] = big[r.type] || [randInt(8, 10) * 2 + 1, randInt(5, 7) * 2 + 1];
      const j = big[r.type] ? 0 : 1; r.x = r.cx - (r.w >> 1) + randInt(-j, j); r.y = r.cy - (r.h >> 1) + randInt(-j, j);
      for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) this.t[this.idx(r.x + x, r.y + y)] = T_FLOOR;
      r.gates = [];
      if (['normal', 'elite', 'challenge'].includes(r.type)) this.furnish(r);
      if ((r.type === 'boss' && this.def.boss !== 'hive') || r.type === 'arena') for (const [x, y] of [[4, 3], [16, 3], [4, 11], [16, 11]]) this.t[this.idx(r.x + x, r.y + y)] = T_ROCK;
    }
    for (const r of this.rooms) { for (const o of r.links) if (o > r.i) this.corridor(r, this.rooms[o]); if (r.host !== undefined) this.corridor(this.rooms[r.host], r, true); }
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.t[this.idx(x, y)]) { let near = false; for (let j = -1; j <= 1 && !near; j++) for (let i = -1; i <= 1; i++) { const t = this.tile(x + i, y + j); if (x + i >= 0 && y + j >= 0 && x + i < this.w && y + j < this.h && t && t !== T_WALL) { near = true; break; } } if (near) this.t[this.idx(x, y)] = T_WALL; }
    // reachability, so nothing spawns in a sealed pocket
    const s = this.rooms[0]; this.computeFlow(s.cx, s.cy, 9999); this.reach = this.flow.slice();
    const nD = 6;
    for (const r of this.rooms) {
      for (let k = 0; k < (r.w * r.h) / 22; k++) { const x = r.x + randInt(0, r.w - 1), y = r.y + randInt(0, r.h - 1); if (this.tile(x, y) === T_FLOOR) this.decals.push({ x: x * TILE + 8, y: y * TILE + 8, v: randInt(0, nD) }); }
      for (let x = r.x + 2; x < r.x + r.w - 1; x += 5) if (this.tile(x, r.y - 1) === T_WALL && this.tile(x, r.y) !== T_WALL) this.torches.push({ x: x * TILE + 8, y: r.y * TILE - 5 });
    }
    this.populate();
  }
  furnish(r) {
    const set = (x, y, t) => { const X = r.x + x, Y = r.y + y; if (x < 1 || y < 1 || x >= r.w - 1 || y >= r.h - 1) return; if (Math.abs(X - r.cx) <= 1 || Math.abs(Y - r.cy) <= 1) return; this.t[this.idx(X, Y)] = t; };
    const mir = (x, y, t) => { set(x, y, t); set(r.w - 1 - x, y, t); set(x, r.h - 1 - y, t); set(r.w - 1 - x, r.h - 1 - y, t); };
    const cut = randInt(0, 3); // cut corners give rooms a less boxy outline
    if (chance(.6)) for (let y = 0; y < cut; y++) for (let x = 0; x < cut - y; x++) for (const [X, Y] of [[x, y], [r.w - 1 - x, y], [x, r.h - 1 - y], [r.w - 1 - x, r.h - 1 - y]]) this.t[this.idx(r.x + X, r.y + Y)] = T_VOID;
    const hw = r.w >> 1, hh = r.h >> 1;
    switch (randInt(0, 6)) {
      case 0: mir(3, 3, T_ROCK); break;
      case 1: mir(4, 2, T_ROCK); mir(hw - 2, hh - 2, T_ROCK); break;
      case 2: for (let x = 3; x < 6; x++) for (let y = 2; y < hh - 1; y++) mir(x, y, T_PIT); break;
      case 3: for (let y = 2; y < hh - 1; y++) mir(hw - 3, y, T_ROCK); break;
      case 4: for (let k = 0; k < 7; k++) set(randInt(1, r.w - 2), randInt(1, r.h - 2), T_ROCK); break;
      case 5: mir(hw - 3, hh - 2, T_PIT); mir(hw - 4, hh - 2, T_PIT); mir(3, 2, T_ROCK); break;
    }
  }
  corridor(a, b, secret) {
    const hz = a.gy === b.gy, [p, q] = (hz ? a.cx < b.cx : a.cy < b.cy) ? [a, b] : [b, a];
    const put = (x, y) => { const i = this.idx(x, y); if (this.t[i] === T_VOID) this.t[i] = T_FLOOR; };
    for (let o = -1; o <= 1; o++) {
      if (hz) { for (let x = p.cx; x <= q.cx; x++) put(x, p.cy + o); } else for (let y = p.cy; y <= q.cy; y++) put(p.cx + o, y);
      const g1 = hz ? [p.x + p.w, p.cy + o] : [p.cx + o, p.y + p.h], g2 = hz ? [q.x - 1, p.cy + o] : [p.cx + o, q.y - 1];
      p.gates.push(g1); q.gates.push(g2);
      if (secret) { const g = a === p ? g1 : g2; this.t[this.idx(...g)] = T_CRACK; (b.cracks = b.cracks || []).push(g); }
    }
  }
  populate() {
    const obj = (type, r, x, y, o = {}) => { const v = { type, room: r.i, x: x * TILE + 8, y: y * TILE + 8, used: false, ...o }; this.objects.push(v); return v; };
    for (const r of this.rooms) {
      if (r.type === 'treasure') obj('chest', r, r.cx, r.cy);
      if (r.type === 'secret') { obj('rareChest', r, r.cx, r.cy); }
      if (r.type === 'healing') obj('fountain', r, r.cx, r.cy);
      if (r.type === 'shop') obj('merchant', r, r.cx, r.cy - 2);
      if (r.type === 'raid') obj('raidgate', r, r.cx, r.cy - 3);
      if (r.type === 'challenge') obj('altar', r, r.cx, r.cy);
      if (r.type === 'normal' || r.type === 'elite') {
        const n = 3 + Math.min(3, Math.floor(this.floor / 2)) + randInt(0, 2), waves = r.type === 'elite' ? 1 : chance(.35 + this.floor * .06) ? 2 : 1;
        for (let w = 0; w < waves; w++) { const list = []; for (let k = 0; k < (waves > 1 ? n - 1 : n) - (r.type === 'elite' ? 2 : 0); k++) list.push(this.rollEnemy()); r.waves.push(list); }
        if (chance(.45)) for (let k = randInt(2, 4); k--;) { const p = this.freeSpot(r); if (p) obj('pot', r, (p.x - 8) / TILE, (p.y - 8) / TILE, { hp: 1 }); }
        if (chance(.18)) r.event = 'shrine';
      }
      if (r.type === 'challenge') for (let w = 0; w < 3; w++) r.waves.push(Array.from({ length: 4 + Math.floor(this.floor / 2) }, () => this.rollEnemy()));
      if (['normal', 'elite', 'boss'].includes(r.type)) continue;
      r.state = 'clear';
    }
    if (!this.arena) World.furnish(this);
  }
  rollEnemy() { const e = Object.entries(this.def.enemies); return weighted(e, v => v[1])[0]; }
  freeSpot(r, minFrom, ref) {
    for (let k = 0; k < 60; k++) {
      const x = randInt(r.x + 1, r.x + r.w - 2), y = randInt(r.y + 1, r.y + r.h - 2);
      if (this.tile(x, y) !== T_FLOOR || this.reach[this.idx(x, y)] < 0) continue;
      const p = { x: x * TILE + 8, y: y * TILE + 8 };
      if (ref && dist(p.x, p.y, ref.x, ref.y) < minFrom) continue;
      if (this.objects.some(o => dist(o.x, o.y, p.x, p.y) < 20)) continue;
      return p;
    }
    return { x: r.cx * TILE + 8, y: r.cy * TILE + 8 };
  }
  roomAt(px, py, inset = 0) { const x = px / TILE, y = py / TILE; return this.rooms.find(r => x >= r.x + inset && y >= r.y + inset && x < r.x + r.w - inset && y < r.y + r.h - inset); }
  setGates(r, on) { for (const [x, y] of r.gates) this.lock[this.idx(x, y)] = on ? 1 : 0; r.locked = on; }
  /* mode 0: walking, 1: flying or projectile */
  solid(tx, ty, mode = 0) {
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return true;
    const i = ty * this.w + tx, t = this.t[i];
    return this.lock[i] === 1 || t === T_VOID || t === T_WALL || t === T_CRACK || t === T_ROCK && mode < 2 || (t === T_PIT && mode === 0);
  }
  boxHits(x, y, r, mode) { const a = Math.floor((x - r) / TILE), b = Math.floor((x + r) / TILE), c = Math.floor((y - r) / TILE), d = Math.floor((y + r) / TILE); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (this.solid(i, j, mode)) return true; return false; }
  /* Move with sliding. Returns true when something blocked the way. */
  move(e, dx, dy, mode = 0) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 5)), r = Math.min(e.br || e.r, 7); let hit = false;
    for (let k = 0; k < n; k++) {
      if (dx && !this.boxHits(e.x + dx / n, e.y, r, mode)) e.x += dx / n; else if (dx) hit = true;
      if (dy && !this.boxHits(e.x, e.y + dy / n, r, mode)) e.y += dy / n; else if (dy) hit = true;
    }
    return hit;
  }
  los(x1, y1, x2, y2, mode = 1) { const d = dist(x1, y1, x2, y2), n = Math.ceil(d / 6); for (let i = 1; i < n; i++) if (this.solid(Math.floor(lerp(x1, x2, i / n) / TILE), Math.floor(lerp(y1, y2, i / n) / TILE), mode)) return false; return true; }
  /* Walking distance to the nearest starting tile: computeFlow(x, y) or a list of [x, y]. */
  computeFlow(tx, ty, max = 26) {
    const f = this.flow, q = this.flowQ; f.fill(-1); let h = 0, t = 0; for (const [x, y] of Array.isArray(tx) ? tx : [[tx, ty]]) { const s = this.idx(x, y); if (f[s]) { f[s] = 0; q[t++] = s; } }
    while (h < t) { const c = q[h++], d = f[c]; if (d >= max) continue; const x = c % this.w, y = (c / this.w) | 0; for (const [dx, dy] of DIRS) { const i = c + dx + dy * this.w; if (f[i] < 0 && !this.solid(x + dx, y + dy, 0)) { f[i] = d + 1; q[t++] = i; } } }
  }
  /* Direction toward the player: straight if the whole body fits through, otherwise along the flow field. */
  steer(e, p, mode) {
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    const r = Math.min(e.br || e.r, 7), ox = -dy / d * r, oy = dx / d * r; if (mode || (this.los(e.x + ox, e.y + oy, p.x + ox, p.y + oy, 0) && this.los(e.x - ox, e.y - oy, p.x - ox, p.y - oy, 0) && this.los(e.x, e.y, p.x, p.y, 0))) return [dx / d, dy / d];
    const x = Math.floor(e.x / TILE), y = Math.floor(e.y / TILE); let best = this.flow[this.idx(x, y)], bx = 0, by = 0; if (best < 0) best = 9999;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; if (i && j && (this.solid(x + i, y) || this.solid(x, y + j))) continue; if (this.solid(x + i, y + j)) continue; const v = this.flow[this.idx(x + i, y + j)]; if (v >= 0 && v < best) { best = v; bx = i; by = j; } }
    if (!bx && !by) return [dx / d, dy / d];
    const gx = (x + bx) * TILE + 8 - e.x, gy = (y + by) * TILE + 8 - e.y, g = Math.hypot(gx, gy) || 1; return [gx / g, gy / g];
  }
  reveal(px, py) {
    const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE), q = [[tx, ty, 0]], vis = new Set([this.idx(tx, ty)]);
    const mark = (x, y) => { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.seen[this.idx(x, y)] = 1; };
    while (q.length) { const [x, y, d] = q.shift(); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) mark(x + i, y + j); if (d > 6) continue; for (const [dx, dy] of DIRS) { const i = this.idx(x + dx, y + dy); if (vis.has(i)) continue; vis.add(i); const t = this.tile(x + dx, y + dy); if (t === T_WALL || t === T_CRACK || t === T_VOID) continue; q.push([x + dx, y + dy, d + 1]); } }
    const r = this.roomAt(px, py); if (r && !r.seen) { r.seen = true; for (let y = r.y - 1; y <= r.y + r.h; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) mark(x, y); return r; }
  }
  breakCrack(px, py, rad) {
    for (const r of this.rooms) if (r.cracks && r.cracks.some(([x, y]) => dist(px, py, x * TILE + 8, y * TILE + 8) < rad + 12)) {
      for (const [x, y] of r.cracks) { this.t[this.idx(x, y)] = T_FLOOR; FX.burst(x * TILE + 8, y * TILE + 8, '#8f88ad', 10, 80); }
      r.cracks = null; G.shake(4); Snd.play('secret'); UI.toast('A hidden passage!', 'eye', '#c98af0'); G.everyone(() => Progress.unlock('secret'));
    }
  }
  draw(g, cam, W, H, t, dt) {
    const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE)), x1 = Math.min(this.w - 1, Math.floor((cam.x + W) / TILE)), y1 = Math.min(this.h - 1, Math.floor((cam.y + H) / TILE)), S = this.tiles;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = this.idx(x, y), k = this.t[i]; if (!k || !this.seen[i]) continue;
      const f = this.fade[i]; if (f < 1) { this.fade[i] = Math.min(1, f + dt * 3); g.globalAlpha = f; }
      const sx = x * TILE - cam.x, sy = y * TILE - cam.y, h = hash2(x, y);
      if (k === T_WALL || k === T_CRACK) {
        const below = this.tile(x, y + 1);
        if (below !== T_WALL && below !== T_VOID && below !== T_CRACK) g.drawImage(S.face[h < .55 ? 0 : h < .7 ? 1 : h < .9 ? 2 : 3], sx, sy);
        else { g.drawImage(S.top[h * 2 | 0], sx, sy); g.fillStyle = this.def.tiles.top[2]; const op = (a, b) => { const q = this.tile(a, b); return q !== T_WALL && q !== T_VOID && q !== T_CRACK; }; if (op(x - 1, y)) g.fillRect(sx, sy, 2, 16); if (op(x + 1, y)) g.fillRect(sx + 14, sy, 2, 16); if (op(x, y - 1)) g.fillRect(sx, sy, 16, 2); }
        if (k === T_CRACK) { g.drawImage(S.crack, sx, sy); }
      } else if (k === T_PIT) { g.drawImage(S.pit[(t * 3 | 0) % 4], sx, sy); if (this.tile(x, y - 1) !== T_PIT) { g.fillStyle = this.def.tiles.wall[0]; g.fillRect(sx, sy, 16, 4); g.fillStyle = this.def.tiles.floor[2]; g.fillRect(sx, sy, 16, 1); } }
      else { g.drawImage(S.floor[h < .3 ? 0 : h < .55 ? 1 : h < .75 ? 2 : h < .88 ? 3 : h < .95 ? 4 : 5], sx, sy); if (this.tile(x, y - 1) === T_WALL) { g.fillStyle = 'rgba(8,4,18,.35)'; g.fillRect(sx, sy, 16, 4); } }
      if (f < 1) g.globalAlpha = 1;
    }
    for (const d of this.decals) { const sx = d.x - cam.x, sy = d.y - cam.y; if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20 || !this.seen[this.idx(d.x >> 4, d.y >> 4)]) continue; const im = S.decal[d.v % S.decal.length]; g.globalAlpha = .75; g.drawImage(im, Math.round(sx - im.width / 2), Math.round(sy - im.height / 2)); g.globalAlpha = 1; }
    for (const o of this.torches) if (this.seen[this.idx(o.x >> 4, o.y >> 4)]) g.drawImage(OBJ.torch[((t * 8 + o.x) | 0) % 3], Math.round(o.x - 4 - cam.x), Math.round(o.y - 10 - cam.y));
  }
  /* Things that sort with characters by depth: pillars and gates. */
  collectProps(list, cam, W, H, t) {
    const x0 = Math.max(0, Math.floor(cam.x / TILE)), y0 = Math.max(0, Math.floor(cam.y / TILE)), x1 = Math.min(this.w - 1, Math.floor((cam.x + W) / TILE)), y1 = Math.min(this.h - 1, Math.floor((cam.y + H) / TILE) + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = this.idx(x, y); if (!this.seen[i]) continue;
      if (this.t[i] === T_ROCK) list.push({ y: y * TILE + 15, draw: g => g.drawImage(this.tiles.pillar, Math.round(x * TILE - 1 - cam.x), Math.round(y * TILE - 12 - cam.y)) });
      else if (this.lock[i]) list.push({ y: y * TILE + 15, draw: g => { const sx = Math.round(x * TILE - cam.x), sy = Math.round(y * TILE - cam.y); for (let k = 0; k < 4; k++) { const hh = 18 + Math.sin(t * 6 + k + x) * 2; g.fillStyle = '#6b1645'; g.fillRect(sx + k * 4, sy + 14 - hh, 3, hh); g.fillStyle = '#ff5a8a'; g.fillRect(sx + k * 4 + 1, sy + 14 - hh, 1, hh - 3); } } });
    }
  }
}
