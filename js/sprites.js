'use strict';
/* All pixel art is painted in code, then cached to canvases. */

/* ---------- Pixel painter ---------- */
class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) { const x = Math.round(lerp(x0, x1, i / n)), y = Math.round(lerp(y0, y1, i / n)); this.rect(x, y, t, t, c); }
  }
  /* Shaded ellipse. ramp runs dark to light, lit from the upper left. */
  ell(cx, cy, rx, ry, ramp, o = {}) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, q = nx * nx + ny * ny;
      if (q > 1 || (o.top && ny > o.top) || (o.bottom && ny < o.bottom)) continue;
      const l = -nx * .42 - ny * .62 + Math.sqrt(1 - q) * .5;
      const dith = ((x + y) & 1) ? .06 : -.06;
      this.set(x, y, ramp[clamp(Math.floor((l + .45 + dith) / 1.25 * ramp.length), 0, ramp.length - 1)]);
    }
  }
  /* Shaded rounded block. */
  box(x, y, w, h, ramp) {
    const n = ramp.length;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
      let k = n - 2 - Math.floor(j / h * (n - 1));
      if (j === 0 || i === 0) k = n - 1; if (j === h - 1 || i === w - 1) k = 0;
      this.set(x + i, y + j, ramp[clamp(k, 0, n - 1)]);
    }
  }
  mirror() { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w >> 1; x++) this.d[y * this.w + this.w - 1 - x] = this.d[y * this.w + x]; return this; }
  outline(c = '#150f22') {
    const add = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push([x, y]);
    for (const [x, y] of add) this.set(x, y, c);
    return this;
  }
  canvas() {
    const c = makeCanvas(this.w, this.h), g = c.getContext('2d');
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const v = this.d[y * this.w + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } }
    return c;
  }
}
const tintCache = new WeakMap();
/* Solid-colour silhouette of a sprite (hit flash, status tint, bestiary shadow). */
function silhouette(src, color) {
  let m = tintCache.get(src); if (!m) tintCache.set(src, m = {});
  if (m[color]) return m[color];
  const c = makeCanvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return m[color] = c;
}

/* ---------- Enemy art: left halves, mirrored ---------- */
const ART = {
  mushroom: { legs: 2, pal: { r: '#d8434e', R: '#9a2a44', w: '#ffe9d2', s: '#f0d3a8', S: '#c39a72', e: '#2a1830', m: '#7a3b3b', d: '#96694a', l: '#f27a6e' }, rows: [
    '.....lll', '...lrrrr', '..lrrrrr', '.lrwwrrr', '.rrwwrrr', 'rrrrrrrw', 'rrrrrrww', 'RRrrrrrw', '.RRRRRRR', '...SSSSS', '...sssss', '...ssess', '...ssess', '...sssss', '...Sssmm', '...SSSSS', '...ddd..'] },
  skeleton: { legs: 3, pal: { b: '#e9e4d0', B: '#a9a08e', k: '#251a2e', r: '#ff5a4a' }, rows: [
    '....bbbb', '...bbbbb', '...bbbbb', '...bkkbb', '...bkrbb', '...bbbbk', '....bbbb', '....kbkb', '......BB', '...BbbBb', '..bbBBBb', '..b.bbBb', '..b.BBBb', '..B..bBb', '....BBBB', '....b...', '....b...', '...bb...'] },
  spider: { legs: 3, pal: { p: '#6a4a8c', P: '#8f6bb5', q: '#46306a', r: '#ff4a5e', w: '#f3efe0', o: '#b6e34a' }, rows: [
    '..qq........', '.q..q...pppp', 'q....q.pPPPp', 'q.qq.qpPPoop', '.q..qqpPpoop', 'q....ppppppp', 'q..qqqpppppp', '..q..ppprppr', '.q...qppprpr', '.q....qppppp', 'q......qqwqq', 'q........w..'] },
  goblin: { legs: 3, pal: { h: '#8a5a34', H: '#5e3a24', g: '#7fb545', G: '#54822f', e: '#ffe14a', n: '#54822f', w: '#f3efe0', L: '#d8a13c', l: '#4c3222' }, rows: [
    '.....hhh', '...hhhhh', '...hhhhh', 'g..HHHHH', 'gg.ggggg', '.ggggegg', '..Gggegg', '...ggggn', '....gwgg', '...hhhhh', '..ghhLhh', '..ghLhhh', '..g.hhhh', '....HHHH', '....ll..', '....ll..', '...lll..'] },
  bat: { fly: 1, pal: { w: '#5b4a86', W: '#7d6ab0', b: '#3d3160', f: '#f3efe0', r: '#ff5a4a' }, rows: [
    '..w.........', '.ww......b..', '.wwW.....bb.', 'wwwWw....bbb', 'wwwWwww.bbbb', 'w.wWwwwwbrbb', '..w.wwwwbrbb', '......wwbbbb', '.........bfb', '..........b.'], rows2: [
    '............', '.........b..', '.........bb.', '.........bbb', '....wwwwbbbb', '..wwWWwwbrbb', '.wwWwwWwbrbb', '.wWw.wwWbbbb', 'wWw....w.bfb', 'ww........b.', 'w...........'] },
  golem: { legs: 4, pal: { s: '#8b8a94', S: '#5f5c6c', L: '#b3b2b8', c: '#5fe0d8', m: '#5d8a4c' }, rows: [
    '......LLLLL', '.....Lsssss', '.....sSSSss', '.....sccSss', '.....sccsss', '.....SsssSS', '..LLLSSssss', '.LsssmSssss', 'LssmmssssSc', 'ssSsssssScc', 'sSS.ssssSSc', 'ss..sSsssss', 'ss..ssSSsss', 'Lss.sssssSs', 'ssS.SSsssss', 'SSS..SSSSSS', '.....sss...', '.....sss...', '....LsSS...', '....SSSS...'] },
  mage: { fly: 1, pal: { v: '#5a3d9e', V: '#3b2670', l: '#8263cf', k: '#120b20', e: '#ff6ae0', g: '#e8b84a', h: '#c8b8e0' }, rows: [
    '.......l', '......lv', '.....lvv', '.....lvV', '....lvvv', '..lvvvvv', '.VVVVVVV', '...kkkkk', '...kkekk', '...kkekk', '..lvkkkk', '..lvvVkk', '.lvvvvgg', '.hhVvvvg', '..lvVvvV', '..lvVvvV', '..lvvVvv', '.lvVvvVv', '.V.V.VV.'] },
  wisp: { fly: 1, pal: { a: '#e8502e', b: '#ff9a3c', c: '#ffe58a', e: '#4a1420' }, rows: [
    '......a.', '.a...aa.', '.....aba', '..a.abba', '...abbbb', '..aabbbb', '..abbccc', '.abbcecc', '.abccecc', '.abbcccc', '..abbccc', '...aabbb', '.....aaa'] },
};
ART.wispIce = { ...ART.wisp, pal: { a: '#3f86d8', b: '#7fcdf5', c: '#e6fbff', e: '#1c2f5e' } };
ART.wispBolt = { ...ART.wisp, pal: { a: '#c98a1c', b: '#ffd83c', c: '#fffbd0', e: '#4a3412' } };

