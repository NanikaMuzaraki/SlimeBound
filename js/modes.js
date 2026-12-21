'use strict';
/* Game modes. Survival and Boss Rush share one arena loop: wait, fight, rest. */
const Modes = {
  phase: 'wait', t: 0, stageWave: 0,
  get arena() { return !!MODES[G.mode].arena; },
  open(id) { const s = Save.data; return id === 'rush' ? Object.keys(BOSSES).some(k => s.bestiary[k]) : id === 'trial' ? PATHS.some(e => s.forms[e + 3]) : true; },
  setup(p) {
    if (G.mode === 'trial') { const el = G.trialEl; p.level = 10; p.form = el + 3; p.skills.trap = 2; p.skills[EVOLUTIONS[p.form].skill] = 2; p.slots = [EVOLUTIONS[p.form].skill, 'slam', 'trap']; p.crystals = 1; p.essence = 60; p.potions += 1; for (let i = 0; i < 2; i++) { const it = Items.roll(1, 'uncommon'); p.equip[EQUIPMENT[it.id].slot] = it; } p.recalc(); p.hp = p.maxHp; }
  },
  begin() {
    this.phase = 'wait'; this.t = 3; this.stageWave = 0; if (G.mode === 'trial' && G.floor === 4) for (const q of G.players) for (let i = 0; i < 6; i++) q.pending.push('level');
    if (G.mode === 'rush') { this.t = 2; G.everyone(p => { const want = RUSH[G.rush][2]; while (p.level < want) Progress.gainXP((Progress.need(p.level) - p.xp) / (1 + p.m.xpPct) + .01); p.essence += 45; p.crystals++; if (G.rush === 8) p.shards++; }); }
  },
  start() { return G.mode === 'trial' ? 4 : 1; },
  update(dt) {
    if (!this.arena || G.over || G.p.dead) return; const r = G.map.rooms[0], busy = G.enemies.length || G.boss;
    if (this.phase === 'wait') { this.t -= dt; if (this.t > 0 || (G.coop && this.t > -20 && G.players.some(q => !q.dead && q.offer))) return; this.phase = 'fight'; if (G.mode === 'rush') return G.spawnBoss(RUSH[G.rush][0], r);
      G.waves++; this.stageWave++; if (this.stageWave === 5) return G.spawnBoss(G.map.def.boss, r); const l = Array.from({ length: 4 + Math.min(5, G.waves >> 2) + G.loop }, () => G.map.rollEnemy()); l.elite = this.stageWave === 3; G.spawnWave(r, l, true); UI.toast(`Wave ${G.waves}`, 'sword', '#ff5a4a', 1500); Snd.play('cast'); return; }
    if (this.phase === 'fight' && !busy) {
      for (const k of G.pickups) k.pull = true;
      if (G.mode === 'rush') { for (const q of G.players) if (q.dead) q.revive(.4); if (++G.rush >= RUSH.length) { this.phase = 'done'; G.after(2.5, () => G.finish(true)); return; } return this.rest(r, G.rush % 3 === 0); }
      G.everyone(() => { Save.top('waves', G.waves); if (G.waves >= 10) Progress.unlock('wave10'); if (G.waves >= 25) Progress.unlock('wave25'); Progress.gainXP(8 + 7 * G.floor * (1 + G.loop)); }); for (const q of G.players) if (q.dead) q.revive(.4); Snd.play('clear'); if (this.stageWave === 5) return this.rest(r, true); this.phase = 'wait'; this.t = 2.4;
    }
  },
  rest(r, full) {
    this.phase = 'rest'; const at = (type, dx, dy) => G.map.objects.push({ type, room: 0, x: (r.cx + dx) * 16 + 8, y: (r.cy + dy) * 16 + 8, used: false }); at('chest', 0, -4); if (full) { at('fountain', -7, 0); at('merchant', 6, -3); at('forge', 6, 3); }
    this.full = full; for (const o of G.map.objects) G.oid(o); G.after(1, () => this.exit(r, full));
  },
  exit(r, full) {
    G.portal = { x: r.cx * 16 + 8, y: r.cy * 16 + 8, t: 0 }; Snd.play('portal'); UI.toast(full ? 'Rest, trade, then step through' : 'Step through when you are ready', 'gem', '#c98af0');
  },
  next() { if (G.mode === 'rush') return RUSH[G.rush][1]; if (G.mode === 'survival' && G.floor === 8) { G.loop++; return 1; } return G.floor + 1; },
  title() { const n = G.map.def.name; return G.mode === 'rush' ? [`Boss ${G.rush + 1} of ${RUSH.length}`, BOSSES[RUSH[G.rush][0]].name] : G.mode === 'survival' ? [n, `Waves ${G.waves + 1} to ${G.waves + 5}`] : [`Floor ${G.floor}: ${n}`, G.map.def.intro]; },
  goal() { return G.mode === 'survival' ? this.phase === 'rest' ? 'Rest, then step through' : `Wave ${G.waves}` : G.mode === 'rush' ? `Boss ${Math.min(RUSH.length, G.rush + 1)} of ${RUSH.length}` : ''; },
};
