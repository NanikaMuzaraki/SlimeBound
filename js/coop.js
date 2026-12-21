'use strict';
/* A shared run. The host's browser runs the whole game for everyone; guests send their keys, menu orders and cursor, and draw what comes back.
   This file attaches to the existing game from the outside: with no room open, none of it does anything. */
const STEP = 1 / 60, SNAP_MS = 50, INPUT_MS = 33, DELAY = 110, CHECK_MS = 3000;
const ACTIONS = ['up', 'down', 'left', 'right', 'attack', 'spit', 'dash', 'skill1', 'skill2', 'skill3', 'devour', 'interact', 'potion'];
/* Orders a guest may give, and the type of each argument: n whole number, s name. */
const ORDERS = { take: 'n', reroll: '', equip: 'n', unequip: 's', sell: 'n', setskill: 'ns', evolve: 's', shop: 'n', buy: 'nn', restock: 'n', npc: 'ns', trade: 'nn', teach: 'ns', make: 'n', temper: 's' };

/* The controls of a player on another computer. */
class RemoteControl {
  constructor() { Object.assign(this, { n: 0, bits: 0, hits: 0, mx: 0, my: 0, auto: false, at: 0, budget: 40 }); }
  held(a) { return performance.now() - this.at < 700 && !!(this.bits >> ACTIONS.indexOf(a) & 1); }
  pressed(a) { return !!(this.hits >> ACTIONS.indexOf(a) & 1); }
  mouse() { return { x: this.mx, y: this.my }; }
  /* [number, held keys, pressed keys, cursor x, cursor y, aim for me] */
  take(d) {
    if (!Array.isArray(d) || d.length !== 6 || !d.every(Number.isFinite) || d[0] <= this.n || this.budget < 1) return; const max = (1 << ACTIONS.length) - 1;
    this.budget--; this.n = d[0]; this.bits = d[1] & max; this.hits |= d[2] & max; this.mx = clamp(d[3], -500, 4000); this.my = clamp(d[4], -500, 4000); this.auto = !!d[5]; this.at = performance.now();
  }
}