function bakeRows(rows, pal, liftSide = 0, legs = 0) {
  const hw = rows[0].length, p = new Px(hw * 2 + 2, rows.length + 3);
  rows.forEach((r, y) => {
    for (let x = 0; x < hw * 2; x++) {
      const ch = x < hw ? r[x] : r[hw * 2 - 1 - x]; if (!ch || ch === '.') continue;
      const lift = liftSide && y >= rows.length - legs && (x < hw) === (liftSide < 0) ? 1 : 0;
      p.set(x + 1, y + 2 - lift, pal[ch]);
    }
  });
  return p.outline().canvas();
}
const SPR = {};
function bakeEnemies() {
  for (const [k, a] of Object.entries(ART)) {
    if (a.rows2) SPR[k] = [bakeRows(a.rows, a.pal), bakeRows(a.rows2, a.pal)];
    else if (a.legs) SPR[k] = [bakeRows(a.rows, a.pal, -1, a.legs), bakeRows(a.rows, a.pal, 1, a.legs)];
    else SPR[k] = [bakeRows(a.rows, a.pal)];
  }
}

/* ---------- Boss art ---------- */
const R_RED = ['#6e1d3c', '#9a2a44', '#c93a4a', '#e2574f', '#f58a72'], R_CREAM = ['#9a7255', '#c39a72', '#e3c092', '#f5dfb8'],
  R_PURP = ['#2a1b44', '#40296a', '#5d3f92', '#7f5cb8', '#a784dc'], R_STONE = ['#3a3a4c', '#565668', '#767686', '#9998a4', '#c0bfc6'],
  R_ARMOR = ['#1c1a30', '#2f2c4c', '#4a4670', '#6f6a9c', '#a29cce'], R_GOLD = ['#8a5a1c', '#c98a2c', '#ffd35a', '#fff0a8'],
  R_CORE = ['#3a0d2e', '#6b1645', '#a8235a', '#e04468', '#ff8a7a'];
