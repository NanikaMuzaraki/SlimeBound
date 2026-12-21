'use strict';
/* Everything a player can order from a menu, by name. G.p is the player giving the order.
   Alone, or as the host, an order runs at once. A guest's order travels to the host and runs there, so every order checks its own arguments. */
const Cmd = {
  /* The object being used: it must exist, still work, and be within reach. */
  at(id, type) { const o = G.object(id), p = G.p; return o && o.type === type && !p.dead && dist(o.x, o.y, p.x, p.y) < 90 ? o : null; },

  take(i) { const p = G.p, o = p.offer; if (!o || !o.cards[i]) return; p.offer = null; if (o.kind === 'mutation') Progress.mutate(o.cards[i]); else { Progress.take(Progress.card(o.cards[i])); Snd.play('pickup'); } p.inv = Math.max(p.inv, .6); },
  reroll() { const p = G.p, o = p.offer; if (!o) return; if (p.rerolls) p.rerolls--; else if (p.essence >= 12) p.essence -= 12; else return; p.offer = { kind: o.kind, cards: Progress.roll(o.kind) }; },

  equip(uid) { const i = G.p.bag.findIndex(it => it.uid === uid); if (i >= 0) Items.equip(i); },
  unequip(slot) { if (EQUIP_SLOTS[slot]) Items.unequip(slot); },
  sell(uid) { const p = G.p, i = p.bag.findIndex(it => it.uid === uid); if (i < 0) return; Items.gold(Items.sell(p.bag[i])); p.bag.splice(i, 1); Snd.play('gold'); },
  setskill(i, id) { const p = G.p; if (![0, 1, 2].includes(i) || !Object.keys(p.skills).includes(id)) return; const j = p.slots.indexOf(id); if (j >= 0) { p.slots[j] = p.slots[i]; const c = p.cd['s' + j]; p.cd['s' + j] = p.cd['s' + i]; p.cd['s' + i] = c; } else p.cd['s' + i] = Math.max(p.cd['s' + i], 3); p.slots[i] = id; },
  evolve(key) { const p = G.p; if (Object.keys(EVOLUTIONS).includes(key) && !p.dead && !p.morph && !p.air && Evo.ready(key)) Evo.start(key); },

  stock(o, s = G.own(o)) { const f = G.floor, l = G.p.m.luck; s.reroll = s.reroll || 15; const goods = shuffle(SHOP_GOODS.slice(1)).slice(0, 2), infl = 1 + .1 * (f - 1); s.stock = [{ g: SHOP_GOODS[0], price: Math.round(SHOP_GOODS[0].price * infl) }, ...goods.map(g => ({ g, price: Math.round(g.price * infl) })), ...[0, 1, 2].map(() => { const it = Items.roll(l + f * .3); return { it, price: Math.round(Items.price(it) * infl) }; })]; },
  shop(id) { const o = this.at(id, 'merchant'); if (o && !G.own(o).stock) this.stock(o); },
  buy(id, i) {
    const o = this.at(id, 'merchant'), p = G.p, s = o && (G.own(o).stock || [])[i]; if (!s || s.sold || p.gold < s.price) return; p.gold -= s.price; s.sold = true; Snd.play('gold');
    if (s.it) return Items.give(s.it); const k = s.g.id + 'T'; if (['rage', 'haste', 'iron', 'moss'].includes(s.g.id)) p[k] = 60; else Items.collect({ kind: s.g.id });
  },
  restock(id) { const o = this.at(id, 'merchant'), p = G.p, s = o && G.own(o); if (!s || !s.stock || p.gold < s.reroll) return; p.gold -= s.reroll; s.reroll += 10; this.stock(o, s); },

  npc(id, a) {
    const o = this.at(id, 'npc'), p = G.p; if (!o) return; const s = G.own(o);
    if (a === 'tip' && o.npc === 'elder') { const T = NPCS.elder.tips; s.tip = ((s.tip ?? -1) + 1) % T.length; s.say = T[s.tip].replace('{devour}', Input.label('devour')); }
    if (a === 'gift' && o.npc === 'elder' && G.floor === 8 && !s.gift) { s.gift = 1; p.heal(p.maxHp); p.potions = Math.min(5, p.potions + 2); Snd.play('potion'); s.say = 'I thought so. Drink this, and take two for the road. You were always going to go back.'; }
    if (a === 'ask' && o.npc === 'guardian' && !s.offer) { s.offer = World.offer(); s.say = 'It is a small thing. My legs are statues.'; }
    if (a === 'accept' && s.offer && !(p.bounty && p.bounty.floor === G.floor)) { p.bounty = { ...s.offer }; s.say = 'Good. I will know when it is done.'; Snd.play('pickup'); }
  },
  trade(id, i) { const o = this.at(id, 'npc'); if (!o || o.npc !== 'keeper' || !TRADES[i] || !Craft.can(TRADES[i][0])) return; const [a, b] = TRADES[i]; Craft.pay(a); for (const k in b) Craft.add(k, b[k]); Snd.play('gold'); G.own(o).say = pick(['Exact. Good.', 'A fair trade.', 'It hums less now. Thank you.']); },
  teach(id, k) { const o = this.at(id, 'npc'), p = G.p; if (!o || o.npc !== 'ancient' || G.own(o).taught || !p.slots.includes(k) || p.skills[k] >= 5) return; const s = G.own(o); s.taught = 1; p.skills[k]++; Snd.play('level'); s.say = `${ABILITIES[k].name}. Yes. Like that, but with more of yourself in it.`; },
  /* The fusing pool. */
  make(i) { if (RECIPES[i] && this.byForge()) Craft.make(i); },
  temper(slot) { if (EQUIP_SLOTS[slot] && this.byForge()) Craft.temper(slot); },
  byForge() { const p = G.p; return G.map.objects.some(o => o.type === 'forge' && dist(o.x, o.y, p.x, p.y) < 90); },
};
/* How menus give orders. coop.js replaces G.command for guests. */
const order = (name, ...args) => G.command(name, ...args);
G.command = function (name, ...args) { return this.as(this.p, () => Cmd[name](...args)); };