const Coop = {
  sim: 0, mute: 0, ev: [], away: new Map(), need: new Set(), last: {}, n: 0, acc: 0, clock: 0, hits: {}, ended: false, dirty: false,
  get hosting() { return G.coop && !G.guest; },

  /* ---------- Who I am ---------- */
  profile() { const d = Save.data; return { name: Lobby.name || d.name || 'Slime', char: d.lastChar, anc: d.ancestral, trials: Object.keys(d.trials) }; },
  checkProfile(d) {
    const anc = {}; for (const k in ANCESTRAL) { const v = d.anc && Object.hasOwn(d.anc, k) ? d.anc[k] : 0; if (Number.isInteger(v) && v > 0) anc[k] = Math.min(v, ANCESTRAL[k].max); }
    return { name: String(d.name || 'Slime').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 12) || 'Slime', char: Object.hasOwn(CHARACTERS, d.char) ? d.char : 'baby', anc, trials: Object.fromEntries((Array.isArray(d.trials) ? d.trials : []).filter(e => PATHS.includes(e)).map(e => [e, 1])) };
  },

  /* ---------- Reports from Net ---------- */
  /* Can this browser carry the match on? */
  ready() { return G.coop && !this.ended && !!this.ck; },
  lead(old) { if (G.coop && G.guest) this.promote(old); },
  newHost() { this.base = null; this.queue = {}; this.asked = performance.now() - 1200; if (this.hosting) this.reset(); },
  stepDown() { if (G.coop) { G.guest = true; for (const q of G.players) q.ctl = LocalControl; } this.reset(); },
  waiting() { if (G.coop) UI.toast('The host left. Choosing a new one', 'crown', '#ffd35a'); },
  /* The host we were moved to is not playing. */
  noMatch() { if (G.coop && G.guest && !this.ended && this.base === null) { G.quit(); UI.show('coop'); } },
  left() { this.reset(); if (G.coop) { G.quit(); UI.show('coop'); } },
  reset() { this.stopClock(); this.away.clear(); this.need.clear(); this.last = {}; this.ev = []; this.ended = false; this.ck = null; this.base = null; this.queue = {}; },
  idFor(uid) { const q = this.away.get(uid); return q ? q.id : 0; },
  resend(peer) { this.need.add(peer); },
  playerJoined(e, hi) {
    if (!this.hosting || this.ended) return; let q = this.away.get(e.uid); this.away.delete(e.uid); const back = !!q; if (!q) q = this.build(e, hi); q.ctl = new RemoteControl(); q.name = e.name;
    const by = G.closest(q.x, q.y) || G.me; q.x = by.x; q.y = by.y; q.room = by.room; q.inv = 2.5; q.air = null; q.z = 0; if (!G.players.includes(q)) G.players.push(q);
    this.inSim(() => { if (!back) G.as(q, () => this.catchUp(q)); G.world(() => UI.toast(back ? `${q.name} is back` : `${q.name} joined`, 'heart', '#b6ffa0')); }); this.last[q.id] = {}; this.need.add(e.peer);
  },
  playerLeft(e) {
    if (!this.hosting) return; const q = G.players.find(o => o.uid === e.uid); if (!q || q === G.me) return; this.away.set(e.uid, q); G.players = G.players.filter(o => o !== q); this.need.delete(e.peer);
    this.inSim(() => G.world(() => { UI.toast(`${q.name} left`, 'heart', '#8f88ad'); if (!G.over && !G.alive().length) { G.over = 'dead'; G.after(2, () => G.finish(false)); } }));
  },
  build(e, hi) { const q = new Player(e.char, hi.anc); q.id = e.id; q.uid = e.uid; q.name = e.name; q.trials = hi.trials; return q; },
  /* Someone who arrives late starts close to the others, with the choices they missed. */
  catchUp(q) {
    if (G.mode === 'trial') Modes.setup(q); const mates = G.players.filter(o => o !== q), want = Math.floor(mates.reduce((a, o) => a + o.level, 0) / Math.max(1, mates.length) * .9), f = G.floor - 1;
    while (q.level < want) Progress.gainXP((Progress.need(q.level) - q.xp) / (1 + q.m.xpPct) + .01); q.essence += f * 45; q.crystals += f; q.shards += f >= 5 ? 1 : 0; q.stats.bosses = Math.max(0, ...mates.map(o => o.stats.bosses)); q.gold += f * 60; q.hp = q.maxHp;
  },

  /* ---------- Host: starting and running ---------- */
  start(mode, corruption, el) {
    this.reset(); G.coop = true; G.guest = false; const party = Net.roster.map(e => { const me = e.peer === Net.self, p = Net.peers.get(e.peer), q = this.build(e, me ? this.checkProfile(this.profile()) : p.hi); q.ctl = me ? LocalControl : new RemoteControl(); return q; });
    const mine = party.find((q, i) => Net.roster[i].peer === Net.self); party.sort((a, b) => (b === mine) - (a === mine)); Sync.reset(); this.inSim(() => G.newRun(mine.char, corruption, { mode, el, party })); this.startClock(); Net.setMatch({ mode, floor: G.floor });
  },
  inSim(fn) { this.sim++; try { return fn(); } finally { this.sim--; } },
  /* Browsers stop drawing a hidden tab. A worker's timer keeps the game going for the others while the host looks away. */
  startClock() {
    this.clock = performance.now(); this.acc = 0; this.stopClock(); const beat = () => { if (document.hidden && this.hosting && G.state === 'play') try { G.tick(.05); } catch (e) { console.error(e); } };
    try { const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'])); this.worker = new Worker(url); URL.revokeObjectURL(url); this.worker.onmessage = beat; } catch (e) { this.fallback = setInterval(beat, 100); }
  },
  stopClock() { if (this.worker) this.worker.terminate(); clearInterval(this.fallback); this.worker = this.fallback = null; },
  /* The official game: fixed steps of 1/60 second, however fast this screen is. */
  host() {
    const now = performance.now(); this.acc = Math.min(.12, this.acc + (now - this.clock) / 1000); this.clock = now; Object.assign(this.hits, Input.hit);
    while (this.acc >= STEP && G.state === 'play' && !this.ended) {
      Input.hit = this.hits; this.hits = {}; this.inSim(() => G.update(STEP)); Input.hit = {}; this.acc -= STEP; for (const q of G.players) if (q.ctl.take) { q.ctl.hits = 0; q.ctl.budget = Math.min(40, q.ctl.budget + 1.5); q.orders = Math.max(0, (q.orders || 0) - .4); }
    }
    if (G.state === 'play' && !this.ended && now - (this.sentAt || 0) >= SNAP_MS - 4) { this.sentAt = now; this.flush(); }
  },
  order(chan, d, e) {
    const q = this.hosting && !this.ended && G.players.find(o => o.uid === e.uid); if (!q || !q.ctl.take) return; if (chan === 'in') return q.ctl.take(d);
    if (!Array.isArray(d) || !Object.hasOwn(ORDERS, d[0]) || (q.orders = (q.orders || 0) + 1) > 40) return; const [name, ...a] = d, want = ORDERS[name];
    if (a.length !== want.length || !a.every((v, i) => want[i] === 'n' ? Number.isInteger(v) && v >= 0 : typeof v === 'string' && /^\w{1,20}$/.test(v) && !(v in Object.prototype))) return;
    this.inSim(() => G.as(q, () => Cmd[name](...a)));
  },

  /* ---------- Host: sending ---------- */
  state() { const b = G.boss; return { ov: G.over || 0, hd: G.hold ? 1 : 0, bs: b ? G.oid(b) : 0, po: G.portal ? [G.portal.x, G.portal.y, G.portal.go ? 1 : 0] : 0, ph: Modes.phase, wv: G.waves, ru: G.rush }; },
  /* Enough for any guest to carry on if this browser disappears. */
  checkpoint() { const one = q => ({ id: q.id, uid: q.uid, name: q.name, char: q.char, anc: q.anc, trials: q.trials || {}, run: Sync.run(q), pending: q.pending, offer: q.offer, bounty: q.bounty }); return { here: G.players.map(one), away: [...this.away.values()].map(one), rooms: G.map.rooms.map(r => ({ i: r.i, state: r.state, waves: Sync.waves.out(r.waves), ev: r.ev, event: r.event, eliteDone: r.eliteDone, echo: r.echo, fallen: r.fallen })), modes: [Modes.phase, Modes.t, Modes.stageWave, Modes.full ? 1 : 0], own: G.map.objects.filter(o => o.own).map(o => [o.nid, o.own]), nid: G.nid }; },
  whole(q) { return { full: 1, game: { mode: G.mode, floor: G.floor, corruption: G.corruption, loop: G.loop, waves: G.waves, rush: G.rush, el: G.trialEl }, map: Sync.floorOut(), you: q.id, ...Sync.all(), g: this.state(), ck: this.checkpoint(), me: Sync.mine(q, this.last[q.id] = {}, true) }; },
  flush(final) {
    const n = ++this.n, t = Math.round(performance.now()), tm = r1(G.time), all = this.dirty; if (all) { this.dirty = false; Sync.reset(); if (Net.match) Net.setMatch({ ...Net.match, floor: G.floor }); }
    const d = Sync.collect(), ev = this.ev; this.ev = []; const g = JSON.stringify(this.state()), gs = g !== this.gs; this.gs = g; let ck = null; if (t - (this.ckAt || 0) > CHECK_MS) { this.ckAt = t; ck = this.checkpoint(); } const st = this.n % 20 === 0 || final;
    for (const e of Net.roster) {
      if (e.peer === Net.self) continue; const q = G.players.find(o => o.uid === e.uid); if (!q) continue; const mine = ev.filter(v => !v.to || v.to === q.id).map(v => v.e), m = { n, t, tm, a: [q.ctl.n, Math.round(performance.now() - q.ctl.at)] }; if (mine.length) m.ev = mine;
      if (all || this.need.has(e.peer)) { this.need.delete(e.peer); Object.assign(m, this.whole(q)); } else { Object.assign(m, d); if (gs) m.g = this.state(); if (ck) m.ck = ck; const my = Sync.mine(q, this.last[q.id] = this.last[q.id] || {}, st); for (const _ in my) { m.me = my; break; } } Net.send('st', m, e.peer);
    }
  },
  /* What the players should see or hear. own: only the player it happened to, or everyone when the world itself did it. */
  emit(e, to = 0) { if (Net.roster.length > 1 && (this.ev.length < 160 || !'broxnsch'.includes(e[0]))) this.ev.push({ e, to }); },

  /* ---------- Guest ---------- */
  snapshot(m) {
    if (!m || !Number.isInteger(m.n) || !Number.isFinite(m.t)) return; const d = performance.now() - m.t;
    try {
      if (m.full) { if (this.base !== null && m.n <= this.base) return; this.load(m); this.off = d; this.base = m.n; for (const k in this.queue) if (+k <= m.n) delete this.queue[k]; this.after(m); }
      else { if (this.base === null) { if (performance.now() - this.asked > 1500) this.resync(); return; } if (m.n <= this.base) return; this.queue[m.n] = m; }
      this.off = d < this.off ? d : this.off + (d - this.off) * .02; let next; while ((next = this.queue[this.base + 1])) { delete this.queue[++this.base]; Sync.apply(next, next.t); this.after(next); this.gap = 0; }
      // big messages can arrive after small ones, so wait a moment before asking for everything again
      if (Object.keys(this.queue).length) { this.gap = this.gap || performance.now(); if (performance.now() - this.gap > 1200) this.resync(); }
    } catch (e) { console.error('Could not read the host\'s update', e); this.resync(); }
  },
  resync() { this.base = null; this.queue = {}; this.gap = 0; this.asked = performance.now(); Net.send('ctl', { k: 'resync' }, Net.host); },
  load(m) {
    const o = m.game, was = G.coop && G.guest && G.map ? this.where : null; if (!MODES[o.mode]) throw new Error('bad mode'); G.coop = G.guest = true; this.ended = false; this.where = [o.mode, o.floor, o.loop, o.waves * (o.mode === 'survival' ? 0 : 1), o.rush].join();
    Object.assign(G, { mode: o.mode, floor: o.floor, corruption: o.corruption, loop: o.loop, waves: o.waves, rush: o.rush, trialEl: o.el, enemies: [], pickups: [], timers: [], boss: null, room: null, portal: null, near: null, evo: null, freeze: 0, hold: false, over: null }); Combat.clear(); Sync.clear();
    const mates = new Map(G.players.map(q => [q.id, q])), list = m.ck.here.map(c => { const old = mates.get(c.id), q = old && old.uid === c.uid ? old : new Player(CHARACTERS[c.char] ? c.char : 'baby', c.anc); q.id = c.id; q.glide = null; Object.assign(q, { uid: c.uid, name: c.name, trials: c.trials, room: null, near: null }); this.fill(q, c.run); return q; });
    const me = list.find(q => q.id === m.you); if (!me) throw new Error('not in the party'); me.anc = Save.data.ancestral; G.map = Sync.floorIn(m.map); G.party(list, me); this.last = {}; this.ghost = null; Sync.apply(m, m.t); G.state = 'play';
    if (was !== this.where) { FX.clear(); UI.enterGame(); G.cam.x = me.x - G.W / 2; G.cam.y = me.y - G.H / 2; if (o.mode === 'adventure' || o.mode === 'trial') Save.data.areas = Math.max(Save.data.areas, Math.min(8, o.floor)); }
  },
  fill(q, run) { for (const k in run) if (Sync.KEYS.includes(k) || k === 'stats') q[k] = run[k]; q.recalc(); q.hp = Math.min(run.hp, q.maxHp); },
  after(m) {
    G.time = m.tm; if (m.ck) this.ck = m.ck; const g = m.g; if (g) { G.over = g.ov || null; G.hold = !!g.hd; G.boss = G.enemies.find(e => e.nid === g.bs) || null; G.portal = g.po ? { x: g.po[0], y: g.po[1], go: g.po[2], t: G.portal ? G.portal.t : 0 } : null; Modes.phase = g.ph; G.waves = g.wv; G.rush = g.ru; }
    if (m.me) { const ks = Sync.take(G.me, m.me); if (UI.open && ['inventory', 'evolve', 'shop', 'npc', 'craft', 'levelup'].includes(UI.screen) && ks.some(k => !['cd', 'tm', 'stats', 'xp'].includes(k))) { if (UI.screen === 'levelup' && !G.me.offer) UI.close(); else UI.redraw(); } }
    if (m.a) this.correct(m.a, G.me.auth); if (m.ev) for (const e of m.ev) try { this.play(e); } catch (x) { console.warn('Skipped an effect', e, x); }
  },

  /* My own slime moves at once, without waiting for the host's answer. The host's position still wins: each update says which of my
     inputs it had seen, I compare with where I was back then, and slide over any difference. */
  predict(dt) {
    const p = G.me, a = p.auth; if (!a) return; const gh = this.ghost = this.ghost || { x: a.x, y: a.y, vx: 0, vy: 0, br: p.br, ox: 0, oy: 0, dash: 0, trail: [], sent: new Map() }, now = performance.now();
    if (p.flying || p.dead || p.morph) { gh.x = lerp(gh.x, a.x, Math.min(1, dt * 18)); gh.y = lerp(gh.y, a.y, Math.min(1, dt * 18)); gh.vx = gh.vy = 0; p.moving = false; }
    else {
      const C = LocalControl; let ix = (C.held('right') ? 1 : 0) - (C.held('left') ? 1 : 0), iy = (C.held('down') ? 1 : 0) - (C.held('up') ? 1 : 0); const l = Math.hypot(ix, iy); if (l) { ix /= l; iy /= l; } p.steer(gh, ix, iy, dt); p.moving = l > 0;
      if (C.pressed('dash') && !p.cd.dash && gh.dash <= 0) { gh.dash = .19; gh.a = l ? Math.atan2(iy, ix) : p.aim; p.cd.dash = p.dashCd; Snd.play('dash'); } if (gh.dash > 0) { gh.dash -= dt; const s = 330 * (p.path('thunder') >= 4 ? 1.35 : 1); G.map.move(gh, Math.cos(gh.a) * s * dt, Math.sin(gh.a) * s * dt); FX.part(gh.x + rand(-5, 5), gh.y - rand(0, 9), 0, 0, .35, SLIME_PAL[p.pal][3], 3); } else G.map.move(gh, gh.vx * dt, gh.vy * dt);
    }
    const k = Math.exp(-10 * dt); gh.ox *= k; gh.oy *= k; gh.trail.push([now, gh.x, gh.y]); if (gh.trail.length > 240) gh.trail.shift(); p.x = gh.x + gh.ox; p.y = gh.y + gh.oy; p.z = a.z;
  },
  correct([n, age], a) {
    const gh = this.ghost, t0 = gh && gh.sent.get(n); if (!a || !t0) return; const t = t0 + age, T = gh.trail; let i = T.length - 1; while (i > 0 && T[i][0] > t) i--; if (!T[i]) return; const ex = a.x - T[i][1], ey = a.y - T[i][2], e = Math.hypot(ex, ey); if (e < .8) return;
    if (e > 70) { gh.x = a.x; gh.y = a.y; gh.ox = gh.oy = 0; gh.trail = []; return; } const q = e > 14 ? .5 : .2; gh.x += ex * q; gh.y += ey * q; gh.ox -= ex * q; gh.oy -= ey * q; for (const o of T) { o[1] += ex * q; o[2] += ey * q; } for (const id of gh.sent.keys()) if (id < n) gh.sent.delete(id);
  },
  talk() {
    const now = performance.now(), m = G.mouseWorld(); let bits = 0, hits = this.press || 0; ACTIONS.forEach((a, i) => { if (Input.held(a)) bits |= 1 << i; if (Input.pressed(a)) hits |= 1 << i; }); this.press = hits;
    if (!hits && (now - (this.talked || 0) < INPUT_MS)) return; this.talked = now; this.press = 0; const n = this.inN = (this.inN || 0) + 1; if (this.ghost) this.ghost.sent.set(n, now); Net.send('in', [n, bits, hits, r1(m.x), r1(m.y), LocalControl.auto ? 1 : 0], Net.host);
  },
  /* One frame on a guest's screen: no rules here, only movement between updates. */
  view(dt) {
    if (this.ended) { FX.update(dt); return; } const p = G.me, map = G.map, at = performance.now() - this.off - DELAY; G.p = p; G.t += dt; if (!G.over) G.time += dt; if (Net.host) this.talk(); this.predict(dt); const m = G.mouseWorld(); p.aim = Math.atan2(m.y - (p.y - 6), m.x - p.x); p.lx = Math.cos(p.aim) * 1.6; p.ly = Math.sin(p.aim);
    for (const q of G.players) {
      if (q !== p) Glide.at(q, at); q.t += dt; if (q.dead) q.deadT += dt; if (q.moving) { q.moveT += dt * q.speed * .55; } else q.moveT = Math.ceil(q.moveT) - .0001; q.blinkT -= dt; if (q.blinkT < -.12) q.blinkT = rand(2, 5); if (q.swing && (q.swing.t += dt) > .18) q.swing = null; if (q.hurtT > 0) q.hurtT -= dt; if (q.morph && (q.morph.t += dt) > q.morph.dur) q.morph.t = q.morph.dur;
      if (q.dashing && q !== p) FX.part(q.x + rand(-5, 5), q.y - rand(0, 9), 0, 0, .35, SLIME_PAL[q.pal][3], 3);
    }
    for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt);
    for (const e of G.enemies) { Glide.at(e, at); e.t += dt; for (const k of ['st', 'flash', 'spawnT']) if (e[k] > 0) e[k] -= dt; if (e.burnT > 0 && chance(dt * 4)) FX.part(e.x + rand(-5, 5), e.y - rand(4, 14), 0, -25, .5, '#ff8a3c', 2); }
    for (const k of G.pickups) Glide.at(k, at); if (G.portal) G.portal.t += dt;
    for (const s of Combat.shots.items) if (s.on) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (map.solid(Math.floor(s.x / TILE), Math.floor((s.y + 4) / TILE), 1)) s.on = false; }
    for (const z of Combat.zones) { z.t -= dt; z.age += dt; if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; } else { z.x += z.vx * dt; z.y += z.vy * dt; } } for (const h of Combat.hazards) { h.t += dt; if (h.type === 'wave' && h.t > 0) h.r += h.spd * dt; if (h.type === 'laser' && h.t > h.warn) h.a += h.rot * dt; } for (const l of Combat.lobs) l.t = Math.min(l.dur, l.t + dt); for (const q of map.patches) if (q.t !== undefined) q.t = Math.max(.01, q.t - dt);
    FX.update(dt); G.revealT -= dt; if (G.revealT <= 0) { G.revealT = .12; for (const q of G.players) map.reveal(q.x, q.y); } G.room = map.rooms.find(r => r.locked) || map.roomAt(p.x, p.y, .6) || null; for (const q of G.players) q.room = G.room; G.near = p.near = G.findNear(p); G.camera(dt); G.pickMusic(); this.qT = (this.qT || 0) - dt; if (this.qT <= 0) { this.qT = 1; Quests.check(); }
  },
  /* An effect or a personal record sent by the host. */
  play([k, ...a]) {
    const label = s => String(s).replace(/\{\{(\w+)\}\}/g, (_, b) => Object.hasOwn(DEFAULT_BINDS, b) ? Input.label(b) : '');
    switch (k) {
      case 'b': FX.burst(a[0], a[1], a[2], Math.min(60, a[3]), a[4], a[5]); break; case 'r': FX.ring(...a.slice(0, 6)); break; case 'o': FX.bolt(...a.slice(0, 5)); break; case 'x': FX.text(...a.slice(0, 5)); break; case 'n': FX.num(...a.slice(0, 5)); break;
      case 'c': if (SPR[a[0]] && SPR[a[0]][a[1]]) FX.corpse(SPR[a[0]][a[1]], a[2], a[3], a[4]); break; case 'f': FX.flash(a[0], a[1]); break; case 'h': G.shake(a[0]); break; case 's': if (a.length < 2 || dist(a[1], a[2], G.me.x, G.me.y) < 260) Snd.play(a[0]); break;
      case 'T': UI.toast(label(a[0]), a[1], a[2], a[3]); break; case 'B': UI.banner(label(a[0]), label(a[1]), a[2], a[3]); break; case 'F': if (ENEMIES[a[0]] && MUTATIONS[a[1]]) UI.feed(a[0], a[1]); break; case 'H': UI.hurtFlash(); break;
      case 'S': if (['npc', 'shop', 'craft', 'memory'].includes(a[0])) { const o = a[1] ? G.object(a[1]) : null; if (a[1] && !o) break; UI.show(a[0], o ? { o } : { f: clamp(a[2] | 0, 1, 8) }); } break;
      case 'R': if (['bestiary', 'total', 'items', 'fusions', 'forms', 'memories', 'trials'].includes(a[0])) Save.rec(a[0], String(a[1]), a[2] ? clamp(a[2] | 0, 1, 5) : 0); break; case 'P': if (a[0] === 'waves' && Number.isInteger(a[1])) Save.top('waves', a[1]); break;
      case 'U': if (Object.hasOwn(ACHIEVEMENTS, a[0])) Progress.unlock(a[0]); break; case 'C': if (Object.hasOwn(CHARACTERS, a[0])) Progress.unlockChar(a[0]); break; case 'E': this.ended = true; G.finish(!!a[0]); break;
    }
  },

  /* ---------- Taking over as host ---------- */
  promote(old) {
    if (this.ended || !this.ck || !G.map) { if (!this.ended) { G.quit(); UI.show('coop'); } return; } const ck = this.ck, here = new Map(ck.here.map(c => [c.id, c])); G.guest = false; this.base = null; this.queue = {}; this.ev = []; this.last = {}; this.need.clear(); this.away.clear();
    const raise = c => { const q = new Player(CHARACTERS[c.char] ? c.char : 'baby', c.anc); Object.assign(q, { id: c.id, uid: c.uid, name: c.name, trials: c.trials }); this.fill(q, c.run); return q; }, loose = (q, c) => { if (q !== G.me) { this.fill(q, c.run); q.offer = c.offer; } q.bounty = c.bounty || null; q.pending = c.pending || []; };
    for (const c of ck.away) { const q = raise(c); loose(q, c); this.away.set(c.uid, q); }
    // those who joined after I did are only known to me by looks; the checkpoint says who they are
    for (const q of G.players) { const c = here.get(q.id); if (c && !q.uid) Object.assign(q, { uid: c.uid, anc: c.anc, trials: c.trials }); } for (const c of ck.here) if (!G.players.some(q => q.uid === c.uid)) { const q = raise(c); loose(q, c); this.away.set(c.uid, q); }
    for (const q of [...G.players]) { const c = here.get(q.id), e = Net.roster.find(r => r.uid === q.uid); const hp = q.hp; if (c) loose(q, c); q.hp = Math.min(hp, q.maxHp); q.glide = null; if (q.auth && q !== G.me) { q.x = q.auth.x; q.y = q.auth.y; } q.z = 0; q.air = q.morph = q.swing = null; q.vx = q.vy = q.kx = q.ky = 0; if (!q.dead) q.inv = 2; if (e) q.ctl = q === G.me ? LocalControl : new RemoteControl(); else { G.players = G.players.filter(o => o !== q); this.away.set(q.uid, q); } }
    delete G.me.glide; for (const q of G.players) delete q.glide; for (const q of this.away.values()) delete q.glide;
    for (const r of ck.rooms) { const m = G.map.rooms[r.i]; if (!m) continue; const state = m.state; Object.assign(m, r, { waves: Sync.waves.in(r.waves) }); m.state = state; } for (const [id, own] of ck.own) { const o = G.object(id); if (o) o.own = { ...own, ...(o.own || {}) }; }
    [Modes.phase, Modes.t, Modes.stageWave, Modes.full] = ck.modes; G.nid = Math.max(ck.nid, ...Object.values(Sync.live).flatMap(L => [...L.keys()])) + 100; Combat.shots.clear(); Combat.hazards = []; Combat.lobs = []; Combat.zones = []; G.timers = [];
    for (const e of G.enemies) { delete e.glide; e.tg = null; e.z = 0; e.script = null; e.pause = 1.2; e.drift = true; e.immune = e.hidden = e.noTouch = e.guarding = false; e.cut = null; if (e.state !== 'idle') setState(e, 'chase'); } Sync.reset(); this.dirty = true; this.inSim(() => G.world(() => { this.repair(); UI.toast(`${G.me.name} is hosting now`, 'crown', '#ffd35a', 4000); })); this.startClock();
    for (const e of [...Net.roster]) if (!G.players.some(q => q.uid === e.uid)) { const p = Net.peers.get(e.peer); if (p && p.hi) this.playerJoined(e, p.hi); else Net.roster = Net.roster.filter(r => r !== e); }
  },
  /* Countdowns that lived only in the old host's browser are worked out again from what is on the floor. */
  repair() {
    const r = G.map.rooms.find(o => o.fallen && (o.type === 'boss' || Modes.arena)), boss = G.enemies.some(e => e.boss); G.hold = false; G.boss = G.enemies.find(e => e.boss) || null;
    if (G.over || !G.alive().length) { G.over = 'dead'; G.after(1, () => G.finish(false)); } else if (G.portal) { if (G.portal.go) G.descend(); } else if (Modes.arena) { if (Modes.phase === 'done') G.after(1, () => G.finish(true)); else if (Modes.phase === 'rest') G.after(1, () => Modes.exit(G.map.rooms[0], Modes.full)); }
    else if (r && !boss) { if (G.mode === 'trial' && G.floor === 6 || r.fallen === 'core') G.after(1, () => G.finish(true)); else if (r.fallen === 'hive') G.after(1, () => G.spawnBoss('core', r)); else G.after(1, () => G.openPortal(r)); }
  },

  /* ---------- Menus during a shared run ---------- */
  safe() { const p = G.me; return !G.boss && !(G.room && G.room.locked) && !G.enemies.some(e => e.alert && dist(e.x, e.y, p.x, p.y) < 300); },
  hud() {
    const p = G.me, h = UI.h, o = p.offer; UI.set('pick', o ? Input.label('choose') : '', v => { h.pick.hidden = !v; h.pick.innerHTML = `Choose an upgrade <kbd>${v}</kbd>`; });
    if (!o) this.snooze = false; else if (!UI.open && !p.dead && !G.over && !this.snooze && this.safe()) UI.choice();
    const mates = G.players.filter(q => q !== p); UI.set('party', mates.map(q => [q.id, q.name, q.form, Math.ceil(q.hp / q.maxHp * 40), q.dead].join()).join('|') + Net.host, () => { h.party.innerHTML = mates.map(q => `<div class="mate ${q.dead ? 'down' : ''}">${slimeImg(q.form, CHARACTERS[q.char].pal)}<span><b></b><i class="bar"><i style="width:${clamp(q.hp / q.maxHp * 100, 0, 100)}%"></i></i></span></div>`).join('') + (Net.host ? '' : '<div class="mate">Reconnecting</div>'); [...h.party.querySelectorAll('b')].forEach((b, i) => { b.textContent = mates[i].name; }); });
  },
};