function bakeBosses() {
  const eyes = (p, x1, x2, y, c, w = 3, h = 3) => { p.rect(x1, y, w, h, '#1a0f1e'); p.rect(x2, y, w, h, '#1a0f1e'); p.rect(x1 + 1, y + 1, w - 2, h - 1, c); p.rect(x2 + 1, y + 1, w - 2, h - 1, c); };
  SPR.overlord = [0, 1].map(f => {
    const p = new Px(52, 50);
    p.ell(17, 45 - f, 6, 4, R_CREAM); p.ell(35, 45 - (1 - f), 6, 4, R_CREAM);
    p.ell(26, 34, 14, 14, R_CREAM);
    p.ell(26, 24, 25, 19, R_RED, { top: .18 }); p.ell(26, 25.5, 25, 5, ['#6e1d3c', '#7d2340'], { bottom: .1 });
    for (const [x, y, r] of [[26, 11, 5], [12, 18, 4], [40, 18, 4], [5, 24, 2], [47, 24, 2], [19, 22, 2], [34, 23, 2]]) p.ell(x, y, r, r * .8, ['#e3c092', '#fff0dc', '#ffffff']);
    p.rect(19, 4, 14, 3, '#c98a2c'); for (const x of [19, 25, 31]) { p.rect(x, 0, 2, 5, '#ffd35a'); p.set(x, 0, '#fff0a8'); } p.rect(20, 5, 12, 1, '#fff0a8');
    eyes(p, 17, 31, 32, '#ffb43c', 4, 4); p.line(15, 29, 20, 31, '#7a3b3b', 2); p.line(35, 29, 30, 31, '#7a3b3b', 2);
    p.rect(20, 39, 12, 4, '#3a1420'); for (const x of [21, 25, 29]) p.rect(x, 39, 2, 2, '#fff'); 
    return p.outline().canvas();
  });
  SPR.queen = [0, 1].map(f => {
    const p = new Px(72, 52), leg = '#40296a', lh = '#7f5cb8';
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const bx = 36 + s * 7, by = 30 + i * 2, up = (i + f) % 2 ? 3 : 0, kx = 36 + s * (18 + i * 3), ky = 12 + i * 8 - up, ex = 36 + s * (27 + i * 2), ey = 26 + i * 8 - up;
      p.line(bx, by, kx, ky, leg, 2); p.line(kx, ky, ex, ey, leg, 2); p.rect(kx, ky, 2, 2, lh);
    }
    p.ell(36, 17, 16, 15, R_PURP); p.ell(36, 13, 4, 5, ['#8ac42c', '#c8f05a']); p.ell(36, 22, 6, 3, ['#8ac42c', '#c8f05a']);
    p.ell(36, 35, 11, 10, R_PURP);
    p.rect(30, 25, 12, 2, '#c98a2c'); for (const x of [30, 35, 40]) p.rect(x, 21, 2, 4, '#ffd35a');
    for (const [x, y, w] of [[29, 33, 3], [40, 33, 3], [33, 31, 2], [37, 31, 2], [33, 36, 2], [37, 36, 2]]) { p.rect(x, y, w, w, '#ff3a58'); p.set(x, y, '#ffd0d0'); }
    p.line(32, 42, 33, 47, '#f3efe0', 2); p.line(39, 42, 38, 47, '#f3efe0', 2);
    return p.outline().canvas();
  });
  SPR.ancient = [0, 1].map(f => {
    const p = new Px(64, 60), c = '#5fe0d8';
    p.box(17, 46 - f, 11, 12 + f, R_STONE); p.box(36, 46 - (1 - f), 11, 12 + (1 - f), R_STONE);
    p.ell(9, 25, 9, 9, R_STONE); p.ell(55, 25, 9, 9, R_STONE);
    p.box(3, 31 + f, 10, 9, R_STONE); p.box(51, 31 + 1 - f, 10, 9, R_STONE);
    p.box(0, 38 + f, 15, 13, R_STONE); p.box(49, 38 + 1 - f, 15, 13, R_STONE);
    p.ell(32, 32, 20, 18, R_STONE); p.box(21, 4, 22, 17, R_STONE);
    p.rect(21, 4, 22, 2, '#5d8a4c'); p.rect(4, 17, 10, 2, '#5d8a4c'); p.rect(51, 17, 7, 2, '#5d8a4c'); p.rect(24, 6, 3, 2, '#7fb05c');
    p.rect(24, 11, 6, 4, '#1a1a2a'); p.rect(34, 11, 6, 4, '#1a1a2a'); p.rect(26, 12, 3, 2, c); p.rect(35, 12, 3, 2, c);
    p.ell(32, 32, 6, 6, ['#1d6a74', '#33a8a8', c, '#d8fffa']);
    for (const [a, b, d, e] of [[26, 30, 18, 25], [38, 30, 46, 26], [28, 38, 22, 45], [36, 38, 41, 44], [32, 26, 32, 21]]) p.line(a, b, d, e, '#33a8a8');
    return p.outline().canvas();
  });
  SPR.guardian = [0, 1].map(f => {
    const p = new Px(56, 58);
    for (let y = 22; y < 56; y++) { const w = 9 + (y - 22) * .36 + Math.sin(y * .7 + f * 2.5) * 1.3; for (let x = -w; x <= w; x++) p.set(28 + x, y, ['#2b1238', '#43194f', '#5d2466'][Math.abs(x) < w * .3 ? 0 : (x < 0 ? 2 : 1)]); }
    for (let i = 0; i < 5; i++) p.rect(12 + i * 7 + f, 53, 3, 3, null);
    p.ell(28, 30, 11, 12, R_ARMOR); p.ell(13, 24, 8, 7, R_ARMOR); p.ell(43, 24, 8, 7, R_ARMOR);
    p.line(8, 18, 4, 11, '#a29cce', 2); p.line(47, 18, 51, 11, '#a29cce', 2);
    p.ell(28, 13, 9, 10, R_ARMOR); p.line(21, 7, 14, 1, '#ffd35a', 2); p.line(34, 7, 41, 1, '#ffd35a', 2);
    p.rect(21, 12, 14, 4, '#0d0818'); p.rect(23, 13, 3, 2, '#ff4ad0'); p.rect(30, 13, 3, 2, '#ff4ad0'); p.rect(27, 14, 2, 8, '#0d0818');
    p.rect(26, 27, 4, 4, '#ff4ad0'); p.rect(27, 25, 2, 8, '#ff4ad0'); p.rect(24, 28, 8, 2, '#ff4ad0'); p.rect(27, 28, 2, 2, '#fff');
    p.box(5, 31 + f, 7, 8, R_ARMOR); p.box(44, 32 - f, 7, 8, R_ARMOR);
    return p.outline().canvas();
  });
  SPR.core = [0].map(() => {
    const p = new Px(64, 64);
    p.ell(32, 32, 24, 24, R_CORE);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; p.line(32 + Math.cos(a) * 17, 32 + Math.sin(a) * 17, 32 + Math.cos(a + .25) * 23, 32 + Math.sin(a + .25) * 23, i % 2 ? '#ffb07a' : '#3a0d2e', i % 3 ? 1 : 2); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; for (let k = 0; k < 8; k++) { const r = 23 + k, w = 3 - k * .4; for (let j = -w; j <= w; j++) p.set(32 + Math.cos(a) * r - Math.sin(a) * j, 32 + Math.sin(a) * r + Math.cos(a) * j, k > 5 ? '#ffb07a' : k > 2 ? '#6b1645' : '#3a0d2e'); } }
    p.ell(32, 32, 13, 11, ['#c9b8a8', '#f3e8dc', '#ffffff']);
    return p.outline().canvas();
  });
}

