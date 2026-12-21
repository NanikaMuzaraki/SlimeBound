'use strict';
/* World state, room flow, camera, lighting and drawing. */
const G = {
  state: 'menu', p: null, map: null, enemies: [], pickups: [], timers: [], floor: 1, corruption: 0, time: 0, cam: { x: 0, y: 0 }, W: 480, H: 270, scale: 3, t: 0,
  mode: 'adventure', loop: 0, waves: 0, rush: 0, trialEl: null, hold: false,
  boss: null, room: null, freeze: 0, shakeA: 0, evo: null, over: null, deadT: 0, portal: null, near: null, revealT: 0, flowT: 0, elapsed: 0,

  init(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.light = makeCanvas(10, 10); this.lg = this.light.getContext('2d'); this.resize(); addEventListener('resize', () => this.resize()); },
  resize() { this.scale = Math.max(1, Math.round(Math.min(innerHeight / 270, innerWidth / 440))); this.W = this.canvas.width = Math.ceil(innerWidth / this.scale); this.H = this.canvas.height = Math.ceil(innerHeight / this.scale); this.canvas.style.width = this.W * this.scale + 'px'; this.canvas.style.height = this.H * this.scale + 'px'; this.light.width = this.W >> 1; this.light.height = this.H >> 1; this.g.imageSmoothingEnabled = false; document.documentElement.style.fontSize = (innerHeight >= 1300 && innerWidth >= 2000 ? 24 : 16) + 'px'; },

  newRun(charId, corruption = 0, o = {}) { this.mode = o.mode || 'adventure'; this.trialEl = o.el || null; this.loop = this.waves = this.rush = 0; this.corruption = corruption; this.p = new Player(charId); Modes.setup(this.p); this.time = 0; Save.data.runs++; Save.data.lastChar = charId; this.startFloor(Modes.start()); },
  continueRun() { const r = Save.data.run; if (!r) return; this.mode = 'adventure'; this.loop = 0; this.corruption = r.corruption || 0; const p = this.p = new Player(r.p.char); for (const k of RUN_FIELDS) if (r.p[k] !== undefined) p[k] = JSON.parse(JSON.stringify(r.p[k])); p.equip = { core: null, gem: null, charm: null, relic: null, ...p.equip }; p.recalc(); p.hp = Math.min(r.p.hp, p.maxHp); p.shieldHp = p.shield; this.time = r.time; this.startFloor(r.floor); },
  saveRun() { if (this.mode !== 'adventure') return; const o = {}; for (const k of RUN_FIELDS) o[k] = this.p[k]; Save.data.run = JSON.parse(JSON.stringify({ p: o, floor: this.floor, time: this.time, corruption: this.corruption })); Save.write(); },
  startFloor(f) {
    this.floor = f; this.hold = false; this.enemies = []; this.pickups = []; this.timers = []; this.boss = this.room = this.portal = this.near = this.over = this.evo = null; this.freeze = this.shakeA = this.deadT = 0; Progress.pending = []; Combat.clear(); FX.clear(); Input.clear();
    this.map = new Dungeon(f, Modes.arena); const s = this.map.rooms[0], p = this.p; p.x = s.cx * TILE + 8; p.y = s.cy * TILE + 8; p.air = null; p.dashT = p.kx = p.ky = 0; p.storm = null; p.inv = 1.5;
    for (const r of this.map.rooms) if (r.type === 'normal' || r.type === 'elite') this.spawnWave(r, r.waves.shift(), false);
    this.cam.x = p.x - this.W / 2; this.cam.y = p.y - this.H / 2; this.map.reveal(p.x, p.y); this.state = 'play'; if (this.mode === 'adventure') Save.data.areas = Math.max(Save.data.areas, f); this.saveRun();
    UI.enterGame(); Modes.begin(); UI.banner(...Modes.title(), 4200); Snd.music(this.map.def.music || 'dungeon');
  },
  spawnWave(r, list, live) {
    const ref = live ? this.p : { x: this.map.rooms[0].cx * 16, y: this.map.rooms[0].cy * 16 };
    for (const t of list) { const s = this.map.freeSpot(r, live ? 65 : 0, ref); this.enemies.push(new Enemy(t, s.x, s.y, { room: r.i, alert: live, spawn: live })); }
    if (list.elite) { const s = this.map.freeSpot(r, 80, this.p); this.enemies.push(new Enemy(this.map.rollEnemy(), s.x, s.y, { room: r.i, elite: true, alert: true, spawn: true })); if (r.ev === 'hunt') UI.toast('The predator is here', 'eye', '#ff5a6e'); }
    if (r.type === 'elite' && !r.eliteDone) { r.eliteDone = true; this.enemies.push(new Enemy(this.map.rollEnemy(), r.cx * 16 + 8, r.cy * 16 + 8, { room: r.i, elite: true })); }
  },
  spawnNear(b, type, hp) { const r = this.map.rooms[b.room] || this.room; const s = this.map.freeSpot(r, 45, this.p); this.enemies.push(new Enemy(type, s.x, s.y, { room: r.i, alert: true, spawn: true, hp, small: true })); },
  spawnBoss(type, r, o = {}) {
    this.map.setGates(r, true); r.state = 'fight'; const b = this.boss = new Enemy(type, r.cx * TILE + 8, r.cy * TILE + (type === 'core' ? 8 : -24), { room: r.i, alert: true, hp: o.hp }); b.echo = o.echo; if (b.echo) b.name = 'Echo: ' + b.name; b.pause = 1.9; b.drift = false; b.phase = 0; this.enemies.push(b); Snd.play('bossintro'); this.shake(7); UI.banner(b.name, b.def0.title, 2600, b.def0.raid ? 'raid' : 'boss'); FX.ring(b.x, b.y, 130, '#ff5a7a', .8, 3);
  },
  bossDied(b) {
    const p = this.p, r = this.map.rooms[b.room]; p.stats.bosses++; this.boss = null; this.freeze = .25; this.shake(12); FX.flash('#ffffff', .8); Combat.shots.items.forEach(s => { s.on = false; }); Combat.hazards = []; Combat.zones = Combat.zones.filter(z => z.mine);
    for (const e of [...this.enemies]) if (!e.dead && !e.boss && e.room === b.room) { e.hp = 0; Combat.kill(e); }
    for (let i = 0; i < 6; i++) this.after(i * .15, () => { FX.burst(b.x + rand(-25, 25), b.y - rand(0, 40), pick(['#ffb03c', '#ff5a7a', '#fff']), 16, 140); FX.ring(b.x + rand(-20, 20), b.y - 15, 40, '#fff', .3); });
    if (b.echo) return; Progress.unlock('slayer'); Progress.unlockChar('stone'); if (!b.touched) Progress.unlock('untouch');
    if (b.def0.raid) { Progress.unlock('raider'); if (RAID_ORDER.every(k => Save.data.bestiary[k])) Progress.unlock('fullraid'); }
    if (Modes.arena) return;
    if (this.mode === 'trial' && r.type === 'boss' && this.floor === 6) { Save.data.trials[this.trialEl] = 1; this.after(3, () => this.finish(true)); }
    else if (b.type === 'hive') { this.hold = true; p.heal(p.maxHp * .35); UI.banner('The Hive splits open', 'Something inside is still beating', 2600, 'boss'); for (let i = 0; i < 8; i++) this.after(.4 + i * .25, () => { this.shake(5); FX.ring(b.x, b.y - 20, 60, '#ff8a7a', .4, 3); FX.burst(b.x + rand(-20, 20), b.y - 20, '#e04468', 14, 150); Snd.play('slam'); }); this.after(3, () => { this.hold = false; this.spawnBoss('core', r); }); }
    else if (b.type === 'core') { Progress.unlock('conqueror'); Progress.unlockChar('royal'); this.after(3.6, () => this.finish(true)); }
    else if (r.type === 'boss') this.after(1.2, () => { this.portal = { x: r.cx * TILE + 8, y: r.cy * TILE + 8, t: 0 }; Snd.play('portal'); UI.toast('A way down has opened', 'gem', '#c98af0'); });
  },
  playerDied() { this.over = 'dead'; this.deadT = 0; this.shake(10); FX.burst(this.p.x, this.p.y, SLIME_PAL[this.p.pal][3], 40, 150, 200); Snd.play('die'); Snd.music('gameover'); this.after(2, () => this.finish(false)); },
  finish(won) {
    const p = this.p, s = Save.data, st = p.stats, bank = Math.round(st.essence * .4 + st.bosses * 15 + (won ? (this.mode === 'adventure' ? 150 : 100) : 0) + this.waves * 4), adv = this.mode === 'adventure'; s.essence += bank; if (adv) s.run = null; if (this.mode === 'rush') { s.best.rush = Math.max(s.best.rush || 0, this.rush); if (won) Progress.unlock('rush'); } if (won && adv) { s.wins++; s.corruption = Math.min(5, Math.max(s.corruption, this.corruption + 1)); if (!s.best.fastest || this.time < s.best.fastest) s.best.fastest = Math.round(this.time); }
    const b = s.best; b.level = Math.max(b.level, p.level); if (adv) b.floor = Math.max(b.floor, this.floor); b.kills = Math.max(b.kills, st.kills); b.damage = Math.max(b.damage, Math.round(st.dealt)); Save.write(); this.over = won ? 'won' : 'dead'; Quests.check(); Snd.music(won ? 'victory' : 'gameover'); UI.show('results', { won, bank });
  },
  quit() { this.state = 'menu'; this.p = null; this.map = null; this.enemies = []; this.boss = null; UI.leaveGame(); Snd.music('menu'); },
  after(t, fn) { this.timers.push({ t, fn }); },
  hitstop(t) { this.freeze = Math.max(this.freeze, t); }, shake(n) { if (Save.data.settings.shake) this.shakeA = Math.min(12, Math.max(this.shakeA, n)); },
  mouseWorld() { return { x: Input.mx / this.scale + this.cam.x, y: Input.my / this.scale + this.cam.y }; },
  nearest(x, y, r, f) { let b = null, bd = r; for (const e of this.enemies) { if (e.dead || e.spawnT > 0 || (f && !f(e))) continue; const d = dist(x, y, e.x, e.y); if (d < bd) { bd = d; b = e; } } return b; },
  hitProps(x, y, r) { for (const o of this.map.objects) if (o.type === 'pot' && !o.used && dist(x, y, o.x, o.y) < r + 7) { o.used = true; FX.burst(o.x, o.y - 5, '#c47640', 12, 90, 160); Snd.play('hit'); if (chance(.6)) Items.drop(o.x, o.y, 'gold', { v: randInt(2, 5) }); if (chance(.35)) Items.drop(o.x, o.y, 'essence', { xp: 2, ess: 2, color: '#b6ffa0' }); if (chance(.07)) Items.drop(o.x, o.y, 'potion'); } },

  rooms() {
    if (this.hold) return; const p = this.p; let r = this.map.roomAt(p.x, p.y, .6); if (this.room && this.room.locked) r = this.room; this.room = r || null; if (!r) return;
    if (r.state === 'new') { if (r.type === 'boss') this.spawnBoss(this.map.def.boss, r); else { r.state = 'fight'; World.enter(r); if (this.enemies.some(e => e.room === r.i) || r.waves.length) { this.map.setGates(r, true); Snd.play('door'); } } }
    if (r.state === 'fight' && !p.dead && !this.enemies.some(e => e.room === r.i)) { if (r.waves.length) { this.spawnWave(r, r.waves.shift(), true); Snd.play('cast'); if (r.type === 'challenge' && !r.echo) UI.toast(`Wave ${3 - r.waves.length} of 3`, 'sword', '#ff5a4a', 1500); } else this.clearRoom(r); }
  },
  clearRoom(r) {
    r.state = 'clear'; this.map.setGates(r, false); Snd.play('clear'); for (const k of this.pickups) k.pull = true; if (r.type === 'boss' || r.type === 'arena') return; World.clear(r);
    const spot = () => { const s = this.map.freeSpot(r, 40, this.p); return { room: r.i, x: s.x, y: s.y, used: false }; };
    if (r.type === 'elite') this.map.objects.push({ ...spot(), type: 'chest' }); if (r.type === 'challenge' || r.type === 'raid' || r.echo) this.map.objects.push({ ...spot(), type: 'rareChest' });
    if (r.event === 'shrine') { this.map.objects.push({ ...spot(), type: 'shrine' }); UI.toast('A shrine rises from the floor', 'gem', '#d060f0'); } r.echo = false; Progress.gainXP(4 + this.floor * 2);
  },
  INTERACT: { chest: 'Open', rareChest: 'Open', fountain: 'Drink', merchant: 'Trade', altar: 'Start the challenge (3 waves)', shrine: 'Offer 25% of your health', raidgate: 'Challenge the raid boss' },
  interact() {
    const o = this.near, p = this.p; if (!o) return; if (o === this.portal) { this.portal.go = 1; Snd.play('portal'); p.inv = 5; FX.flash('#c98af0', .9); this.after(.5, () => { p.heal(p.maxHp * .2, true); this.startFloor(Modes.next()); }); this.near = null; return; }
    if (World.label(o)) return World.interact(o); const r = this.map.rooms[o.room];
    switch (o.type) {
      case 'chest': case 'rareChest': o.used = true; Snd.play('chest'); FX.burst(o.x, o.y - 8, '#ffd35a', 24, 110); Items.chest(o, o.type === 'rareChest'); break;
      case 'fountain': o.used = true; p.heal(p.maxHp * .6); p.burnT = p.poiT = 0; Snd.play('potion'); FX.burst(p.x, p.y - 8, '#ff9aa0', 24, 80); break;
      case 'merchant': UI.show('shop', { o }); break;
      case 'altar': o.used = true; r.state = 'fight'; this.map.setGates(r, true); Snd.play('door'); break;
      case 'raidgate': o.used = true; this.spawnBoss(RAID_ORDER.find(k => BOSSES[k].raid === this.floor), r); break;
      case 'shrine': o.used = true; p.hp = Math.max(1, p.hp - p.maxHp * .25); FX.burst(p.x, p.y - 8, '#d060f0', 24, 100); Snd.play('cast'); Progress.pending.push('shrine'); break;
    }
  },
  update(dt) {
    this.t += dt; const p = this.p;
    if (this.evo) { this.evo.t += dt; FX.update(dt); p.t += dt; if (chance(dt * 60)) { const a = rand(TAU); FX.part(p.x + Math.cos(a) * 50, p.y - 8 + Math.sin(a) * 40, -Math.cos(a) * 110, -Math.sin(a) * 90, .45, SLIME_PAL[EVOLUTIONS[this.evo.to].el][3], 3, 0, 0); } if (this.evo.t >= this.evo.dur) Evo.finish(this.evo.to); this.camera(dt); return; }
    if (this.freeze > 0) { this.freeze -= dt; return; }
    if (!this.over) this.time += dt; if (p.dead) this.deadT += dt;
    for (const t of [...this.timers]) { t.t -= dt; if (t.t <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); if (this.state !== 'play') return; } }
    const map = this.map; this.flowT -= dt; if (this.flowT <= 0) { this.flowT = .2; map.computeFlow(Math.floor(p.x / TILE), Math.floor(p.y / TILE)); }
    this.revealT -= dt; if (this.revealT <= 0) { this.revealT = .12; map.reveal(p.x, p.y); }
    p.update(dt); World.update(dt); Modes.update(dt); if (this.state !== 'play') return; if (p.dashT > 0 || p.air) map.breakCrack(p.x, p.y, 10);
    const near = (this.room || {}).i; for (const e of [...this.enemies]) if (!e.dead && (e.alert || e.room === near || dist(e.x, e.y, p.x, p.y) < 260)) e.update(dt);
    this.enemies = this.enemies.filter(e => !e.dead); Combat.update(dt); Items.update(dt); FX.update(dt); if (!p.dead) this.rooms(); if (this.portal) this.portal.t += dt;
    let best = 26; this.near = null; if (!p.dead && !(this.room && this.room.locked)) { for (const o of map.objects) if (!o.used && (this.INTERACT[o.type] || World.label(o))) { const d = dist(p.x, p.y, o.x, o.y + 6); if (d < best + (World.wide(o) ? 14 : 0)) { best = d; this.near = o; } } if (this.portal && !this.portal.go && dist(p.x, p.y, this.portal.x, this.portal.y) < 24) this.near = this.portal; }
    if (Input.pressed('interact')) this.interact(); this.camera(dt); this.pickMusic();
    if (Progress.pending.length && !UI.open && !p.dead && !this.over && !p.air) UI.choice(Progress.pending.shift());
  },
  pickMusic() { if (this.over) return; const r = this.room; Snd.music(this.boss ? (this.boss.type === 'hive' || this.boss.type === 'core' ? 'final' : 'boss') : r && r.locked && (r.type === 'elite' || r.type === 'challenge') ? 'elite' : r && ['treasure', 'shop', 'healing', 'secret'].includes(r.type) ? 'treasure' : this.map.def.music || 'dungeon'); },
  camera(dt) { const p = this.p, m = this.mouseWorld(), ax = clamp((m.x - p.x) * .16, -36, 36), ay = clamp((m.y - p.y) * .16, -26, 26), k = 1 - Math.exp(-7 * dt); this.cam.x = lerp(this.cam.x, p.x + ax - this.W / 2, k); this.cam.y = lerp(this.cam.y, p.y - 6 + ay - this.H / 2, k); this.shakeA = Math.max(0, this.shakeA - dt * 22); },

  draw(dt) {
    const g = this.g, W = this.W, H = this.H, t = this.t, p = this.p, map = this.map; g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.fillStyle = '#0a0612'; g.fillRect(0, 0, W, H);
    const s = this.shakeA, cam = { x: Math.round(this.cam.x + rand(-s, s) * .5), y: Math.round(this.cam.y + rand(-s, s) * .5) };
    map.draw(g, cam, W, H, t, dt); World.drawPatches(g, cam, t); Combat.drawGround(g, cam, t); if (this.portal) this.drawPortal(g, cam);
    const L = []; map.collectProps(L, cam, W, H, t);
    for (const o of map.objects) { if (!map.seen[map.idx(o.x >> 4, o.y >> 4)] || (o.used && ['pot', 'husk', 'memory'].includes(o.type))) continue; if (Math.abs(o.x - cam.x - W / 2) > W / 2 + 40 || Math.abs(o.y - cam.y - H / 2) > H / 2 + 50) continue; L.push({ y: o.y + 6, draw: () => { if (o.type === 'husk') return World.drawHusk(g, o, cam, t); const im = World.img(o) || (o.type === 'merchant' || o.type === 'pot' ? OBJ[o.type] : OBJ[o.type + (o.used ? (/hest/.test(o.type) ? 'Open' : 'Off') : '')]), b = o.type === 'merchant' || o.type === 'npc' || o.type === 'memory' ? Math.round(Math.sin(t * 2)) : 0; g.fillStyle = 'rgba(6,3,14,.35)'; g.fillRect(Math.round(o.x - im.width / 2 + 1 - cam.x), Math.round(o.y + 5 - cam.y), im.width - 2, 3); g.drawImage(im, Math.round(o.x - im.width / 2 - cam.x), Math.round(o.y + 8 - im.height - cam.y) + b); } }); }
    for (const k of this.pickups) L.push({ y: k.y, draw: () => Items.draw(g, k, cam, t) });
    for (const e of this.enemies) if (map.seen[map.idx(e.x >> 4, e.y >> 4)]) L.push({ y: e.y, draw: () => e.draw(g, cam) });
    L.push({ y: p.y, draw: () => this.evo ? this.drawEvo(g, cam) : p.draw(g, cam) }); L.sort((a, b) => a.y - b.y); for (const d of L) d.draw(g);
    Combat.draw(g, cam, t); FX.draw(g, cam); this.lighting(g, cam, t); FX.drawTexts(g, cam);
    if (this.near) { const o = this.near, txt = `[${Input.label('interact')}] ${o === this.portal ? 'Descend' : this.INTERACT[o.type] || World.label(o)}`; drawText(g, txt, o.x - cam.x, o.y - cam.y - (World.tall(o) ? 46 : 30), '#ffe58a'); }
    if (this.evo) { const k = this.evo.t / this.evo.dur; g.fillStyle = '#fff'; g.globalAlpha = Math.max(0, (k - .85) / .15); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (FX.flashA > 0) { g.globalAlpha = FX.flashA; g.fillStyle = FX.flashC; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  },
  drawEvo(g, cam) { const e = this.evo, k = e.t / e.dur, sw = Math.floor(e.t * (5 + k * 22)) % 2, F = EVOLUTIONS[k > .35 && sw ? e.to : e.from], x = this.p.x - cam.x, y = this.p.y - cam.y - Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) * 12; for (let i = 0; i < 3; i++) pixelRing(g, x, y - 8, 14 + ((e.t * 40 + i * 14) % 42), SLIME_PAL[EVOLUTIONS[e.to].el][3], 2, .7); drawSlime(g, x, y, { pal: F.el !== 'none' ? F.el : CHARACTERS[this.p.char].pal, el: F.el, stage: F.stage, t: e.t, squash: Math.sin(e.t * 20) * .12, flash: k > .3 ? '#ffffff' : null, expr: 5 }); },
  drawPortal(g, cam) { const q = this.portal, x = q.x - cam.x, y = q.y - cam.y, r = Math.min(1, q.t * 2) * 17; pixelDisc(g, x, y, r + 3, '#1a0f33', .9); for (let i = 0; i < 46; i++) { const a = i * .55 + q.t * 3, k = i / 46; g.fillStyle = i % 4 === 0 ? '#fff' : i % 2 ? '#c98af0' : '#7048c0'; g.fillRect(Math.round(x + Math.cos(a) * r * k), Math.round(y + Math.sin(a) * r * k * .8), 2, 2); } pixelRing(g, x, y, r + 3, '#c98af0', 2, .9); },
  lighting(g, cam, t) {
    const L = this.lg, W = this.light.width, H = this.light.height, map = this.map, low = Save.data.settings.quality === 'low'; if (!L) return; L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.clearRect(0, 0, W, H); L.fillStyle = `rgba(8,4,20,${map.def.light + .2})`; L.fillRect(0, 0, W, H); L.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a = 1) => { const X = (x - cam.x) / 2, Y = (y - cam.y) / 2; r /= 2; if (X < -r || Y < -r || X > W + r || Y > H + r) return; L.globalAlpha = a; L.drawImage(glow('#ffffff'), X - r, Y - r, r * 2, r * 2); };
    const p = this.p; hole(p.x, p.y - 6, 190, 1); hole(p.x, p.y - 6, 110, .8); if (this.room && ['boss', 'raid', 'arena'].includes(this.room.type)) hole(this.room.cx * 16, this.room.cy * 16, 330, .7);
    for (const o of map.torches) if (map.seen[map.idx(o.x >> 4, o.y >> 4)]) hole(o.x, o.y + 8, 74 + Math.sin(t * 9 + o.x) * 4, .9); for (const o of map.objects) if (!o.used && o.type !== 'pot') hole(o.x, o.y, 60, .7); if (this.portal) hole(this.portal.x, this.portal.y, 110, 1);
    if (!low) { for (const s of Combat.shots.items) if (s.on) hole(s.x, s.y, 26, .7); for (const z of Combat.zones) hole(z.x, z.y, z.r * 2, .5); for (const h of Combat.hazards) if (h.type === 'circle') hole(h.x, h.y, h.r * 1.6, .7); for (const e of this.enemies) if (e.boss || e.elite || e.el) hole(e.x, e.y - 10, e.boss ? 110 : 50, .7); }
    g.imageSmoothingEnabled = true; g.drawImage(this.light, 0, 0, this.W, this.H); g.imageSmoothingEnabled = false;
    if (!low) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .13; const c = SLIME_PAL[p.pal][3]; g.drawImage(glow(c), Math.round(p.x - cam.x - 45), Math.round(p.y - cam.y - 51), 90, 90); g.globalAlpha = .16; for (const o of map.torches) if (map.seen[map.idx(o.x >> 4, o.y >> 4)]) g.drawImage(glow('#ff9a3c'), Math.round(o.x - cam.x - 34), Math.round(o.y - cam.y - 32), 68, 68); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  },
  /* Title screen backdrop. */
  drawMenu(dt) {
    this.t += dt; const g = this.g, W = this.W, H = this.H, t = this.t; if (!this.menuTiles) { this.menuTiles = buildTileset(FLOORS[0].tiles); this.minis = Array.from({ length: 6 }, (_, i) => ({ x: rand(W * .45, W - 20), y: rand(180, 250), v: rand(8, 18) * (i % 2 ? 1 : -1), f: pick(['baby', 'mature', 'fire3', 'ice3', 'poison3', 'thunder3']), o: rand(9) })); }
    const T = this.menuTiles, wy = Math.floor(H * .42 / 16) * 16; g.imageSmoothingEnabled = false; g.fillStyle = '#0a0612'; g.fillRect(0, 0, W, H);
    for (let y = 0; y * 16 < H; y++) for (let x = 0; x * 16 < W; x++) { const h = hash2(x, y), py = y * 16; g.drawImage(py < wy ? T.top[h * 2 | 0] : py === wy ? T.face[h * 4 | 0] : T.floor[h * 5 | 0], x * 16, py); }
    for (let x = 40; x < W; x += 80) g.drawImage(OBJ.torch[(t * 8 + x | 0) % 3], x, wy - 2);
    const bx = Math.round(W * .71), by = Math.round(H * .8), list = Object.keys(EVOLUTIONS), F = EVOLUTIONS[list[Math.floor(t / 2.6) % list.length]], k = (t % 2.6);
    for (const m of this.minis) { m.x += m.v * dt; if (m.x < W * .42) m.v = Math.abs(m.v); if (m.x > W - 12) m.v = -Math.abs(m.v); const e = EVOLUTIONS[m.f], hop = Math.abs(Math.sin(t * 4 + m.o)), y = wy + 30 + (m.y - 180) * (H - wy - 50) / 70; if (Math.abs(m.x - bx) < 50 && y > by - 8) continue; g.fillStyle = 'rgba(6,3,14,.4)'; g.fillRect(Math.round(m.x - 8), Math.round(y), 16, 2); drawSlime(g, m.x, y - hop * 5, { el: e.el, stage: Math.min(3, e.stage), t, lx: Math.sign(m.v) * 2, squash: hop < .2 ? .2 : -.08 }); }
    g.fillStyle = 'rgba(6,3,14,.45)'; g.fillRect(bx - 38, by - 2, 76, 5); const q = 3; drawSlime(g, bx, by, { el: F.el, stage: Math.min(F.stage, 5), t, scale: F.stage >= 4 ? 3 : F.stage === 3 ? 4 : 5, squash: k < .35 ? Math.sin(k * 18) * .25 : Math.sin(t * 3) * .06, lx: clamp((Input.mx / this.scale - bx) / 60, -2, 2), ly: clamp((Input.my / this.scale - by + 30) / 60, -1, 1), flash: k < .08 ? '#ffffff' : null, expr: k > 2 && k < 2.12 ? 1 : 0 });
    const L = this.lg, w = this.light.width, h = this.light.height; L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.clearRect(0, 0, w, h); L.fillStyle = 'rgba(8,4,20,.74)'; L.fillRect(0, 0, w, h); L.globalCompositeOperation = 'destination-out'; for (let x = 44; x < W; x += 80) { const r = 44 + Math.sin(t * 9 + x) * 2; L.globalAlpha = .75; L.drawImage(glow('#ffffff'), x / 2 - r, wy / 2 - r + 4, r * 2, r * 2); } L.globalAlpha = 1; L.drawImage(glow('#ffffff'), bx / 2 - 70, by / 2 - 88, 140, 140); g.imageSmoothingEnabled = true; g.drawImage(this.light, 0, 0, W, H); g.imageSmoothingEnabled = false;
  },
};