/* ---------- Attaching to the game ---------- */
(function () {
  const tick = G.tick; G.tick = function (dt) { if (!this.coop) return tick.call(this, dt); if (this.guest) Coop.view(dt); else Coop.host(); };
  const command = G.command; G.command = function (name, ...a) { if (!this.guest) return Coop.hosting ? Coop.inSim(() => command.call(this, name, ...a)) : command.call(this, name, ...a); Net.send('cmd', [name, ...a], Net.host); if (name === 'take') this.me.offer = null; };
  const floor = G.startFloor; G.startFloor = function (f) { floor.call(this, f); if (Coop.hosting) Coop.dirty = true; };
  const finish = G.finish; G.finish = function (won) { this.p = this.me; if (Coop.hosting) { Coop.emit(['E', won ? 1 : 0]); Coop.flush(true); Coop.ended = true; Coop.stopClock(); Coop.mute++; try { finish.call(this, won); } finally { Coop.mute--; } Net.setMatch(null); return; } finish.call(this, won); };
  const update = UI.update; UI.update = function () { update.call(this); if (G.coop && G.me) Coop.hud(); else { this.set('pick', '', () => { this.h.pick.hidden = true; }); this.set('party', '', () => { this.h.party.innerHTML = ''; }); } };
  const back = UI.back; UI.back = function () { if (G.coop && this.screen === 'levelup') { Coop.snooze = true; return this.close(); } back.call(this); };
  const key = UI.key; UI.key = function (e) { if (G.coop && !this.open && G.state === 'play' && !G.over && e.code === Save.data.binds.choose && G.me.offer) { this.choice(); return true; } return key.call(this, e); };
  const check = Quests.check; Quests.check = function () { Coop.mute++; try { check.call(this); } finally { Coop.mute--; } };
  /* Key names belong to the reader's keyboard, not the host's. */
  const label = Input.label; Input.label = function (a) { return Coop.sim && !Coop.mute && Coop.hosting && G.actor !== G.me ? `{{${a}}}` : label.call(this, a); };
  const mine = s => typeof s === 'string' ? s.replace(/\{\{(\w+)\}\}/g, (_, a) => label.call(Input, a)) : s;

  /* While the host simulates, effects are also written down for the others. pack() turns the arguments into a message. */
  const wrap = (obj, name, code, pack, personal) => {
    const base = obj[name]; obj[name] = function (...a) {
      if (!Coop.sim || Coop.mute || !Coop.hosting) return base.apply(this, a); const who = G.actor, own = personal === true || (personal && personal(...a)), e = pack(...a);
      if (e) { if (!own) Coop.emit([code, ...e]); else if (!who) Coop.emit([code, ...e]); else if (who !== G.me) Coop.emit([code, ...e], who.id); }
      if (own && who && who !== G.me) return; if (code === 's' && who && who !== G.me && dist(who.x, who.y, G.me.x, G.me.y) > 260) return; if (code === 'T' || code === 'B') a = a.map(mine); Coop.mute++; try { return base.apply(this, a); } finally { Coop.mute--; }
    };
  };
  const num = a => a.map(v => typeof v === 'number' ? r2(v) : v); let sprites = null;
  wrap(FX, 'burst', 'b', (...a) => num(a)); wrap(FX, 'ring', 'r', (...a) => num(a)); wrap(FX, 'bolt', 'o', (...a) => num(a)); wrap(FX, 'text', 'x', (...a) => num(a)); wrap(FX, 'num', 'n', (...a) => num(a));
  wrap(FX, 'corpse', 'c', (im, x, y, s) => { if (!sprites) { sprites = new Map(); for (const k in SPR) SPR[k].forEach((c, i) => sprites.set(c, [k, i])); } const k = sprites.get(im); return k && [...k, r1(x), r1(y), s]; });
  wrap(FX, 'flash', 'f', (c, a) => [c, a], true); wrap(G, 'shake', 'h', n => [n], true); wrap(UI, 'toast', 'T', (...a) => a, true); wrap(UI, 'banner', 'B', (...a) => a, true); wrap(UI, 'feed', 'F', (...a) => a, true); wrap(UI, 'hurtFlash', 'H', () => [], true);
  const PRIVATE = ['level', 'pickup', 'gold', 'essence', 'deny', 'potion', 'evolve']; wrap(Snd, 'play', 's', n => ['move', 'click', 'hover'].includes(n) ? null : G.actor ? [n, Math.round(G.actor.x), Math.round(G.actor.y)] : [n], n => PRIVATE.includes(n));
  wrap(UI, 'show', 'S', (n, a = {}) => [n, a.o ? G.oid(a.o) : 0, a.f || 0], true);
  wrap(Save, 'rec', 'R', (...a) => a, true); wrap(Save, 'top', 'P', (...a) => a, true); wrap(Progress, 'unlock', 'U', id => [id], true); wrap(Progress, 'unlockChar', 'C', id => [id], true);
})();
