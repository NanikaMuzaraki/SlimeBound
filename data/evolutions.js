'use strict';
/* mods replace the previous stage's mods; they do not add up. */
const STAGE_REQ = { 2: { level: 3, essence: 20 }, 3: { level: 6, essence: 60, crystal: 1 }, 4: { level: 11, essence: 130, crystal: 1, bosses: 2 }, 5: { level: 18, essence: 260, crystal: 2, shard: 1 } };
const STAGE_NAME = { 1: 'Baby', 2: 'Mature', 3: 'Elemental', 4: 'Advanced', 5: 'Ancient' };
const EVOLUTIONS = {
  baby: { name: 'Baby Slime', el: 'none', stage: 1, mods: {}, passive: 'None yet. Go and eat something.', skill: null },
  mature: { name: 'Mature Slime', el: 'none', stage: 2, mods: { hpPct: .2, atkPct: .2, regen: .5 }, passive: 'Slow natural regeneration.', skill: 'trap' },
  fire3: { name: 'Fire Slime', el: 'fire', stage: 3, mods: { hpPct: .25, atkPct: .5, fire: .2, resFire: .4, resIce: -.15 }, passive: 'Attacks burn. Your bounce leaves a flame trail.', skill: 'flameburst' },
  fire4: { name: 'Magma Slime', el: 'fire', stage: 4, mods: { hpPct: .4, atkPct: .8, fire: .4, resFire: .6, resIce: -.15 }, passive: 'Attacks hurl an ember. Burning enemies explode when they die.', skill: 'inferno' },
  fire5: { name: 'Ancient Inferno', el: 'fire', stage: 5, mods: { hpPct: .6, atkPct: 1.25, fire: .7, resFire: .8, resIce: -.15 }, passive: 'You leave fire wherever you move.', skill: 'meteor' },
  ice3: { name: 'Ice Slime', el: 'ice', stage: 3, mods: { hpPct: .45, atkPct: .3, def: 4, ice: .2, resIce: .4, resFire: -.15 }, passive: 'Attacks chill. Three chills freeze an enemy solid.', skill: 'iceshards' },
  ice4: { name: 'Glacier Slime', el: 'ice', stage: 4, mods: { hpPct: .7, atkPct: .55, def: 8, ice: .4, resIce: .6, resFire: -.15 }, passive: 'Attacks launch a shard. A slowing aura surrounds you.', skill: 'frostnova' },
  ice5: { name: 'Ancient Frost', el: 'ice', stage: 5, mods: { hpPct: 1, atkPct: .9, def: 14, ice: .7, resIce: .8, resFire: -.15 }, passive: 'Frozen enemies take 60% more damage.', skill: 'blizzard' },
  poison3: { name: 'Poison Slime', el: 'poison', stage: 3, mods: { hpPct: .35, atkPct: .3, poison: .3, resPoison: .5, critDmg: -.15 }, passive: 'Attacks poison, and poison stacks.', skill: 'toxicglob' },
  poison4: { name: 'Plague Slime', el: 'poison', stage: 4, mods: { hpPct: .55, atkPct: .55, poison: .6, resPoison: .8, lifesteal: .02, critDmg: -.15 }, passive: 'Hits leave toxic puddles behind.', skill: 'poisoncloud' },
  poison5: { name: 'Ancient Blight', el: 'poison', stage: 5, mods: { hpPct: .8, atkPct: .85, poison: 1, resPoison: 1, lifesteal: .03, critDmg: -.15 }, passive: 'Poison spreads to nearby enemies on death.', skill: 'plague' },
  thunder3: { name: 'Thunder Slime', el: 'thunder', stage: 3, mods: { hpPct: .2, atkPct: .3, asPct: .25, def: -1, thunder: .2, resThunder: .4 }, passive: 'Attacks arc to a second enemy.', skill: 'chainbolt' },
  thunder4: { name: 'Storm Slime', el: 'thunder', stage: 4, mods: { hpPct: .35, atkPct: .55, asPct: .45, spdPct: .1, def: -2, thunder: .4, resThunder: .6 }, passive: 'Your bounce becomes a lightning dash that damages.', skill: 'electroburst' },
  thunder5: { name: 'Ancient Tempest', el: 'thunder', stage: 5, mods: { hpPct: .5, atkPct: .85, asPct: .7, spdPct: .15, def: -2, thunder: .7, resThunder: .8 }, passive: 'Every fourth attack calls a lightning strike.', skill: 'tempest' },
};
const PATHS = ['fire', 'ice', 'poison', 'thunder'];
const PATH_BLURB = { fire: 'Raw damage. Burn, explode, leave a trail. Weak to ice.', ice: 'Control and defence. Chill, freeze, shatter. Weak to fire.', poison: 'Damage over time. Stack venom and outlast. Weaker critical hits.', thunder: 'Speed. Chain hits across a crowd. Thin skin.' };
const formKey = (el, stage) => stage === 1 ? 'baby' : stage === 2 ? 'mature' : el + stage;

const CHARACTERS = {
  baby: { name: 'Baby Slime', pal: 'none', mods: {}, desc: 'Balanced and curious.', unlock: null },
  stone: { name: 'Pebble Slime', pal: 'stone', mods: { def: 5, maxHp: 20, spdPct: -.08 }, desc: '+5 Defense, +20 HP, a little slow.', unlock: 'Defeat your first boss' },
  swift: { name: 'Swift Slime', pal: 'swift', mods: { spdPct: .12, asPct: .12, maxHp: -20 }, desc: 'Quick on its base, but fragile.', unlock: 'Reach level 10 in a run' },
  royal: { name: 'Royal Slime', pal: 'royal', mods: { goldPct: .5, luck: 1, crit: .05 }, desc: '+50% gold and better luck. Insufferable.', unlock: 'Defeat the Primordial Core' },
};
