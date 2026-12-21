'use strict';
const EQUIP_SLOTS = { core: 'Core', gem: 'Gem', charm: 'Charm', relic: 'Relic' };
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
  // Relics: boss is who drops it. Relics never appear as ordinary loot.
  gatebone: { name: "Gatekeeper's Femur", slot: 'relic', boss: 'gatekeeper', icon: 'skull', color: '#e9e4d0', mods: { thorns: .2, atkPct: .04 } },
  sporecrown: { name: 'Spore Crown', slot: 'relic', boss: 'overlord', icon: 'crown', color: '#f58a72', mods: { regen: .6, maxHp: 10 } },
  queenfang: { name: 'Spider Queen Fang', slot: 'relic', boss: 'queen', icon: 'drop', color: '#c4f04a', mods: { venom: .1, poison: .12, crit: .02 } },
  golemcore: { name: 'Ancient Golem Core', slot: 'relic', boss: 'ancient', icon: 'gem', color: '#5fe0d8', mods: { def: 2.5, dr: .02 } },
  flameheart: { name: 'Flame Heart', slot: 'relic', boss: 'behemoth', icon: 'heart', color: '#ff8a3c', mods: { burn: .08, atkPct: .07 } },
  tyrantcrown: { name: "Tyrant's Crown", slot: 'relic', boss: 'tyrant', icon: 'crown', color: '#8fdcff', mods: { chill: .08, shield: 12 } },
  brokenoath: { name: 'Broken Oath', slot: 'relic', boss: 'guardian', icon: 'star', color: '#ff4ad0', mods: { elem: .09, cdr: .03 } },
  monstercrown: { name: 'Monster Crown', slot: 'relic', boss: 'craft', icon: 'crown', color: '#ffd35a', mods: { elem: .08, luck: .4, crit: .02 } },
};
/* Drop chances for ordinary loot. */
const LOOT_W = { common: 65, uncommon: 23, rare: 9, epic: 2.5, legendary: .5 };
const RARITY_MULT = { common: 1, uncommon: 1.5, rare: 2.1, epic: 2.9, legendary: 4 };
const RARITY_PRICE = { common: 30, uncommon: 50, rare: 85, epic: 135, legendary: 210 };
const PICKUPS = {
  gold: { icon: 'coin', color: '#ffd35a' }, potion: { icon: 'potion', color: '#ff5a6e', name: 'Health potion' }, crystal: { icon: 'crystal', color: '#7ef0e0', name: 'Evolution crystal' },
  shard: { icon: 'gem', color: '#ffb03c', name: 'Primordial shard' }, material: { icon: 'dna', color: '#c98af0', name: 'Mutation material' },
  rage: { icon: 'sword', color: '#ff5a6e', name: 'Damage boost' }, haste: { icon: 'boot', color: '#7ef0e0', name: 'Speed boost' }, part: { icon: 'gem', color: '#fff', name: 'Material' },
};
const SHOP_GOODS = [
  { id: 'potion', name: 'Health potion', icon: 'potion', color: '#ff5a6e', price: 22, desc: 'Restores 40% HP when you drink it.' },
  { id: 'crystal', name: 'Evolution crystal', icon: 'crystal', color: '#7ef0e0', price: 70, desc: 'Needed for elemental evolutions.' },
  { id: 'material', name: 'Mutation material', icon: 'dna', color: '#c98af0', price: 85, desc: 'Choose one of three mutations.' },
  { id: 'rage', name: 'Rage tonic', icon: 'sword', color: '#ff5a6e', price: 20, desc: '+30% damage for 60 seconds.' },
  { id: 'haste', name: 'Slick tonic', icon: 'boot', color: '#7ef0e0', price: 18, desc: '+20% speed for 60 seconds.' },
  { id: 'iron', name: 'Iron tonic', icon: 'shield', color: '#8ab4ff', price: 20, desc: '25% less damage taken for 60 seconds.' },
  { id: 'moss', name: 'Moss tonic', icon: 'heart', color: '#86ea78', price: 24, desc: 'Regrow 1.5% of your health per second for 60 seconds.' },
];

/* Crafting materials. ENEMY_PART says which creature leaves what. */
const PARTS = {
  bone: { name: 'Bone fragment', icon: 'skull', color: '#e9e4d0' }, scale: { name: 'Monster scale', icon: 'shield', color: '#8ac46a' }, gland: { name: 'Toxic gland', icon: 'drop', color: '#c4f04a' },
  dust: { name: 'Elemental crystal', icon: 'gem', color: '#8fdcff' }, core: { name: 'Monster core', icon: 'heart', color: '#ff8a3c' }, ancient: { name: 'Ancient essence', icon: 'star', color: '#ffd35a' },
};
const ENEMY_PART = { mushroom: 'gland', skeleton: 'bone', spider: 'gland', goblin: 'bone', bat: 'bone', golem: 'core', mage: 'dust', ember: 'dust', frost: 'dust', spark: 'dust', wolf: 'scale', ghost: 'dust', salamander: 'scale', magma: 'core', frostwolf: 'scale', crawler: 'gland', drake: 'scale' };
/* make: an equipment id (made at rarity r) or a pickup kind. */
const RECIPES = [
  { make: 'potion', cost: { gland: 2, bone: 1 } },
  { make: 'material', cost: { gland: 3, scale: 2, core: 1 } },
  { make: 'beatingcore', r: 'rare', cost: { gland: 4, core: 1 } },
  { make: 'frozenheart', r: 'rare', cost: { dust: 3, scale: 2 } },
  { make: 'flamecrystal', r: 'rare', cost: { dust: 4, bone: 2 } },
  { make: 'venomgem', r: 'rare', cost: { gland: 5, bone: 2 } },
  { make: 'lightningstone', r: 'rare', cost: { dust: 4, scale: 2 } },
  { make: 'monstercrown', r: 'epic', cost: { ancient: 3, core: 3 } },
];
/* Price of raising an equipped item to the next rarity. */
const TEMPER = { uncommon: { gold: 40, crystals: 1 }, rare: { gold: 90, crystals: 2, core: 1 }, epic: { gold: 180, crystals: 3, core: 2 }, legendary: { gold: 360, crystals: 4, ancient: 2 } };
