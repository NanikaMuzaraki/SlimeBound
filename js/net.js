'use strict';
/* Rooms over Trystero: who is here, who is the host, and who takes over when the host leaves.
   Nothing here knows about the game. It reports to Coop (coop.js) and is idle until a room is joined.

   Authority. The host announces a claim every second: { term, match, n, age }. A new host always uses a higher term, so
   when two players both believe they are the host, both compare the same two claims with better() and exactly one steps down. */
const Net = {
  // The version is pinned because Trystero still changes its API between releases.
  URL: 'https://esm.sh/trystero@0.27.0', APP: 'slimebound-coop-1', PROTO: 1, MAX: 4, SEEK: 9000, SILENT: 6000,
  status: 'off', error: '', code: '', self: null, uid: null, role: null, host: null, term: 0, claim: null, hostSeen: 0, ping: 0,
  peers: new Map(), byes: new Set(), roster: [], match: null, electing: null, wire: null, run: 0, nextId: 1,

  /* ---------- Connection ---------- */
  /* The only part that touches Trystero. */
  async transport(code) {
    const T = await import(this.URL), room = T.joinRoom({ appId: this.APP }, code), actions = {};
    for (const c of ['ctl', 'in', 'cmd', 'st']) { actions[c] = room.makeAction(c); actions[c].onReceive(m => m.byteLength < (c === 'st' ? 4e6 : 2e4)); actions[c].onMessage((d, m) => this.receive(c, d, m.peerId, m.userId)); }
    room.onPeerJoin(({ peerId, userId }) => this.joined(peerId, userId), { replay: true }); room.onPeerLeave(({ peerId }) => this.gone(peerId)); room.onError(e => this.trouble(e));
    const me = await room.getSelf(); return { peer: me.peerId, uid: me.userId, send: (c, d, to) => actions[c].send(d, to ? { target: to } : undefined), ping: id => room.ping(id), leave: () => room.leave() };
  },
  clean: s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
  newCode: () => Array.from(crypto.getRandomValues(new Uint8Array(6)), v => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v % 32]).join(''),
  /* create: a brand new code, so there is nobody to look for. */
  async join(code, create) {
    if (this.status !== 'off') return; code = this.clean(code); if (code.length < 3) return this.fail('A room code needs at least 3 letters or numbers.');
    if (navigator.onLine === false) return this.fail('You are offline. Multiplayer needs an internet connection.');
    const run = ++this.run; Object.assign(this, { status: 'loading', error: '', code, role: null, host: null, term: 0, claim: null, match: null, electing: null, roster: [], nextId: 1, ping: 0 }); this.peers.clear(); this.changed();
    let wire; try { if (this.closing) await this.closing; wire = await this.transport(code); } catch (e) { console.warn('Multiplayer could not start', e); if (run === this.run) { this.status = 'off'; this.fail('Could not start multiplayer. Check your internet connection and try again.'); } return; }
    if (run !== this.run) { wire.leave(); return; }
    this.wire = wire; this.self = wire.peer; this.uid = wire.uid; this.status = 'seeking'; this.born = performance.now(); this.timer = setInterval(() => this.beat(), 1000);
    for (const id of this.peers.keys()) this.hello(id); if (create) this.become(1); this.changed();
  },
  leave(msg = '') {
    if (this.status === 'off') return; if (this.wire) { this.send('ctl', { k: 'bye' }); const w = this.wire; this.closing = Promise.resolve(w.leave()).catch(() => {}).then(() => { this.closing = null; }); }
    clearInterval(this.timer); this.run++; Object.assign(this, { status: 'off', wire: null, role: null, host: null, match: null, electing: null, roster: [], error: msg }); this.peers.clear(); Coop.left(); this.changed();
  },
  fail(msg) { this.error = msg; this.changed(); },
  trouble(e) {
    if (e.code === 'relay-failed') this.error = 'The meeting servers are not answering. Still trying.'; else if (e.code === 'peer-connect-failed') this.error = 'A player was found, but the two networks refuse to connect directly.'; else if (e.code === 'decrypt-failed' || e.code === 'handshake-failed') this.error = 'A player could not be verified.'; else return; this.changed();
  },
  send(chan, data, to) { if (this.wire) Promise.resolve(this.wire.send(chan, data, to)).catch(() => { /* the peer just left; gone() handles it */ }); },
  changed() { Lobby.refresh(); },

  /* ---------- Peers ---------- */
  joined(id, uid) { this.byes.delete(id); if (!this.peers.has(id)) this.peers.set(id, { id, uid, seen: performance.now(), hi: null }); if (this.wire) { this.hello(id); this.changed(); } },
  gone(id) {
    if (!this.peers.delete(id)) return; if (id === this.host) return this.lost();
    if (this.role === 'host') { const e = this.roster.find(r => r.peer === id); if (e) { this.roster = this.roster.filter(r => r !== e); Coop.playerLeft(e); this.announce(); } } this.changed();
  },
  hello(to) { this.send('ctl', { k: 'hi', v: this.PROTO, ...Coop.profile(), role: this.role, claim: this.role === 'host' ? this.mine() : null, age: Math.round(performance.now() - this.born) }, to); },
  receive(chan, d, from, uid) {
    if (!this.wire || this.byes.has(from)) return; if (!this.peers.has(from)) this.joined(from, uid); const p = this.peers.get(from); p.seen = performance.now(); d = Net.scrub(d);
    if (chan === 'ctl') { if (d && typeof d === 'object') this.control(d, p); return; }
    if (chan === 'st') { if (from === this.host && this.role === 'guest') { this.hostSeen = p.seen; Coop.snapshot(d); } return; }
    if (this.role === 'host') { const e = this.roster.find(r => r.peer === from); if (e) Coop.order(chan, d, e); }
  },
  /* Text from others ends up in menus, so markup is removed from everything on arrival. */
  scrub(v) { if (typeof v === 'string') return v.replace(/[<>]/g, ''); if (Array.isArray(v)) return v.map(Net.scrub); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) if (k !== '__proto__') o[k] = Net.scrub(v[k]); return o; } return v; },
  control(d, p) {
    if (d.k === 'hi') {
      if (d.v !== this.PROTO) return this.fail('Another player has a different version of the game. Everyone should refresh the page.');
      const first = !p.hi; p.hi = Coop.checkProfile(d); p.role = d.role; p.born = performance.now() - (Number.isFinite(d.age) ? d.age : 0); if (first) this.hello(p.id);
      if (p.id === this.host && this.role === 'guest' && d.role === 'guest') this.hostSeen = Math.min(this.hostSeen, performance.now() - this.SILENT + 2500); // it stepped down: its successor will be along
      if (d.claim) this.weigh(p.id, d.claim); if (this.role === 'host' && d.role !== 'host') this.admit(p); this.changed();
    } else if (d.k === 'roster') { this.weigh(p.id, d.claim); if (this.host === p.id && Array.isArray(d.list)) { this.roster = d.list.slice(0, 8); this.nextId = d.next || 1; this.match = d.match || null; if (!this.match) Coop.noMatch(); this.changed(); } }
    else if (d.k === 'full' && p.id === this.host) this.leave('That room is full. Four players is the limit.');
    else if (d.k === 'bye') { this.byes.add(p.id); this.gone(p.id); }
    else if (d.k === 'resync' && this.role === 'host') Coop.resend(p.id);
  },

  /* ---------- Host ---------- */
  mine() { return { term: this.term, match: !!this.match, n: this.roster.length, age: Math.floor((performance.now() - this.since) / 1000) }; },
  /* True when claim a beats claim b. Every player gets the same answer for the same two claims. */
  better(a, b) { for (const k of ['term', 'match', 'n', 'age']) if (+a[k] !== +b[k]) return +a[k] > +b[k]; return a.peer < b.peer; },
  weigh(id, c) {
    if (!c || !Number.isInteger(c.term) || c.term < 1 || !Number.isFinite(c.n) || !Number.isFinite(c.age)) return; const claim = { term: c.term, match: !!c.match, n: c.n, age: c.age, peer: id };
    if (id === this.host) { this.claim = claim; this.term = claim.term; this.hostSeen = performance.now(); return; }
    if (this.role === 'host') { if (this.better(claim, { ...this.mine(), peer: this.self })) { Coop.stepDown(); this.follow(id, claim); } else this.announce(id); }
    else if (!this.host || this.better(claim, { ...this.claim, peer: this.host })) this.follow(id, claim);
  },
  follow(id, claim) { Object.assign(this, { role: 'guest', host: id, claim, term: claim.term, status: 'on', electing: null, hostSeen: performance.now(), error: '' }); Coop.newHost(); this.hello(id); this.changed(); },
  become(term) {
    const old = this.roster; Object.assign(this, { role: 'host', host: this.self, term, status: 'on', electing: null, since: performance.now(), error: '' });
    this.roster = old.filter(r => r.peer !== this.self && this.peers.has(r.peer)); const me = old.find(r => r.peer === this.self) || { peer: this.self, uid: this.uid, id: this.nextId++ }; Object.assign(me, this.face(Coop.profile())); this.roster.unshift(me);
    if (!Coop.ready()) this.match = null; Coop.lead(old); for (const p of this.peers.values()) if (p.hi && p.role !== 'host') this.admit(p); this.announce(); this.changed();
  },
  face: h => ({ name: h.name, char: h.char }),
  admit(p) {
    let e = this.roster.find(r => r.peer === p.id); if (e) { Object.assign(e, this.face(p.hi)); return; }
    // the same person again: a second tab gets its own slime, a refreshed page gets the old one back
    let uid = p.uid; const twin = this.roster.find(r => r.uid === uid);
    if (twin) { const q = this.peers.get(twin.peer), live = twin.peer === this.self || (q && performance.now() - q.seen < 2500); p.wait = p.wait || performance.now(); if (live && performance.now() - p.wait < 4000) return; if (live) uid += '#' + p.id.slice(0, 6); else { this.roster = this.roster.filter(r => r !== twin); Coop.playerLeft(twin); this.peers.delete(twin.peer); } }
    if (this.roster.length >= this.MAX) return this.send('ctl', { k: 'full' }, p.id);
    e = { peer: p.id, uid, id: Coop.idFor(uid) || this.nextId++, ...this.face(p.hi) }; this.roster.push(e); Coop.playerJoined(e, p.hi); this.announce();
  },
  announce(to) { if (this.role === 'host') this.send('ctl', { k: 'roster', claim: this.mine(), list: this.roster, next: this.nextId, match: this.match }, to); },
  setMatch(m) { this.match = m; this.announce(); this.changed(); },

  /* ---------- Losing the host ---------- */
  lost() { const old = this.host; this.peers.delete(old); this.host = null; // if it was only slow, its next message brings it back
    if (this.role !== 'guest') return; this.electing = { list: this.roster.filter(r => r.peer !== old), t: performance.now() }; Coop.waiting(); this.elect(); this.changed(); },
  /* The longest-standing player still connected takes over. If they stay silent, the next one does. */
  elect() {
    const E = this.electing; if (!E) return; const L = E.list.filter(r => r.peer === this.self || this.peers.has(r.peer));
    // someone who has only just arrived has no game to continue, so they let the others go first
    if (L.length > 1 && L[0].peer === this.self && this.match && !Coop.ready() && !E.passed) { E.passed = true; E.list = [...L.slice(1), L[0]]; E.t = performance.now(); return; }
    if (!L.length || L[0].peer === this.self) return this.become(this.term + 1); if (performance.now() - E.t > 3500) { E.list = L.slice(1); E.t = performance.now(); this.elect(); }
  },
  beat() {
    const now = performance.now();
    if (this.role === 'host') { for (const p of [...this.peers.values()]) { if (now - p.seen > 15000) this.gone(p.id); else if (p.hi && p.role !== 'host') this.admit(p); } this.announce(); }
    else if (this.electing) this.elect();
    else if (this.role === 'guest') { if (now - this.hostSeen > this.SILENT) this.lost(); }
    else { const old = [...this.peers.values()].some(p => p.hi && (p.born < this.born - 50 || (Math.abs(p.born - this.born) <= 50 && p.id < this.self))), age = now - this.born; if (age > (old ? this.SEEK * 1.8 : this.SEEK)) this.become(1); }
    this.n = (this.n || 0) + 1; if (this.n % 3 === 0) this.hello(); if (this.n % 4 === 0 && this.role === 'guest' && this.host && this.wire.ping) Promise.resolve(this.wire.ping(this.host)).then(ms => { this.ping = Math.round(ms); }).catch(() => {});
    if (this.status === 'seeking') this.changed();
  },
};
addEventListener('pagehide', () => Net.leave());
