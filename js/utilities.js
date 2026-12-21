'use strict';
/* Shared helpers: math, random, collections, DOM. */
const TAU = Math.PI * 2;
const TILE = 16;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const chance = p => Math.random() < p;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = randInt(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weighted(list, w) {
  let sum = 0; for (const it of list) sum += w(it);
  let r = Math.random() * sum;
  for (const it of list) { r -= w(it); if (r <= 0) return it; }
  return list[list.length - 1];
}
const fmtTime = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const fmtPct = v => `${Math.round(v * 100)}%`;
const $ = sel => document.querySelector(sel);
const makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
/* Deterministic hash used for per-tile variation. */
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* Fixed-capacity object pool: no allocation while playing. */
class Pool {
  constructor(size, make) { this.items = Array.from({ length: size }, () => { const o = make(); o.on = false; return o; }); this.next = 0; }
  get() {
    const n = this.items.length;
    for (let i = 0; i < n; i++) { const o = this.items[(this.next + i) % n]; if (!o.on) { this.next = (this.next + i + 1) % n; o.on = true; return o; } }
    const o = this.items[this.next]; this.next = (this.next + 1) % n; o.on = true; return o; // recycle the oldest
  }
  clear() { for (const o of this.items) o.on = false; }
}