/* ---------- Slimes ---------- */
const SLIME_PAL = { // outline, dark, mid, light, highlight, core
  none: ['#123a2c', '#2a8a4c', '#46c45e', '#86ea78', '#eaffd8', '#b6ffa0'],
  fire: ['#4a1220', '#b8322a', '#f0602c', '#ffa040', '#fff0b0', '#ffd860'],
  ice: ['#17305e', '#3a7ac8', '#66b8f0', '#a8e6ff', '#ffffff', '#dffaff'],
  poison: ['#2a1244', '#6a2f9c', '#9a4fd0', '#c98af0', '#fbe4ff', '#c4f04a'],
  thunder: ['#4a2f10', '#c08a1c', '#f5c52c', '#ffe96a', '#ffffff', '#fffbc8'],
  stone: ['#26263a', '#5c6078', '#858aa0', '#b4b9c8', '#f3f6ff', '#d0d8e8'],
  swift: ['#123c48', '#1f8a98', '#36c4c4', '#7ef0e0', '#efffff', '#c0fff0'],
  royal: ['#4a2408', '#b8741c', '#eab02c', '#ffdc62', '#fffbe0', '#fff0a0'],
};
const SLIME_SIZE = { 1: [15, 12], 2: [19, 15], 3: [21, 17], 4: [25, 20], 5: [30, 24] };
const slimeCache = new Map();
/* expr: 0 normal, 1 blink, 2 hurt, 3 angry, 4 dead, 5 happy */
function slimeCanvas(pal, el, stage, w, h, lx, ly, expr, f) {
  const key = [pal, el, stage, w, h, lx, ly, expr, f].join();
  let c = slimeCache.get(key); if (c) return c;
  if (slimeCache.size > 900) slimeCache.clear();
  const PX = 10, PT = 18, p = new Px(w + PX * 2, h + PT + 3), C = SLIME_PAL[pal], cx = PX + w / 2, big = stage >= 4;
  // body
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (x + .5 - w / 2) / (w / 2), ny = (y + .5) / h, k = .64;
    const q = ny < k ? Math.pow(Math.abs(nx), 2.1) + Math.pow((k - ny) / k, 2.1) : Math.pow(Math.abs(nx), 2.8) + Math.pow((ny - k) / (1 - k), 3.4);
    if (q > 1) continue;
    let s = 2; const d = ((x + y) & 1) * .08;
    if (ny > .84 + d || nx > .74 - d) s = 1;
    else if (Math.hypot(nx + .32, (ny - .3) * 1.5) < .5 + d) s = 3;
    if (Math.hypot(nx * .9, (ny - .74) * 2.4) < .42 - d && s === 2) s = 5 > 4 && stage > 1 ? 5 : 3;
    if (Math.hypot((nx + .42) * 1.1, (ny - .2) * 1.9) < .17) s = 4;
    p.set(PX + x, PT + y, C[s]);
  }
  // element features on the body
  if (el === 'poison') for (const [ax, ay, r] of [[-.55, .55, 1], [.5, .4, 1], [.15, .85, 1], [-.2, .12, 1]]) p.rect(cx + ax * w / 2, PT + ay * h, r + (big ? 1 : 0), r + 1, '#c4f04a');
  if (stage === 5) { for (const s of [-1, 1]) { const x = Math.round(cx + s * w * .36); p.rect(x, PT + h * .5, 1, 5, C[4]); p.rect(x - s, PT + h * .5 + 2, 3 * 1, 1, C[4]); } }
  // face
  const ex = Math.round(w * .17), eh = stage >= 3 ? 4 : 3, fx = Math.round(cx - .5 + lx * w * .07), fy = Math.round(PT + h * .46 + ly * 1.2), dark = '#1a1424';
  for (const s of [-1, 1]) {
    const x = fx + s * ex - (s < 0 ? 1 : 0);
    if (expr === 1) p.rect(x, fy + 2, 2, 1, dark);
    else if (expr === 2) { p.set(x + (s < 0 ? 0 : 1), fy, dark); p.set(x + (s < 0 ? 1 : 0), fy + 1, dark); p.set(x + (s < 0 ? 0 : 1), fy + 2, dark); }
    else if (expr === 4) { p.set(x - (s < 0 ? 1 : 0), fy, dark); p.set(x + 1, fy, dark); p.set(x, fy + 1, dark); p.set(x - (s < 0 ? 1 : 0), fy + 2, dark); p.set(x + 1, fy + 2, dark); }
    else if (expr === 5) { p.rect(x, fy, 2, 1, dark); p.set(x - 1, fy + 1, dark); p.set(x + 2, fy + 1, dark); }
    else {
      p.rect(x, fy, 2, eh, stage === 5 ? '#fff' : dark); p.set(x, fy, stage === 5 ? C[5] : '#fff');
      if (stage === 5) p.rect(x, fy + eh - 1, 2, 1, C[0]);
      if (expr === 3) { p.set(x + (s < 0 ? 1 : 0), fy - 1, C[0]); p.set(x + (s < 0 ? 2 : -1), fy, C[0]); p.set(x + (s < 0 ? 0 : 1), fy - 2, C[0]); }
    }
  }
  if (expr === 2 || expr === 3) p.rect(fx - 1, fy + eh, 2, 2, dark); else if (expr !== 4) { p.rect(fx - 1, fy + eh, 2, 1, dark); if (stage >= 2) { p.set(fx - 2, fy + eh - 1, dark); p.set(fx + 1, fy + eh - 1, dark); } }
  if (stage <= 2) for (const s of [-1, 1]) for (const i of [0, 1]) { const x = fx + s * (ex + 2) - (s < 0 ? 1 : 0) + i; if (p.get(x, fy + eh) && p.get(x + s, fy + eh)) p.set(x, fy + eh, pal === 'none' ? '#f79a9a' : C[3]); }
  p.outline(C[0]);
  // crests, drawn after the outline so they glow
  const top = PT + 1;
  if (el === 'fire') {
    const n = Math.round(w * .3);
    for (let i = -n; i <= n; i++) {
      const H = (1 - Math.abs(i) / (n + 1)) * (big ? 12 : 8) * (.65 + .5 * Math.abs(Math.sin(i * 1.7 + f * 1.57 + Math.sin(i))));
      const base = top + Math.round(Math.pow(Math.abs(i) / (w / 2), 2) * h * .4);
      for (let y = 0; y < H; y++) p.set(cx + i, base - y, y < H * .35 ? '#fff0a0' : y < H * .7 ? '#ffb03c' : '#f0502c');
    }
  } else if (el === 'ice') {
    const sp = big ? [[-.5, 6, -2], [-.25, 9, -1], [0, 13, 0], [.25, 9, 1], [.5, 6, 2]] : [[-.3, 6, -1], [0, 9, 0], [.3, 6, 1]];
    for (const [ax, H, lean] of sp) { const bx = cx + ax * w * .8, by = top + 2 + ax * ax * h * .6; for (let y = 0; y < H; y++) { const ww = Math.round((1 - y / H) * 2); for (let i = -ww; i <= ww; i++) p.set(bx + i + lean * y / 4, by - y, i < 0 ? '#ffffff' : i === 0 ? '#c8f2ff' : '#6aaef0'); } }
  } else if (el === 'poison') {
    const n = big ? 4 : 3;
    for (let i = 0; i < n; i++) { const bx = cx + (i - (n - 1) / 2) * w * .24, by = top - 2 - ((f + i * 2) % 4) * 2, r = 2 + (i % 2); p.ell(bx, by, r, r, ['#8ab82c', '#c4f04a', '#f0ffb0']); }
  } else if (el === 'thunder') {
    for (const s of big ? [-1, 0, 1] : [-1, 1]) { const x = cx + s * w * .22, H = big ? 4 : 3; let px = x, py = top + 2; for (let k = 0; k < H; k++) { const nx = x + s * (k + 1) * 1.5 + (k % 2 ? -2 : 2), ny = py - 3; p.line(px, py, nx, ny, k % 2 === f % 2 ? '#fff' : '#ffe96a', k < 2 ? 2 : 1); px = nx; py = ny; } }
  }
  if (stage === 5 || pal === 'royal') { const cw = Math.round(w * .32), y = top - (el === 'fire' || el === 'ice' ? 1 : 2); p.rect(cx - cw / 2, y, cw, 2, '#c98a2c'); for (let i = 0; i < 3; i++) { p.rect(cx - cw / 2 + i * (cw - 1) / 2, y - 3, 1, 3, '#ffd35a'); } p.set(cx - cw / 2, y, '#fff0a8'); }
  c = p.canvas(); c.px = PX; c.pt = PT;
  slimeCache.set(key, c);
  return c;
}
/* Draw a slime with its feet at (x, y). squash > 0 is flat, < 0 is stretched. */
function drawSlime(g, x, y, o) {
  const [bw, bh] = SLIME_SIZE[o.stage || 1], sq = clamp(o.squash || 0, -.45, .5);
  const w = Math.round(bw * (1 + sq * .6)) | 0, h = Math.max(6, Math.round(bh * (1 - sq * .8)));
  const c = slimeCanvas(o.pal || (o.el && o.el !== 'none' ? o.el : 'none'), o.el || 'none', o.stage || 1, w, h, Math.round(o.lx || 0), Math.round(o.ly || 0), o.expr || 0, Math.floor((o.t || 0) * 8) % 4);
  const s = o.scale || 1, img = o.flash ? silhouette(c, o.flash) : c;
  g.drawImage(img, Math.round(x - (c.px + w / 2) * s), Math.round(y - (c.pt + h) * s), c.width * s, c.height * s);
}

