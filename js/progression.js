'use strict';
/* Experience, level-up choices, absorption, mutations and achievements. */
const Progress = {
  /* Choices waiting for the current player. */
  get pending() { return G.p.pending; }, set pending(v) { G.p.pending = v; },
  need: l => Math.round(20 + 12 * (l - 1) + 1.8 * (l - 1) * (l - 1)),
  gainXP(n) { const p = G.p; p.xp += n * (1 + p.m.xpPct); while (p.xp >= this.need(p.level)) { p.xp -= this.need(p.level); p.level++; p.recalc(); p.heal(p.maxHp * .15, true); p.pending.push('level'); p.happyT = 1.2; Snd.play('level'); FX.text(p.x, p.y - 30, 'LEVEL UP', '#ffe14a', 2); FX.ring(p.x, p.y, 50, '#ffe14a', .5, 3); if (p.level >= 5) this.unlock('growing'); if (p.level >= 10) this.unlockChar('swift'); } },
  absorb(species, n = 1) {
    const p = G.p; p.absorbed[species] = (p.absorbed[species] || 0) + n; p.stats.absorbed++; Save.rec('total', 'eaten', 1); this.unlock('firstMeal');
    const id = Object.keys(MUTATIONS).find(k => MUTATIONS[k].src === species); if (!id) return;
    const lv = mutSteps(id).filter(n => p.absorbed[species] >= n).length; while (lv > (p.mutations[id] || 0)) this.mutate(id); UI.feed(species, id);
  },
  mutate(id) { const p = G.p, u = MUTATIONS[id]; p.mutations[id] = Math.min(3, (p.mutations[id] || 0) + 1); p.recalc(); UI.toast(`Mutation: ${u.name} ${'I'.repeat(p.mutations[id])}`, u.icon, u.color); Snd.play('pickup'); FX.burst(p.x, p.y - 8, u.color, 20, 100); if (Object.keys(p.mutations).length >= 5) this.unlock('mutant'); this.fuse(); },
  /* Two parents held together create a combination. */
  fuse() {
    const p = G.p; for (const k in FUSIONS) { const f = FUSIONS[k]; if (p.fusions[k] || !f.of.every(m => p.mutations[m])) continue; p.fusions[k] = 1; p.recalc(); Save.rec('fusions', k); UI.banner(f.name, `${MUTATIONS[f.of[0]].name} and ${MUTATIONS[f.of[1]].name} have combined`, 3600, 'event'); Snd.play('evolve'); FX.ring(p.x, p.y, 70, f.color, .6, 4); FX.burst(p.x, p.y - 8, f.color, 40, 160); this.unlock('fused'); }
  },
  rollRarity(luck = 0, W) { return weighted(Object.keys(RARITY), k => (W ? W[k] : RARITY[k].w) * Math.pow({ common: 1, uncommon: 1.15, rare: 1.45, epic: 1.7, legendary: 1.9 }[k], luck) * (k === 'common' ? Math.pow(.85, luck) : 1)); },
  skillCard(id) { const n = G.p.skills[id], a = ABILITIES[id]; return { id: 'skill:' + id, name: a.name + ' +', cat: 'Skill', icon: a.icon, r: n > 2 ? 'rare' : 'uncommon', max: 5, mods: {}, desc: `+25% damage and a faster cooldown. Level ${n} to ${n + 1}.`, el: a.el }; },
  /* An upgrade from its id. */
  card(id) { return id.startsWith('skill:') ? this.skillCard(id.slice(6)) : UPGRADES.find(u => u.id === id); },
  /* Upgrades this run can still take, including level-ups for known skills. */
  pool() {
    const p = G.p, out = UPGRADES.filter(u => (p.upgrades[u.id] || 0) < u.max);
    for (const id in p.skills) if (p.slots.includes(id) && p.skills[id] < 5) out.push(this.skillCard(id));
    return out;
  },
  choices(n = 3) {
    const pool = this.pool(), res = [], p = G.p;
    for (let i = 0; i < n && pool.length; i++) { let r = this.rollRarity(p.m.luck), c = pool.filter(u => u.r === r && !res.includes(u)); if (!c.length) c = pool.filter(u => !res.includes(u)); if (!c.length) break; res.push(weighted(c, u => u.el ? (u.el === p.el ? 2.2 : p.el === 'none' ? 1 : .35) : 1)); }
    return res;
  },
  roll(kind) { return kind === 'mutation' ? this.mutationChoices() : this.choices(3).map(u => u.id); },
  /* Turn the next waiting choice into three cards on the table: { kind, cards: [ids] }. */
  offer() { const p = G.p; if (p.offer || !p.pending.length) return; const kind = p.pending.shift(); if (kind === 'mutation') p.materials = Math.max(0, p.materials - 1); const cards = this.roll(kind); if (cards.length) p.offer = { kind, cards }; },
  take(u) { const p = G.p; if (u.id.startsWith('skill:')) p.skills[u.id.slice(6)]++; else p.upgrades[u.id] = (p.upgrades[u.id] || 0) + 1; p.recalc(); },
  mutationChoices() { const p = G.p, all = Object.keys(MUTATIONS).filter(k => (p.mutations[k] || 0) < 3 && (!MUTATIONS[k].trial || (p.trials || Save.data.trials)[MUTATIONS[k].trial]) && (k !== 'elemheart' || p.mutations[k])), out = [];
    while (out.length < 3 && all.length) { const k = weighted(all, k => RARITY[MUTATION_RARITY[k]].w * (MUTATIONS[k].src ? .5 : 1) * (MUTATIONS[k].syn ? (MUTATIONS[k].syn === p.el ? 2.5 : p.el === 'none' ? 1 : .4) : 1)); out.push(k); all.splice(all.indexOf(k), 1); } return out; },
  /* Achievements that follow from lifetime records. */
  noticed(group) {
    const s = Save.data; if (group === 'bestiary') { if (Object.values(s.bestiary).reduce((a, b) => a + b, 0) >= 100) this.unlock('hunter'); if (RAID_ORDER.every(k => s.bestiary[k])) this.unlock('fullraid'); }
    if (group === 'total' && s.total.eaten && Object.keys(ENEMIES).every(k => (s.bestiary[k] || 0) > 0)) this.unlock('gourmet'); if (group === 'forms' && PATHS.every(q => s.forms[q + 3])) this.unlock('allpaths');
  },
  unlock(id) { const s = Save.data; if (s.ach[id]) return; s.ach[id] = 1; s.essence += ACHIEVEMENTS[id].reward; Save.write(); UI.toast(`Achievement: ${ACHIEVEMENTS[id].name} (+${ACHIEVEMENTS[id].reward} ancestral essence)`, ACHIEVEMENTS[id].icon, '#ffd35a', 4500); Snd.play('chest'); },
  unlockChar(id) { const s = Save.data; if (s.chars[id]) return; s.chars[id] = 1; Save.write(); UI.toast(`New starting slime: ${CHARACTERS[id].name}`, 'star', '#7ef0e0', 4500); },
};
