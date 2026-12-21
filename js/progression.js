'use strict';
/* Experience, level-up choices, absorption, mutations and achievements. */
const Progress = {
  pending: [],
  need: l => Math.round(20 + 12 * (l - 1) + 1.8 * (l - 1) * (l - 1)),
  gainXP(n) { const p = G.p; p.xp += n * (1 + p.m.xpPct); while (p.xp >= this.need(p.level)) { p.xp -= this.need(p.level); p.level++; p.recalc(); p.heal(p.maxHp * .15, true); this.pending.push('level'); p.happyT = 1.2; Snd.play('level'); FX.text(p.x, p.y - 30, 'LEVEL UP', '#ffe14a', 2); FX.ring(p.x, p.y, 50, '#ffe14a', .5, 3); if (p.level >= 5) this.unlock('growing'); if (p.level >= 10) this.unlockChar('swift'); } },
  absorb(species) {
    const p = G.p; p.absorbed[species] = (p.absorbed[species] || 0) + 1; p.stats.absorbed++; this.unlock('firstMeal');
    if (Object.keys(ENEMIES).every(k => (Save.data.bestiary[k] || 0) > 0)) this.unlock('gourmet');
    const id = Object.keys(MUTATIONS).find(k => MUTATIONS[k].src === species); if (!id) return;
    const lv = MUTATION_STEPS.filter(n => p.absorbed[species] >= n).length; if (lv > (p.mutations[id] || 0)) this.mutate(id);
  },
  mutate(id) { const p = G.p, u = MUTATIONS[id]; p.mutations[id] = Math.min(3, (p.mutations[id] || 0) + 1); p.recalc(); UI.toast(`Mutation: ${u.name} ${'I'.repeat(p.mutations[id])}`, u.icon, u.color); Snd.play('pickup'); FX.burst(p.x, p.y - 8, u.color, 20, 100); if (Object.keys(p.mutations).length >= 5) this.unlock('mutant'); },
  rollRarity(luck = 0) { return weighted(Object.keys(RARITY), k => RARITY[k].w * Math.pow({ common: 1, uncommon: 1.15, rare: 1.45, epic: 1.7, legendary: 1.9 }[k], luck) * (k === 'common' ? Math.pow(.85, luck) : 1)); },
  /* Upgrades this run can still take, including level-ups for known skills. */
  pool() {
    const p = G.p, out = UPGRADES.filter(u => (p.upgrades[u.id] || 0) < u.max);
    for (const id in p.skills) if (p.slots.includes(id) && p.skills[id] < 5) out.push({ id: 'skill:' + id, name: ABILITIES[id].name + ' +', cat: 'Skill', icon: ABILITIES[id].icon, r: p.skills[id] > 2 ? 'rare' : 'uncommon', max: 5, mods: {}, desc: `+25% damage and a faster cooldown. Level ${p.skills[id]} to ${p.skills[id] + 1}.`, el: ABILITIES[id].el });
    return out;
  },
  choices(n = 3) {
    const pool = this.pool(), res = [], p = G.p;
    for (let i = 0; i < n && pool.length; i++) { let r = this.rollRarity(p.m.luck), c = pool.filter(u => u.r === r && !res.includes(u)); if (!c.length) c = pool.filter(u => !res.includes(u)); if (!c.length) break; res.push(weighted(c, u => u.el ? (u.el === p.el ? 2.2 : p.el === 'none' ? 1 : .35) : 1)); }
    return res;
  },
  take(u) { const p = G.p; if (u.id.startsWith('skill:')) p.skills[u.id.slice(6)]++; else p.upgrades[u.id] = (p.upgrades[u.id] || 0) + 1; p.recalc(); },
  mutationChoices() { const p = G.p, all = Object.keys(MUTATIONS).filter(k => (p.mutations[k] || 0) < 3); return shuffle(all).sort((a, b) => (MUTATIONS[a].src ? 1 : 0) - (MUTATIONS[b].src ? 1 : 0) + rand(-1, 1)).slice(0, 3); },
  kills() { const t = Object.values(Save.data.bestiary).reduce((a, b) => a + b, 0); if (t >= 100) this.unlock('hunter'); },
  unlock(id) { const s = Save.data; if (s.ach[id]) return; s.ach[id] = 1; s.essence += ACHIEVEMENTS[id].reward; Save.write(); UI.toast(`Achievement: ${ACHIEVEMENTS[id].name} (+${ACHIEVEMENTS[id].reward} ancestral essence)`, ACHIEVEMENTS[id].icon, '#ffd35a', 4500); Snd.play('chest'); },
  unlockChar(id) { const s = Save.data; if (s.chars[id]) return; s.chars[id] = 1; Save.write(); UI.toast(`New starting slime: ${CHARACTERS[id].name}`, 'star', '#7ef0e0', 4500); },
};
