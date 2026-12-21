'use strict';
/* dmg multiplies Attack. cd in seconds. */
const ABILITIES = {
  slam: { name: 'Body Slam', icon: 'slam', color: '#86ea78', cd: 4, dmg: 2.2, desc: 'Leap toward the cursor and crash down on everything there.' },
  splash: { name: 'Slime Splash', icon: 'splash', color: '#86ea78', cd: 5.5, dmg: 1.5, desc: 'Burst outward, flinging globs in every direction.' },
  trap: { name: 'Sticky Trap', icon: 'trap', color: '#5fd8a0', cd: 8, dmg: .35, desc: 'Lob a puddle that slows enemies and wears them down.' },
  flameburst: { name: 'Flame Burst', icon: 'flame', color: '#ff8a3c', el: 'fire', cd: 5, dmg: 2.4, desc: 'Explode in fire and set nearby enemies burning.' },
  inferno: { name: 'Inferno Wave', icon: 'flame', color: '#ff5a3c', el: 'fire', cd: 8, dmg: 1.5, desc: 'Send a ring of piercing fireballs across the room.' },
  meteor: { name: 'Cataclysm', icon: 'meteor', color: '#ffb03c', el: 'fire', cd: 16, dmg: 3, desc: 'Call meteors down on your enemies.' },
  iceshards: { name: 'Ice Shards', icon: 'crystal', color: '#8fdcff', el: 'ice', cd: 4, dmg: 1.3, desc: 'Fire a fan of piercing shards that chill.' },
  frostnova: { name: 'Frost Nova', icon: 'snow', color: '#66b8f0', el: 'ice', cd: 9, dmg: 1.8, desc: 'Freeze everything around you.' },
  blizzard: { name: 'Absolute Zero', icon: 'snow', color: '#dffaff', el: 'ice', cd: 17, dmg: .8, desc: 'Carry a blizzard with you for six seconds.' },
  toxicglob: { name: 'Toxic Glob', icon: 'drop', color: '#c4f04a', el: 'poison', cd: 5, dmg: 1.4, desc: 'Lob a glob that bursts into a toxic puddle.' },
  poisoncloud: { name: 'Poison Cloud', icon: 'drop', color: '#9a4fd0', el: 'poison', cd: 9, dmg: .5, desc: 'Release a wide, drifting cloud of poison.' },
  plague: { name: 'Plague', icon: 'skull', color: '#c98af0', el: 'poison', cd: 16, dmg: 1.6, desc: 'Infect every enemy in the room at maximum strength.' },
  chainbolt: { name: 'Chain Lightning', icon: 'bolt', color: '#ffe14a', el: 'thunder', cd: 4.5, dmg: 1.8, desc: 'A bolt that leaps between up to six enemies.' },
  electroburst: { name: 'Electric Burst', icon: 'bolt', color: '#fff7a0', el: 'thunder', cd: 8, dmg: 2, desc: 'Discharge around you and stun what you hit.' },
  tempest: { name: 'Tempest', icon: 'star', color: '#ffe96a', el: 'thunder', cd: 16, dmg: 1.4, desc: 'Lightning strikes your enemies for five seconds.' },
};
const SPIT = { name: 'Spit', icon: 'splash', color: '#b6ffa0', cd: 2.4, desc: 'Ranged attack. It changes with your element.' };
/* The three basic attacks in a row. The third is slower, wider and triggers your element's finisher. */
const COMBO = [{ mul: .9, delay: 1 }, { mul: .95, delay: 1, hop: 75 }, { mul: 1.55, delay: 1.25, heavy: 1 }];
const DASH = { name: 'Bounce', icon: 'bounce', color: '#7ef0e0', cd: 1.5 };
const DEVOUR = { name: 'Absorption', icon: 'mouth', color: '#ff7a9a', cd: 7, dmg: .8, desc: 'Pull in essence and swallow weakened enemies whole to heal.' };
