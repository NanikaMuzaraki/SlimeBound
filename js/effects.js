'use strict';
/* Visual effects. Particles and floating text are pooled. */
const FX = {
  parts: new Pool(420, () => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, color: '#fff', size: 1, grav: 0, drag: 0 })),
  texts: new Pool(50, () => ({ x: 0, y: 0, vy: 0, life: 0, s: '', color: '#fff', scale: 1 })),
  rings: [], bolts: [], corpses: [], flashA: 0, flashC: '#fff',
  clear() { this.parts.clear(); this.texts.clear(); this.rings.length = this.bolts.length = this.corpses.length = 0; this.flashA = 0; },
  part(x, y, vx, vy, life, color, size = 1, grav = 0, drag = 2) { if (Save.data.settings.quality === 'low' && chance(.6)) return; const p = this.parts.get(); p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.color = color; p.size = size; p.grav = grav; p.drag = drag; },
  burst(x, y, color, n = 8, spd = 60, grav = 0) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(spd * .3, spd); this.part(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(.25, .6), color, randInt(1, 3), grav); } },
  text(x, y, s, color = '#fff', scale = 1) { const t = this.texts.get(); t.x = x + rand(-4, 4); t.y = y; t.vy = -34; t.life = .8; t.s = String(s); t.color = color; t.scale = scale; },
  num(x, y, v, color, scale) { if (Save.data.settings.numbers) this.text(x, y, v, color, scale); },
  ring(x, y, max, color, dur = .3, w = 2) { this.rings.push({ x, y, max, color, t: 0, dur, w }); },
  bolt(x1, y1, x2, y2, color = '#ffe96a') { const pts = [[x1, y1]], n = Math.max(2, Math.round(dist(x1, y1, x2, y2) / 10)); for (let i = 1; i < n; i++) pts.push([lerp(x1, x2, i / n) + rand(-5, 5), lerp(y1, y2, i / n) + rand(-5, 5)]); pts.push([x2, y2]); this.bolts.push({ pts, t: .16, color }); },
  corpse(img, x, y, scale) { this.corpses.push({ img, x, y, scale, t: .35 }); },
  flash(c, a = .5) { this.flashC = c; this.flashA = a; },
  update(dt) {
    for (const p of this.parts.items) if (p.on) { p.life -= dt; if (p.life <= 0) { p.on = false; continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; const d = 1 - Math.min(1, p.drag * dt); p.vx *= d; p.vy *= d; }
    for (const t of this.texts.items) if (t.on) { t.life -= dt; if (t.life <= 0) { t.on = false; continue; } t.y += t.vy * dt; t.vy *= 1 - 3 * dt; }
    for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < r.dur);
    for (const b of this.bolts) b.t -= dt; this.bolts = this.bolts.filter(b => b.t > 0);
    for (const c of this.corpses) c.t -= dt; this.corpses = this.corpses.filter(c => c.t > 0);
    this.flashA = Math.max(0, this.flashA - dt * 1.6);
  },
  draw(g, cam) {
    for (const c of this.corpses) { const k = c.t / .35; g.globalAlpha = k; const im = silhouette(c.img, '#ffffff'), w = c.img.width * c.scale * (1 + (1 - k) * .5), h = c.img.height * c.scale * k; g.drawImage(im, Math.round(c.x - w / 2 - cam.x), Math.round(c.y - h - cam.y), w, h); }
    g.globalAlpha = 1;
    for (const p of this.parts.items) if (p.on) { const s = p.life / p.max < .4 ? Math.max(1, p.size - 1) : p.size; g.fillStyle = p.color; g.fillRect(Math.round(p.x - cam.x - s / 2), Math.round(p.y - cam.y - s / 2), s, s); }
    for (const r of this.rings) { const k = r.t / r.dur; pixelRing(g, r.x - cam.x, r.y - cam.y, r.max * (1 - (1 - k) * (1 - k)), r.color, r.w, 1 - k); }
    for (const b of this.bolts) for (const [w, c] of [[3, b.color], [1, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = Math.min(1, b.t * 9); g.beginPath(); b.pts.forEach(([x, y], i) => i ? g.lineTo(Math.round(x - cam.x), Math.round(y - cam.y)) : g.moveTo(Math.round(x - cam.x), Math.round(y - cam.y))); g.stroke(); }
    g.globalAlpha = 1;
  },
  drawTexts(g, cam) { for (const t of this.texts.items) if (t.on) { g.globalAlpha = Math.min(1, t.life * 3); drawText(g, t.s, t.x - cam.x, t.y - cam.y, t.color, .5, t.scale); } g.globalAlpha = 1; },
};
/* Ring made of small squares, so it matches the pixel art. The y axis is squashed a little for perspective. */
function pixelRing(g, x, y, r, color, w = 2, alpha = 1) { if (r < 1) return; const n = Math.min(90, Math.ceil(r * TAU / 3)); g.globalAlpha = alpha; g.fillStyle = color; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.fillRect(Math.round(x + Math.cos(a) * r - w / 2), Math.round(y + Math.sin(a) * r * .85 - w / 2), w, w); } g.globalAlpha = 1; }
function pixelDisc(g, x, y, r, color, alpha) { g.globalAlpha = alpha; g.fillStyle = color; for (let j = -Math.floor(r * .85); j <= r * .85; j += 2) { const hw = Math.round(Math.sqrt(Math.max(0, r * r - (j / .85) * (j / .85))) / 2) * 2; g.fillRect(Math.round(x - hw), Math.round(y + j), hw * 2, 2); } g.globalAlpha = 1; }
