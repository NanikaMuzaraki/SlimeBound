'use strict';
/* The multiplayer screen, invite links, and what the pause and results screens say in a shared run. */
const Lobby = {
  mode: 'adventure', corruption: 0, el: null, copied: false, name: '',
  /* Opening an invite link joins its room. The Game Holder website also sends the player's name, used for this visit only, and host=1 to
     the one player who should open the room. If a match is already running there, Net makes that player a guest as usual. */
  boot() { let code = '', host = false; try { const q = new URLSearchParams(location.search), n = q.get('name'); code = Net.clean(q.get('room')); host = q.get('host') === '1'; if (n) this.name = Coop.checkProfile({ name: n }).name; } catch (e) { /* no link */ } if (code.length >= 3) { UI.show('coop', { code }); Net.join(code, host); } },
  link() { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('room', Net.code); return u.href; },
  /* Keep the address in step, so refreshing the page returns to the room. */
  address() { try { const u = new URL(location.href), on = Net.status !== 'off'; if ((u.searchParams.get('room') || '') === (on ? Net.code : '')) return; if (on) u.searchParams.set('room', Net.code); else u.searchParams.delete('room'); history.replaceState(null, '', u.href); } catch (e) { /* not allowed for this kind of address */ } },
  /* Drawn again only when something really changed, so a click or the keyboard focus is never lost to a redraw. */
  key() { return UI.views.coop.call(UI).replace(/<p class="net.*?<\/p>/, '') + JSON.stringify(Net.roster) + Net.error; },
  refresh() {
    this.address(); if (!UI.open || UI.screen !== 'coop') return; const s = UI.el.querySelector('.net'); if (this.key() === this.drawn) { if (s) { const [c, t] = this.status(); s.className = 'net ' + c; s.lastChild.data = t; } return; }
    const a = document.activeElement, id = a && a.dataset && a.dataset.a, n = $('#co-name'), c = $('#co-code'), typed = Net.status === 'off' && n && [n.value, c.value, a && a.id]; UI.redraw();
    if (typed && $('#co-name')) { $('#co-name').value = typed[0]; $('#co-code').value = typed[1]; if (typed[2] === 'co-name' || typed[2] === 'co-code') $('#' + typed[2]).focus(); }
    if (id) { const b = [...UI.el.querySelectorAll('[data-a]')].find(e => e.dataset.a === id); if (b) b.focus({ preventScroll: true }); }
  },
  status() {
    if (Net.status === 'loading') return ['wait', 'Connecting']; if (Net.status === 'seeking') { const s = Math.max(1, Math.ceil((Net.SEEK - (performance.now() - Net.born)) / 1000)); return ['wait', `Looking for players in this room. It opens as yours in ${s} s`]; }
    if (Net.electing || !Net.host) return ['wait', 'The host left. Choosing a new one']; if (Net.role === 'host') return ['ok', Net.roster.length > 1 ? 'Connected. You are the host' : 'Room open. Waiting for friends']; return ['ok', `Connected${Net.ping ? ` (${Net.ping} ms)` : ''}`];
  },
  chars() { const d = Save.data; return `<div class="tabs">${Object.entries(CHARACTERS).filter(([k]) => d.chars[k]).map(([k, v]) => `<button class="tab ${k === d.lastChar ? 'on' : ''}" data-a="cochar:${k}">${v.name}</button>`).join('')}</div>`; },
  /* Text typed by players is added as text, never as markup. */
  names() { UI.el.querySelectorAll('[data-name]').forEach(b => { const r = Net.roster[+b.dataset.name]; if (r) b.textContent = r.name; }); const n = $('#co-name'); if (n) n.value = this.name || Save.data.name; },
  saveName() { const n = $('#co-name'); if (n) { this.name = ''; Save.data.name = Coop.checkProfile({ name: n.value }).name; if (!n.value.trim()) Save.data.name = ''; Save.write(); } },
};
Object.assign(UI.views, {
  coop() {
    const d = Save.data, on = Net.status !== 'off', live = G.state === 'play', err = Net.error ? '<p class="warn" id="co-err"></p>' : '', shut = live && !Coop.ended && this.args.pause ? 'back' : 'close';
    if (!on) return `<div class="panel slim coop">${head('Multiplayer')}<p>Up to four slimes in one dungeon. Every mode works, and all loot is shared.</p><label class="field"><span>Your name</span><input id="co-name" maxlength="12" autocomplete="off" placeholder="Slime"></label><label class="field"><span>Room code</span><input id="co-code" maxlength="10" autocomplete="off" spellcheck="false" placeholder="Leave empty for a new room"></label>${err}<button class="btn go" data-a="cojoin">Join / Create Room</button><p class="dim">Players connect straight to each other, so everyone in a room can see the others' internet address. Play with people you trust.</p></div>`;
    const [cls, text] = Lobby.status(), host = Net.role === 'host', m = Net.match, els = PATHS.filter(e => d.forms[e + 3]), mode = Modes.open(Lobby.mode) ? Lobby.mode : 'adventure', el = els.includes(Lobby.el) ? Lobby.el : els[0]; Lobby.mode = mode; Lobby.el = el;
    return `<div class="panel wide coop">${head('Multiplayer', `<em class="code">${Net.code}</em>`, shut)}<div class="cols2 scroll"><section><p class="net ${cls}"><i></i>${text}</p>${err}<h3>Players ${Net.roster.length}/${Net.MAX}</h3>${Net.roster.map((r, i) => `<div class="row ${r.peer === Net.self ? 'on' : ''}">${slimeImg('baby', (CHARACTERS[r.char] || CHARACTERS.baby).pal)}<span><b data-name="${i}"></b>${r.peer === Net.self ? '<small>You</small>' : ''}</span>${r.peer === Net.host ? `<em class="host">${iconHTML('crown', '#ffd35a')}Host</em>` : ''}</div>`).join('') || '<p class="dim">Nobody yet.</p>'}<button class="btn" data-a="coinvite">${Lobby.copied ? 'Copied' : 'Copy Invite Link'}</button>${location.protocol === 'file:' ? '<p class="dim">This page is a file on your computer, so its link will not open for anyone else. Share the room code, or put the game online first.</p>' : ''}</section>
    <section><h3>Match</h3><p>${m ? `${(MODES[m.mode] || MODES.adventure).name}, floor ${m.floor | 0}: in progress` : 'Not started'}</p>${live ? '' : `<h3>Your slime</h3>${Lobby.chars()}${m ? '<p class="dim">Joining the match.</p>' : host ? `<h3>Mode</h3><div class="tabs">${Object.entries(MODES).map(([k, v]) => `<button class="tab ${k === mode ? 'on' : ''}" data-a="comode:${k}" ${Modes.open(k) ? '' : 'disabled'}>${v.name}</button>`).join('')}</div>${mode === 'trial' ? `<div class="tabs">${els.map(e => `<button class="tab ${e === el ? 'on' : ''}" data-a="coel:${e}">${ELEMENTS[e].name}</button>`).join('')}</div>` : ''}${mode === 'adventure' && d.corruption ? `<h3>Corruption</h3><div class="tabs">${Array.from({ length: d.corruption + 1 }, (_, i) => `<button class="tab ${i === Lobby.corruption ? 'on' : ''}" data-a="cocorr:${i}">${i}</button>`).join('')}</div>` : ''}<button class="btn go" data-a="costart">Start the match</button>` : '<p class="dim">The host picks the mode and starts the match.</p>'}`}<button class="btn danger" data-a="coleave">Leave Room</button></section></div></div>`;
  },
});
Object.assign(UI.act, {
  cojoin() { Lobby.saveName(); const code = Net.clean($('#co-code').value); if (code) Net.join(code); else Net.join(Net.newCode(), true); },
  coleave() { Net.leave(); if (G.state === 'menu') this.show('coop'); },
  coinvite() { const s = Lobby.link(), done = () => { Lobby.copied = true; this.redraw(); setTimeout(() => { Lobby.copied = false; Lobby.refresh(); }, 1800); }; const old = () => { const t = document.createElement('textarea'); t.value = s; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); done(); }; if (navigator.clipboard) navigator.clipboard.writeText(s).then(done, old); else old(); },
  cochar(k) { if (!Save.data.chars[k]) return; Save.data.lastChar = k; Save.write(); const me = Net.roster.find(r => r.peer === Net.self); if (me) me.char = k; Net.hello(); Net.announce(); this.redraw(); },
  comode(k) { if (Modes.open(k)) Lobby.mode = k; this.redraw(); }, coel(e) { Lobby.el = e; this.redraw(); }, cocorr(n) { Lobby.corruption = +n; this.redraw(); },
  costart() { if (Net.role === 'host' && !Net.match) Coop.start(Lobby.mode, Lobby.mode === 'adventure' ? Math.min(Lobby.corruption, Save.data.corruption) : 0, Lobby.mode === 'trial' ? Lobby.el : null); },
  coparty() { G.quit(); this.show('coop'); },
});
(function () {
  const show = UI.show; UI.show = function (n, a, k) { show.call(this, n, a, k); if (n !== 'coop') return; Lobby.drawn = Lobby.key(); Lobby.names(); const e = $('#co-err'); if (e) e.textContent = Net.error; const c = $('#co-code'); if (c && a && a.code) c.value = a.code; for (const i of [c, $('#co-name')]) if (i) i.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') this.act.cojoin.call(this); if (ev.key === 'Escape') this.back(); }); };
  const pause = UI.views.pause; UI.views.pause = function () { if (!G.coop) return pause.call(this); return `<div class="panel slim"><h2>Menu</h2><p class="dim">The dungeon keeps going while this is open.</p><button class="btn go" data-a="close">Resume</button><button class="btn" data-a="sub:inventory">Inventory</button><button class="btn" data-a="sub:evolve">Evolution tree</button><div class="duo"><button class="btn" data-a="sub:map">Map</button><button class="btn" data-a="sub:journal">Journal</button></div><div class="duo"><button class="btn" data-a="sub:coop">Party</button><button class="btn" data-a="sub:settings">Settings</button></div><button class="btn danger" data-a="coleave">Leave Room</button></div>`; };
  const results = UI.views.results; UI.views.results = function (a) { const s = results.call(this, a); return G.coop ? s.replace(/<button class="btn go" data-a="again">.*?<\/button><button class="btn" data-a="title">.*?<\/button>/, '<button class="btn go" data-a="coparty">Back to the party</button><button class="btn" data-a="coleave">Leave Room</button>') : s; };
  // leaving the lobby screen for the title screen keeps the room; starting a solo run closes it
  const begin = UI.enterGame; UI.enterGame = function () { if (!G.coop && Net.status !== 'off') Net.leave(); begin.call(this); };
})();
