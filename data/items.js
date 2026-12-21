'use strict';
const EQUIP_SLOTS = { core: 'Core', gem: 'Gem', charm: 'Charm' };
/* Values are for Common quality and are multiplied by the item's rarity. */
const EQUIPMENT = {
  ancientcore: { name: 'Ancient Core', slot: 'core', icon: 'heart', color: '#ff7a8a', mods: { maxHp: 25 } },
  frozenheart: { name: 'Frozen Heart', slot: 'core', icon: 'shield', color: '#8fdcff', mods: { def: 3, resIce: .1 } },
  beatingcore: { name: 'Beating Core', slot: 'core', icon: 'heart', color: '#e04468', mods: { regen: .6, maxHp: 10 } },
  bubblecore: { name: 'Bubble Core', slot: 'core', icon: 'shield', color: '#7ef0e0', mods: { shield: 15 } },
  flamecrystal: { name: 'Flame Crystal', slot: 'gem', icon: 'flame', color: '#ff8a3c', mods: { fire: .15, burn: .1 } },
  frostcrystal: { name: 'Rime Crystal', slot: 'gem', icon: 'snow', color: '#8fdcff', mods: { ice: .15, chill: .1 } },
  venomgem: { name: 'Venom Gem', slot: 'gem', icon: 'drop', color: '#c98af0', mods: { poison: .15, venom: .1 } },
  lightningstone: { name: 'Lightning Stone', slot: 'gem', icon: 'bolt', color: '#ffe14a', mods: { asPct: .1, thunder: .1 } },
  ragestone: { name: 'Rage Stone', slot: 'gem', icon: 'sword', color: '#ff5a6e', mods: { atkPct: .12 } },
  goldencrown: { name: 'Golden Crown', slot: 'charm', icon: 'crown', color: '#ffd35a', mods: { goldPct: .3, luck: .3 } },
  batcharm: { name: 'Bat Charm', slot: 'charm', icon: 'boot', color: '#a784dc', mods: { spdPct: .06, dashCd: .06 } },
  hunterseye: { name: "Hunter's Eye", slot: 'charm', icon: 'eye', color: '#ffe14a', mods: { crit: .05, critDmg: .15 } },
  leechtooth: { name: 'Leech Tooth', slot: 'charm', icon: 'skull', color: '#ff7a8a', mods: { lifesteal: .015 } },
  magesigil: { name: 'Mage Sigil', slot: 'charm', icon: 'star', color: '#ff6ae0', mods: { cdr: .05, skillDmg: .1 } },
};
const RARITY_MULT = { common: 1, uncommon: 1.5, rare: 2.1, epic: 2.9, legendary: 4 };
const RARITY_PRICE = { common: 30, uncommon: 50, rare: 85, epic: 135, legendary: 210 };
const PICKUPS = {
  gold: { icon: 'coin', color: '#ffd35a' }, potion: { icon: 'potion', color: '#ff5a6e', name: 'Health potion' }, crystal: { icon: 'crystal', color: '#7ef0e0', name: 'Evolution crystal' },
  shard: { icon: 'gem', color: '#ffb03c', name: 'Primordial shard' }, material: { icon: 'dna', color: '#c98af0', name: 'Mutation material' },
  rage: { icon: 'sword', color: '#ff5a6e', name: 'Damage boost' }, haste: { icon: 'boot', color: '#7ef0e0', name: 'Speed boost' },
};
const SHOP_GOODS = [
  { id: 'potion', name: 'Health potion', icon: 'potion', color: '#ff5a6e', price: 22, desc: 'Restores 40% HP when you drink it.' },
  { id: 'crystal', name: 'Evolution crystal', icon: 'crystal', color: '#7ef0e0', price: 70, desc: 'Needed for elemental evolutions.' },
  { id: 'material', name: 'Mutation material', icon: 'dna', color: '#c98af0', price: 85, desc: 'Choose one of three mutations.' },
  { id: 'rage', name: 'Rage tonic', icon: 'sword', color: '#ff5a6e', price: 20, desc: '+30% damage for 60 seconds.' },
  { id: 'haste', name: 'Slick tonic', icon: 'boot', color: '#7ef0e0', price: 18, desc: '+20% speed for 60 seconds.' },
];