/* ---------- Icons ---------- */
const ICON_ART = {
  sword: ['.......xo', '......xox', '.....xox.', '....xox..', 'd..xox...', '.dxox....', '..dx.....', '.d.dd....', 'd........'],
  shield: ['.xxxxxxx.', 'xooxxxxxd', 'xoxxxxxxd', 'xoxxxxxxd', 'xxxxxxxxd', '.xxxxxxd.', '.xxxxxxd.', '..xxxxd..', '...xdd...'],
  heart: ['.xx...xx.', 'xooxxxxxx', 'xoxxxxxxx', 'xxxxxxxxx', 'xxxxxxxxd', '.xxxxxxd.', '..xxxxd..', '...xxd...', '....d....'],
  boot: ['...xxx...', '...xox...', '...xox...', '...xox...', '...xxxx..', '..xxxxxx.', '.xxoxxxxx', 'xxxxxxxxx', 'ddddddddd'],
  flame: ['....x....', '...xx....', '...xxx.x.', '.x.xxxxx.', '.xxxoxxx.', 'xxxoooxxx', 'xxoooooxx', '.xxoooxx.', '..ddxdd..'],
  snow: ['....x....', '.x..o..x.', '..x.x.x..', '...xox...', 'xoxoooxox', '...xox...', '..x.x.x..', '.x..o..x.', '....x....'],
  drop: ['....x....', '....x....', '...xxx...', '..xoxxx..', '.xoxxxxx.', '.xoxxxxxd', '.xxxxxxxd', '..xxxxxd.', '...xddd..'],
  bolt: ['....xxxx.', '...xoxx..', '...xox...', '..xoxxx..', '..xoooxx.', '....xox..', '...xox...', '...xx....', '..xx.....'],
  star: ['....x....', '....x....', '...xox...', 'xxxoooxxx', '.xxoooxx.', '..xoxox..', '..xx.xx..', '.xx...xx.', '.x.....x.'],
  coin: ['..xxxxx..', '.xoooxxd.', 'xooxxxxxd', 'xoxxdxxxd', 'xoxxdxxxd', 'xoxxdxxxd', 'xxxxxxxxd', '.xxxxxdd.', '..ddddd..'],
  gem: ['.........', '..xxxxx..', '.xoooxxx.', 'xoooxxxxd', '.xoxxxxd.', '..xxxxd..', '...xxd...', '....d....', '.........'],
  crystal: ['....x....', '...xox...', '..xooxx..', '..xoxxd..', '..xoxxd..', '..xoxxd..', '..xxxxd..', '...xxd...', '....d....'],
  potion: ['...ddd...', '...d.d...', '...o.d...', '..o...d..', '.oxxxxxd.', '.oxoxxxd.', '.oxxxxxd.', '.oxxxxxd.', '..ddddd..'],
  crown: ['.........', 'x...x...x', 'x..xox..x', 'xx.xox.xx', 'xoxxoxxxx', 'xoooooxxx', 'xxxxxxxxx', 'ddddddddd', '.........'],
  skull: ['..xxxxx..', '.xoooxxx.', 'xooxxxxxx', 'xddxxxddx', 'xddxxxddx', 'xxxxdxxxx', '.xxxxxxx.', '..xdxdx..', '..xdxdx..'],
  eye: ['.........', '...xxx...', '.xxoooxx.', 'xoodddoox', 'xooddooox', 'xoodddoox', '.xxoooxx.', '...xxx...', '.........'],
  slam: ['...xxx...', '..xoxxx..', '..xxxxx..', '...xxx...', '.........', '....x....', 'o.x.x.x.o', '.x.xxx.x.', 'ddddddddd'],
  splash: ['x...x...x', '.o..x..o.', '..x...x..', '...xxx...', 'xx.xox.xx', '...xxx...', '..x...x..', '.o..x..o.', 'x...x...x'],
  trap: ['.........', '..xxxxx..', '.xxoxxxx.', 'xxooxxoxx', 'xxxxxxoxx', 'xxoxxxxxx', '.xxxxxxd.', '..x.xx.d.', '..x..x...'],
  mouth: ['.xxxxxxx.', 'xxxxxxxxx', 'xo.o.o.ox', 'x.......x', 'x..ddd..x', 'xo.ddd.ox', 'xxo.o.oxx', '.xxxxxxx.', '.........'],
  bounce: ['.........', '.....xxx.', '...xxxoox', '.d.xxxxxx', '...xxxxxx', 'd...xxxx.', '..d......', '.d.d.....', 'd...d....'],
  meteor: ['x........', '.x..x....', '.xx..x...', '..xxxx...', '...xxxxx.', '...xxooox', '...xoooox', '....xoood', '.....xdd.'],
  up: ['....x....', '...xox...', '..xooxx..', '.xxxoxxx.', '...xox...', '...xox...', '...xox...', '...xxx...', '...ddd...'],
  dna: ['xx.....oo', '.xx...oo.', '..xxooo..', '...ooxx..', '..oo.xx..', '.oo...xx.', '.oo...xx.', '..oo.xx..', '...ooxx..'],
  lock: ['...xxx...', '..x...x..', '..x...x..', '.xxxxxxx.', '.xooxxxx.', '.xxxdxxx.', '.xxxdxxx.', '.xxxxxxx.', '.ddddddd.'],
};
const iconCache = {};
const mixHex = (a, b, t) => { const n = [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), t))); return '#' + n.map(v => v.toString(16).padStart(2, '0')).join(''); };
function iconCanvas(name, color) {
  const k = name + color; if (iconCache[k]) return iconCache[k];
  const p = new Px(11, 11), pal = { x: color, o: mixHex(color, '#ffffff', .6), d: mixHex(color, '#1a1030', .55) };
  (ICON_ART[name] || ICON_ART.star).forEach((r, y) => { for (let x = 0; x < 9; x++) if (pal[r[x]]) p.set(x + 1, y + 1, pal[r[x]]); });
  return iconCache[k] = p.outline().canvas();
}
const iconURLs = {};
const iconHTML = (name, color, cls = '') => { const k = name + color; const u = iconURLs[k] || (iconURLs[k] = iconCanvas(name, color).toDataURL()); return `<img class="px ic ${cls}" src="${u}" alt="">`; };

