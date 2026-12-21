'use strict';
const Evo = {
  options() { const p = G.p, s = p.stage; if (s >= 5) return []; if (s === 1) return ['mature']; if (s === 2) return PATHS.map(e => e + 3); return [p.el + (s + 1)]; },
  reqs(key) {
    const p = G.p, r = STAGE_REQ[EVOLUTIONS[key].stage]; if (!r) return [];
    const l = [['Level', p.level, r.level], ['Essence', Math.floor(p.essence), r.essence]]; if (r.crystal) l.push(['Evolution crystal', p.crystals, r.crystal]); if (r.bosses) l.push(['Bosses defeated', p.stats.bosses, r.bosses]); if (r.shard) l.push(['Primordial shard', p.shards, r.shard]); return l;
  },
  ready(key) { return this.options().includes(key) && this.reqs(key).every(([, a, b]) => a >= b); },
  anyReady() { return this.options().some(k => this.ready(k)); },
  start(key) {
    const p = G.p, r = STAGE_REQ[EVOLUTIONS[key].stage]; p.essence -= r.essence; p.crystals -= r.crystal || 0; p.shards -= r.shard || 0;
    G.evo = { t: 0, from: p.form, to: key, dur: 2.3 }; Snd.play('evolve'); Combat.shots.items.forEach(s => { if (!s.mine) s.on = false; }); Combat.hazards = [];
  },
  finish(key) {
    const p = G.p, e = EVOLUTIONS[key]; p.form = key; p.recalc(); p.heal(p.maxHp * .5, true); p.inv = 2; p.happyT = 2; G.evo = null;
    const s = e.skill; p.skills[s] = p.skills[s] || 1; const i = e.stage === 2 ? 2 : e.stage === 3 ? 0 : e.stage === 4 ? 1 : 2; p.slots[i] = s; p.cd['s' + i] = 0;
    Save.data.forms[key] = 1; Save.write(); FX.flash('#ffffff', .9); FX.ring(p.x, p.y, 110, SLIME_PAL[p.pal][3], .7, 4); FX.burst(p.x, p.y - 8, SLIME_PAL[p.pal][3], 50, 200); G.shake(8);
    for (const en of G.enemies) if (dist(en.x, en.y, p.x, p.y) < 110) Combat.knock(en, p.x, p.y, 300);
    UI.banner(e.name, `New skill: ${ABILITIES[s].name} [${Input.label('skill' + (i + 1))}]`); if (e.stage >= 3) Progress.unlock('awaken'); if (e.stage === 5) Progress.unlock('ancient'); if (PATHS.every(q => Save.data.forms[q + 3])) Progress.unlock('allpaths');
  },
};
