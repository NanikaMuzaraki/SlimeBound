'use strict';
const COST_INFO = { gold: ['Gold', 'coin', '#ffd35a'], crystals: ['Evolution crystal', 'crystal', '#7ef0e0'], essence: ['Essence', 'drop', '#b6ffa0'], materials: ['Mutation material', 'dna', '#c98af0'] };
const Craft = {
  have(k) { const p = G.p; return Math.floor(COST_INFO[k] ? p[k] : p.parts[k] || 0); },
  can(cost) { return Object.keys(cost).every(k => this.have(k) >= cost[k]); },
  add(k, n) { const p = G.p; if (k === 'materials' && n > 0) { for (let i = 0; i < n; i++) Items.collect({ kind: 'material' }); return; } if (COST_INFO[k]) p[k] += n; else p.parts[k] = (p.parts[k] || 0) + n; },
  pay(cost) { for (const k in cost) this.add(k, -cost[k]); },
  count() { const t = Save.data.total; t.crafts = (t.crafts || 0) + 1; Save.write(); Snd.play('chest'); },
  make(i) { const r = RECIPES[i]; if (!this.can(r.cost)) return; this.pay(r.cost); if (EQUIPMENT[r.make]) Items.give({ id: r.make, r: r.r, uid: Items.uid++ }); else Items.collect({ kind: r.make }); this.count(); },
  next(it) { const k = Object.keys(RARITY); return k[k.indexOf(it.r) + 1]; },
  temper(slot) { const p = G.p, it = p.equip[slot], n = it && this.next(it); if (!n || !this.can(TEMPER[n])) return; this.pay(TEMPER[n]); it.r = n; p.recalc(); this.count(); if (n === 'legendary') Progress.unlock('smith'); },
  costHTML(cost) { return `<span class="cost">${Object.keys(cost).map(k => { const I = COST_INFO[k] || [PARTS[k].name, PARTS[k].icon, PARTS[k].color], ok = this.have(k) >= cost[k]; return `<span class="${ok ? 'ok' : ''}" title="${I[0]}">${iconHTML(I[1], I[2])}${this.have(k)}/${cost[k]}</span>`; }).join('')}</span>`; },
};