/* ---------- Tilesets, one per floor ---------- */
function buildTileset(b) {
  const T = { floor: [], face: [], top: [], pit: [], decal: [] };
  for (let v = 0; v < 6; v++) {
    const p = new Px(16, 16); p.rect(0, 0, 16, 16, b.floor[1]);
    if (b.stone) { // flagstones
      p.rect(0, 0, 16, 1, b.floor[0]); p.rect(0, 0, 1, 16, b.floor[0]); if (v % 2) p.rect(0, 8, 16, 1, b.floor[0]); if (v % 3 === 1) p.rect(8, v % 2 ? 8 : 0, 1, 8, b.floor[0]);
      p.rect(1, 1, 15, 1, b.floor[2]);
    }
    for (let i = 0; i < 9 + v; i++) { const x = randInt(1, 14), y = randInt(2, 14); p.rect(x, y, randInt(1, 2), 1, chance(.5) ? b.floor[0] : b.floor[2]); }
    if (v === 4) { p.line(3, 4, 7, 8, b.floor[0]); p.line(7, 8, 6, 12, b.floor[0]); }
    if (v === 5) for (let i = 0; i < 5; i++) p.set(randInt(2, 13), randInt(2, 13), b.accent);
    T.floor.push(p.canvas());
  }
  for (let v = 0; v < 4; v++) {
    const p = new Px(16, 16);
    for (let row = 0; row < 3; row++) for (let i = -1; i < 3; i++) {
      const x = i * 8 + (row % 2) * 4, y = 4 + row * 4, c = b.wall[1 + ((i + row + v) & 1)];
      p.rect(x, y, 8, 4, b.wall[0]); p.rect(x, y, 7, 3, c); p.rect(x, y, 7, 1, b.wall[3]);
    }
    p.rect(0, 0, 16, 4, b.top[1]); p.rect(0, 3, 16, 1, b.top[2]); p.rect(0, 4, 16, 1, b.wall[0]);
    if (v === 1) for (let i = 0; i < 4; i++) p.rect(randInt(0, 14), 4, 1, randInt(2, 6), b.accent);
    if (v === 3) { p.line(4, 6, 8, 10, b.wall[0]); p.line(8, 10, 6, 14, b.wall[0]); }
    T.face.push(p.canvas());
  }
  const crack = new Px(16, 16); crack.line(3, 4, 8, 9, '#0c0814', 2); crack.line(8, 9, 5, 15, '#0c0814'); crack.line(8, 9, 13, 12, '#0c0814'); crack.line(8, 9, 12, 5, '#0c0814'); T.crack = crack.canvas();
  for (let v = 0; v < 2; v++) { const p = new Px(16, 16); p.rect(0, 0, 16, 16, b.top[0]); for (let i = 0; i < 5; i++) p.rect(randInt(0, 14), randInt(0, 15), 2, 1, b.top[1]); T.top.push(p.canvas()); }
  for (let f = 0; f < 4; f++) { const p = new Px(16, 16); p.rect(0, 0, 16, 16, b.pit[0]); for (let i = 0; i < 6; i++) { const y = (i * 7 + 2) % 16, x = (i * 5 + f * 2) % 16; p.rect(x, y, 3, 1, b.pit[1]); p.set((x + 1) % 16, y, b.pit[2]); } T.pit.push(p.canvas()); }
  { // pillar
    const p = new Px(18, 28); p.box(1, 8, 16, 19, [b.wall[0], b.wall[1], b.wall[2], b.wall[3]]); p.ell(9, 8, 8, 5, [b.wall[1], b.wall[2], b.wall[3], b.wall[3]]); p.rect(1, 21, 16, 2, b.wall[0]); p.rect(2, 14, 14, 1, b.wall[0]); p.rect(4, 10, 1, 10, b.wall[3]);
    if (b.pillarGlow) { p.rect(7, 13, 4, 5, b.accent); p.rect(8, 14, 2, 3, '#fff'); }
    T.pillar = p.outline('#0c0814').canvas();
  }
  const D = [];
  const bones = new Px(14, 9); bones.line(1, 6, 8, 3, '#b8b0a0', 2); bones.ell(10, 5, 3, 3, ['#a9a08e', '#e9e4d0']); bones.set(9, 5, '#251a2e'); bones.set(11, 5, '#251a2e'); D.push(bones.outline(b.floor[0]).canvas());
  const rocks = new Px(14, 8); rocks.ell(4, 5, 3, 2, [b.wall[1], b.wall[2], b.wall[3]]); rocks.ell(10, 4, 3, 3, [b.wall[1], b.wall[2], b.wall[3]]); D.push(rocks.outline(b.floor[0]).canvas());
  if (b.decor === 'shroom') for (const c of [['#3a8a9a', '#5fd8d0', '#c8fff0'], ['#9a2a6a', '#e05a9a', '#ffc0e0']]) { const p = new Px(16, 14); for (const [x, y, r] of [[5, 6, 4], [12, 8, 3]]) { p.rect(x - 1, y, 2, 6, '#d8c8a8'); p.ell(x, y, r, r * .8, c, { top: .3 }); } D.push(p.outline(b.floor[0]).canvas()); }
  if (b.decor === 'web') { const p = new Px(20, 20); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.line(10, 10, 10 + Math.cos(a) * 9, 10 + Math.sin(a) * 9, '#8a86a0'); } for (const r of [4, 8]) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, n = (i + 1) / 8 * TAU; p.line(10 + Math.cos(a) * r, 10 + Math.sin(a) * r, 10 + Math.cos(n) * r, 10 + Math.sin(n) * r, '#6a6682'); } D.push(p.canvas(), p.canvas()); const e = new Px(12, 12); e.ell(6, 7, 4, 5, ['#8a86a0', '#c8c4d8', '#f0eef8']); D.push(e.outline(b.floor[0]).canvas()); }
  if (b.decor === 'rune') { const p = new Px(20, 20); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; p.set(10 + Math.cos(a) * 8, 10 + Math.sin(a) * 8, b.accent); } p.line(10, 5, 14, 13, b.accent); p.line(14, 13, 5, 9, b.accent); p.line(10, 5, 6, 13, b.accent); D.push(p.canvas(), p.canvas()); }
  if (b.decor === 'vein') for (let k = 0; k < 2; k++) { const p = new Px(22, 18); let x = 11, y = 9; for (let i = 0; i < 26; i++) { p.rect(x, y, 2, 1, i % 5 ? b.accent : '#ffb0c0'); x = clamp(x + randInt(-2, 2), 1, 19); y = clamp(y + randInt(-1, 1), 1, 16); } D.push(p.canvas()); }
  if (b.decor === 'ice') for (const h of [10, 7]) { const p = new Px(16, 14); for (const [x, k] of [[3, h - 4], [7, h], [11, h - 3]]) { p.rect(x, 13 - k, 3, k, '#7fcdf5'); p.rect(x, 13 - k, 1, k, '#e6fbff'); p.set(x + 1, 12 - k, '#ffffff'); } D.push(p.outline(b.floor[0]).canvas()); }
  T.decal = D;
  return T;
}
const OBJ = {};
function bakeObjects() {
  const wood = ['#4c2a1c', '#7a4526', '#a5672f', '#cf9145'];
  const chest = (open, ramp, trim) => { const p = new Px(22, 20); p.box(1, 9, 20, 10, ramp); if (open) { p.rect(3, 6, 16, 4, '#150f22'); p.rect(4, 7, 14, 2, '#ffd35a'); p.box(1, 1, 20, 6, ramp); } else p.box(1, 4, 20, 7, ramp); p.rect(1, open ? 10 : 10, 20, 1, trim); p.rect(4, open ? 11 : 4, 2, open ? 8 : 15, trim); p.rect(16, open ? 11 : 4, 2, open ? 8 : 15, trim); if (!open) { p.rect(9, 9, 4, 4, '#fff0a8'); p.rect(10, 11, 2, 1, '#4c2a1c'); } return p.outline().canvas(); };
  OBJ.chest = chest(false, wood, '#e0a83c'); OBJ.chestOpen = chest(true, wood, '#e0a83c');
  OBJ.rareChest = chest(false, ['#2a1b54', '#4a2f8c', '#7048c0', '#a57cf0'], '#ffd35a'); OBJ.rareChestOpen = chest(true, ['#2a1b54', '#4a2f8c', '#7048c0', '#a57cf0'], '#ffd35a');
  const pot = new Px(13, 14); pot.ell(6.5, 8.5, 5, 5, ['#6a3424', '#98502e', '#c47640', '#e8a868']); pot.rect(4, 2, 5, 2, '#c47640'); pot.rect(3, 1, 7, 1, '#e8a868'); pot.rect(2, 8, 9, 1, '#6a3424'); OBJ.pot = pot.outline().canvas();
  const fountain = on => { const p = new Px(36, 32); p.ell(18, 22, 17, 9, R_STONE); p.ell(18, 20, 13, 6, on ? ['#c83a5e', '#ff6a7e', '#ff9aa0'] : ['#3a3a4c', '#4a4a5c']); p.box(15, 6, 6, 15, R_STONE); p.ell(18, 6, 7, 4, R_STONE); if (on) { p.ell(18, 5, 5, 2, ['#ff6a7e', '#ffc0c8']); p.rect(12, 8, 1, 10, '#ff9aa0'); p.rect(23, 8, 1, 10, '#ff9aa0'); } return p.outline().canvas(); };
  OBJ.fountain = fountain(true); OBJ.fountainOff = fountain(false);
  const altar = on => { const p = new Px(28, 26); p.box(2, 16, 24, 9, R_STONE); p.box(6, 8, 16, 10, R_STONE); p.rect(11, 11, 6, 4, on ? '#ff5a4a' : '#3a3a4c'); p.line(8, 2, 20, 8, '#a29cce', 2); p.line(20, 2, 8, 8, '#a29cce', 2); return p.outline().canvas(); };
  OBJ.altar = altar(true); OBJ.altarOff = altar(false);
  const shrine = on => { const p = new Px(22, 32); p.box(2, 24, 18, 7, R_PURP); p.box(6, 12, 10, 14, R_PURP); p.ell(11, 8, 6, 7, on ? ['#8a2ac0', '#d060f0', '#ffd0ff'] : ['#33304a', '#4a4668']); if (on) p.rect(10, 6, 2, 4, '#fff'); return p.outline().canvas(); };
  OBJ.shrine = shrine(true); OBJ.shrineOff = shrine(false);
  const m = new Px(48, 40); m.box(0, 26, 48, 13, wood); m.rect(0, 26, 48, 2, '#e8c070'); m.ell(24, 18, 12, 11, ['#2f4a6a', '#3f6a94', '#5a92bc', '#8ac4e0']); m.ell(24, 8, 9, 6, ['#6a2a3a', '#9a3c48', '#c8584e']); m.rect(13, 11, 22, 2, '#6a2a3a'); m.rect(19, 15, 2, 3, '#1a1424'); m.rect(27, 15, 2, 3, '#1a1424'); m.rect(22, 20, 4, 1, '#1a1424'); m.ell(7, 23, 3, 4, ['#c83a4a', '#ff7a7a']); m.ell(40, 23, 3, 4, ['#3a7ac8', '#a8e6ff']); m.rect(32, 23, 4, 3, '#ffd35a'); OBJ.merchant = m.outline().canvas();
  const gate = on => { const p = new Px(40, 44); p.box(2, 6, 8, 37, R_ARMOR); p.box(30, 6, 8, 37, R_ARMOR); p.box(0, 1, 40, 8, R_ARMOR); p.rect(10, 9, 20, 34, on ? '#7a2c10' : '#1a1430'); if (on) for (let i = 0; i < 60; i++) { const a = i * .5, r = i / 60 * 13; p.rect(20 + Math.cos(a) * r * .7, 26 + Math.sin(a) * r * 1.2, 2, 2, i % 3 ? '#ff8a3c' : '#ffe58a'); } p.rect(17, 3, 6, 4, on ? '#ffd35a' : '#4a4670'); return p.outline().canvas(); };
  OBJ.raidgate = gate(true); OBJ.raidgateOff = gate(false);
  const torch = [0, 1, 2].map(f => { const p = new Px(9, 16); p.rect(3, 8, 3, 6, '#7a4526'); p.rect(2, 7, 5, 2, '#5c5866'); p.ell(4.5, 4.5 - f % 2 * .5, 2.4, 4 - (f === 1 ? .8 : 0), ['#f0502c', '#ffb03c', '#fff0a0']); return p.outline().canvas(); }); OBJ.torch = torch;
  const bow = new Px(8, 16); for (let i = 0; i < 14; i++) bow.set(2 + Math.round(Math.sin(i / 13 * Math.PI) * 4), i + 1, '#b87a3c'); bow.rect(2, 1, 1, 14, '#e9e4d0'); OBJ.bow = bow.canvas();
  const club = new Px(16, 6); club.rect(1, 2, 10, 2, '#e9e4d0'); club.rect(10, 1, 4, 4, '#c8c0ac'); club.rect(1, 1, 2, 4, '#c8c0ac'); OBJ.bone = club.outline().canvas();
}
/* Soft round light, reused at many sizes. */
const glowCache = {};
function glow(color) {
  if (glowCache[color]) return glowCache[color];
  const c = makeCanvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, color); gr.addColorStop(.45, color + '80'); gr.addColorStop(1, color + '00'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return glowCache[color] = c;
}
