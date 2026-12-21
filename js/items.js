'use strict';
const Items = {
  uid: Date.now() % 1e9,
  roll(luck = 0, min) { let r = Progress.rollRarity(luck, LOOT_W); const ks = Object.keys(RARITY); if (min && ks.indexOf(r) < ks.indexOf(min)) r = min; return { id: pick(Object.keys(EQUIPMENT).filter(k => !EQUIPMENT[k].boss)), r, uid: this.uid++ }; },
  mods(it) { const o = {}, d = EQUIPMENT[it.id]; for (const k in d.mods) { const v = d.mods[k] * RARITY_MULT[it.r]; o[k] = STAT_INFO[k][1] ? Math.round(v * 1000) / 1000 : Math.round(v * 10) / 10; } return o; },
  price: it => RARITY_PRICE[it.r], sell: it => Math.round(RARITY_PRICE[it.r] * .2),
  give(it) {
    const p = G.p, d = EQUIPMENT[it.id]; Snd.play('pickup'); Save.rec('items', it.id);
    if (!p.equip[d.slot]) { p.equip[d.slot] = it; p.recalc(); UI.toast(`Equipped ${d.name}`, d.icon, RARITY[it.r].color); }
    else if (p.bag.length >= 12) { const g = this.sell(it); this.gold(g); UI.toast(`Bag full: ${d.name} sold for ${g} gold`, 'coin', '#ffd35a'); }
    else { p.bag.push(it); UI.toast(`${d.name} (${RARITY[it.r].name}) - open the bag with ${Input.label('inventory')}`, d.icon, RARITY[it.r].color); }
  },
  equip(i) { const p = G.p, it = p.bag[i]; if (!it) return; const s = EQUIPMENT[it.id].slot, old = p.equip[s]; p.equip[s] = it; if (old) p.bag[i] = old; else p.bag.splice(i, 1); p.recalc(); },
  unequip(s) { const p = G.p; if (!p.equip[s] || p.bag.length >= 12) return; p.bag.push(p.equip[s]); p.equip[s] = null; p.recalc(); },
  gold(n) { const p = G.p; p.gold += n; p.stats.gold += n; if (p.gold >= 300) Progress.unlock('rich'); },
  /* kinds: gold, essence, potion, crystal, shard, material, rage, haste, equip */
  drop(x, y, kind, o = {}) { const a = rand(TAU), s = rand(30, 95); G.pickups.push({ x, y, kind, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, z: 0, br: 3, r: 3, ...o }); },
  dropFor(e) {
    const p = G.p, f = G.floor, luck = p.m.luck, xp = e.def0.xp * (e.boss ? 1 : 1 + .3 * (f - 1)) * (e.elite ? 4 : 1) * (G.room && G.room.ev === 'surge' ? 1.3 : 1) * (e.small ? .4 : 1) * (e.eaten ? 1.5 : 1), ess = (e.boss ? 28 + f * 6 : e.elite ? 10 : rand(1.2, 2.4) + f * .25) * (e.small ? .4 : 1) * (e.eaten ? 2 : 1) * (G.room && G.room.ev === 'surge' && !e.boss ? 3 : 1), n = e.boss ? 14 : e.elite || e.def0.rare ? 6 : 2;
    for (let i = 0; i < n; i++) this.drop(e.x, e.y, 'essence', { xp: xp / n, ess: ess / n, species: i === 0 && ENEMIES[e.type] ? e.type : null, color: e.el ? ELEMENTS[e.el].color : '#b6ffa0' });
    const gold = e.boss ? 30 + f * 6 : e.elite ? 22 + f * 3 : chance(.45) ? randInt(2, 5) + f : 0; for (let g = gold; g > 0;) { const v = Math.min(g, e.boss ? 8 : 5); this.drop(e.x, e.y, 'gold', { v }); g -= v; }
    const part = (k, c = 1) => { for (let i = 0; i < c; i++) this.drop(e.x, e.y, 'part', { part: k }); };
    if (e.boss) { part('ancient', e.def0.raid ? 2 : 1); part('core'); if (e.echo) { this.drop(e.x, e.y, 'potion'); return; } const rel = Object.keys(EQUIPMENT).find(k => EQUIPMENT[k].boss === e.type); if (rel) this.drop(e.x, e.y, 'equip', { it: { id: rel, r: f >= 5 ? 'epic' : 'rare', uid: this.uid++ } }); }
    else if (e.elite || e.def0.rare) { part('core'); part(ENEMY_PART[e.type], 2); } else if (!e.small && chance(.3)) part(ENEMY_PART[e.type]);
    if (e.def0.rare) { this.drop(e.x, e.y, 'equip', { it: this.roll(luck + 1, 'rare') }); this.drop(e.x, e.y, 'crystal'); return; }
    if (e.boss) { this.drop(e.x, e.y, 'crystal'); this.drop(e.x, e.y, 'equip', { it: this.roll(luck + 1 + f * .3, e.def0.raid ? 'epic' : 'rare') }); this.drop(e.x, e.y, 'potion'); if (f >= 5) this.drop(e.x, e.y, 'shard'); if (e.def0.raid || (f > 1 && chance(.5))) this.drop(e.x, e.y, 'material'); return; }
    if (e.elite) { G.p.stats.elites++; this.drop(e.x, e.y, 'equip', { it: this.roll(luck + 1, 'uncommon') }); if (chance(.3)) this.drop(e.x, e.y, 'crystal'); if (chance(.35)) this.drop(e.x, e.y, 'material'); }
    else if (!e.small) { if (chance(.035 + luck * .006)) this.drop(e.x, e.y, 'potion'); if (chance(.02 + luck * .008)) this.drop(e.x, e.y, 'equip', { it: this.roll(luck) }); if (chance(.02)) this.drop(e.x, e.y, pick(['rage', 'haste'])); }
  },
  chest(o, rare) { const f = G.floor, l = G.p.m.luck + (rare ? 2 : .5); for (let i = 0; i < (rare ? 2 : 1); i++) this.drop(o.x, o.y + 8, 'equip', { it: this.roll(l + f * .2, rare ? 'rare' : 'uncommon') }); for (let i = 0; i < (rare ? 7 : 5); i++) this.drop(o.x, o.y + 8, 'gold', { v: 4 + f }); if (rare) this.drop(o.x, o.y + 8, 'material'); if (rare || chance(.35)) this.drop(o.x, o.y + 8, "crystal"); if (chance(.5)) this.drop(o.x, o.y + 8, 'potion'); },
  collect(k) {
    const p = G.p; switch (k.kind) {
      case 'gold': this.gold(Math.max(1, Math.round(k.v * (1 + p.m.goldPct)))); Snd.play('gold'); break;
      case 'essence': { const v = k.ess * (1 + p.m.essPct); p.essence += v; p.stats.essence += v; Snd.play('essence'); p.squashV += 1.5; FX.part(p.x, p.y - 8, 0, -30, .4, k.color, 2); if (k.species) Progress.absorb(k.species); Progress.gainXP(k.xp); break; }
      case 'potion': if (p.potions >= 5) { p.heal(p.maxHp * .25); Snd.play('potion'); } else { p.potions++; Snd.play('pickup'); UI.toast(`Health potion - drink with ${Input.label('potion')}`, 'potion', '#ff5a6e'); } break;
      case 'crystal': p.crystals++; Snd.play('pickup'); UI.toast('Evolution crystal', 'crystal', '#7ef0e0'); break;
      case 'shard': p.shards++; Snd.play('pickup'); UI.toast('Primordial shard: the last evolution needs one', 'gem', '#ffb03c'); break;
      case 'material': p.materials++; Snd.play('pickup'); p.pending.push('mutation'); break;
      case 'part': { const d = PARTS[k.part]; p.parts[k.part] = (p.parts[k.part] || 0) + 1; Snd.play('gold'); FX.text(p.x, p.y - 26, '+' + d.name, d.color); break; }
      case 'iron': p.ironT = 60; Snd.play('potion'); break; case 'moss': p.mossT = 60; Snd.play('potion'); break;
      case 'rage': p.rageT = 30; Snd.play('potion'); UI.toast('+30% damage for 30 seconds', 'sword', '#ff5a6e'); break;
      case 'haste': p.hasteT = 30; Snd.play('potion'); UI.toast('+20% speed for 30 seconds', 'boot', '#7ef0e0'); break;
      case 'equip': this.give(k.it); break;
    }
  },
  /* Loot is never fought over: in a party everyone gets a copy. */
  share(k) { G.everyone(() => this.collect(G.coop && k.it ? { ...k, it: { ...k.it, uid: this.uid++ } } : k)); },
  update(dt) {
    for (const k of G.pickups) {
      const p = G.closest(k.x, k.y) || G.me, rad = 30 * (1 + p.m.magnet);
      k.t += dt; if (Math.abs(k.vx) + Math.abs(k.vy) > 2) { G.map.move(k, k.vx * dt, k.vy * dt, 1); k.vx *= Math.exp(-4 * dt); k.vy *= Math.exp(-4 * dt); }
      if (k.t < .35 || p.dead) continue; const d = dist(k.x, k.y, p.x, p.y - 3);
      if (k.pull || d < rad) { k.pull = true; k.spd = Math.min(420, (k.spd || 60) + 600 * dt); const q = Math.min(1, k.spd * dt / (d || 1)); k.x += (p.x - k.x) * q; k.y += (p.y - 3 - k.y) * q; }
      if (d < p.r + 5) { k.done = true; this.share(k); }
    }
    G.pickups = G.pickups.filter(k => !k.done);
  },
  draw(g, k, cam, t) {
    const x = Math.round(k.x - cam.x), y = Math.round(k.y - cam.y - 3 - Math.abs(Math.sin(t * 3 + k.x)) * 3); g.fillStyle = 'rgba(6,3,14,.35)'; g.fillRect(x - 3, Math.round(k.y - cam.y), 6, 2);
    if (k.kind === 'essence') { const s = 2 + (Math.floor(t * 6 + k.x) % 2); g.globalAlpha = .45; g.drawImage(glow(k.color), x - 8, y - 8, 16, 16); g.globalAlpha = 1; g.fillStyle = k.color; g.fillRect(x - s, y - s + 1, s * 2, s * 2 - 2); g.fillRect(x - s + 1, y - s, s * 2 - 2, s * 2); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 1, 1, 1); return; }
    const d = k.kind === 'equip' ? EQUIPMENT[k.it.id] : k.kind === 'part' ? PARTS[k.part] : PICKUPS[k.kind], c = k.kind === 'equip' ? RARITY[k.it.r].color : d.color; if (k.kind !== 'gold' && k.kind !== 'part') { g.globalAlpha = .5; g.drawImage(glow(c), x - 14, y - 16, 28, 28); g.globalAlpha = 1; } const im = iconCanvas(d.icon, d.color); g.drawImage(im, x - 5, y - 8);
  },
};
