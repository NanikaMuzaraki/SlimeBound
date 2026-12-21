'use strict';
/* Data lives in .js rather than .json so the game runs from a double-clicked file. */
const ELEMENTS = {
  none: { name: 'Physical', color: '#ffffff', icon: 'sword' },
  fire: { name: 'Fire', color: '#ff8a3c', icon: 'flame' },
  ice: { name: 'Ice', color: '#8fdcff', icon: 'snow' },
  poison: { name: 'Poison', color: '#c98af0', icon: 'drop' },
  thunder: { name: 'Thunder', color: '#ffe14a', icon: 'bolt' },
};
/* speed: px/s, range: attack distance, wind: telegraph seconds, det: detection radius */
const ENEMIES = {
  mushroom: { name: 'Mushroom', art: 'mushroom', ai: 'melee', hp: 28, atk: 8, def: 0, speed: 38, range: 24, wind: .45, lunge: 120, cd: 1.1, r: 6, xp: 6, diff: 'Easy', elite: 'Cursed Mushroom', desc: 'A grumpy cave cap. Leans back before it headbutts.' },
  skeleton: { name: 'Skeleton', art: 'skeleton', ai: 'melee', hp: 36, atk: 10, def: 1, speed: 47, range: 27, wind: .42, lunge: 140, cd: 1.0, r: 6, xp: 8, diff: 'Easy', elite: 'Corrupted Skeleton', weapon: 'bone', desc: 'Follows relentlessly and swings a femur. Possibly its own.' },
  spider: { name: 'Cave Spider', art: 'spider', ai: 'spider', hp: 26, atk: 8, def: 0, speed: 78, range: 52, wind: .32, lunge: 250, cd: 1.5, r: 7, xp: 9, el: 'poison', diff: 'Medium', elite: 'Venomous Spider', desc: 'Circles its prey, then pounces with a poisonous bite.' },
  goblin: { name: 'Goblin Archer', art: 'goblin', ai: 'archer', hp: 28, atk: 10, def: 0, speed: 50, range: 150, wind: .6, cd: 1.6, r: 6, xp: 10, diff: 'Medium', elite: 'Goblin Deadeye', weapon: 'bow', desc: 'Keeps its distance. The line shows where the arrow will go.' },
  bat: { name: 'Bat', art: 'bat', ai: 'bat', hp: 18, atk: 7, def: 0, speed: 84, range: 60, wind: .25, lunge: 230, cd: 1.4, r: 6, xp: 7, fly: 1, diff: 'Medium', elite: 'Bloodwing', desc: 'Flies over pits and rocks in a way that suits nobody.' },
  golem: { name: 'Rock Golem', art: 'golem', ai: 'golem', hp: 95, atk: 18, def: 8, speed: 26, range: 34, wind: .85, cd: 1.6, r: 9, xp: 18, heavy: 1, diff: 'Hard', elite: 'Burning Golem', eliteEl: 'fire', desc: 'Slow and armoured. Step out of the circle before it slams.' },
  mage: { name: 'Dark Mage', art: 'mage', ai: 'mage', hp: 36, atk: 12, def: 1, speed: 40, range: 140, wind: .65, cd: 2.2, r: 6, xp: 14, fly: 1, diff: 'Hard', elite: 'Void Magister', desc: 'Blinks away when cornered and casts orbs that hunt you.' },
  ember: { name: 'Ember Wisp', art: 'wisp', ai: 'wisp', hp: 26, atk: 9, def: 0, speed: 56, range: 105, wind: .4, cd: 1.9, r: 6, xp: 10, fly: 1, el: 'fire', diff: 'Medium', elite: 'Pyre Wisp', desc: 'A stray flame. Absorb it to kindle your own.' },
  frost: { name: 'Frost Wisp', art: 'wispIce', ai: 'wisp', hp: 26, atk: 8, def: 0, speed: 50, range: 105, wind: .4, cd: 1.9, r: 6, xp: 10, fly: 1, el: 'ice', diff: 'Medium', elite: 'Rime Wisp', desc: 'Its bolts chill you to a crawl.' },
  spark: { name: 'Spark Wisp', art: 'wispBolt', ai: 'wisp', hp: 24, atk: 9, def: 0, speed: 70, range: 105, wind: .3, cd: 1.6, r: 6, xp: 11, fly: 1, el: 'thunder', diff: 'Medium', elite: 'Tempest Wisp', desc: 'Never still. Shoots in quick pairs.' },
};
const BOSSES = {
  gatekeeper: { name: 'Corrupted Gatekeeper', hp: 700, atk: 13, def: 2, r: 9, xp: 70, art: 'skeleton', scale: 2, title: 'It has forgotten what it was guarding', desc: 'The first guardian. Swings wide, throws bones, calls the buried.' },
  overlord: { name: 'Mushroom Overlord', hp: 3200, atk: 17, def: 3, r: 18, xp: 120, art: 'overlord', title: 'King of the damp and dark', desc: 'Leaps on intruders and sprouts new subjects.' },
  queen: { name: 'Spider Queen', hp: 6500, atk: 21, def: 4, r: 17, xp: 170, art: 'queen', el: 'poison', title: 'Every thread leads to her', desc: 'Lays webs, spits venom and hatches her brood.' },
  ancient: { name: 'Ancient Golem', hp: 13500, atk: 25, def: 10, r: 19, xp: 230, art: 'ancient', title: 'The ruins stood up', desc: 'Its slams send out rings. Dash through them.' },
  guardian: { name: 'Corrupted Guardian', hp: 23000, atk: 27, def: 8, r: 15, xp: 300, art: 'guardian', title: 'Four elements, one broken oath', desc: 'Cycles through fire, ice, poison and lightning.' },
  core: { name: 'Dungeon Core', hp: 40000, atk: 30, def: 8, r: 23, xp: 500, art: 'core', title: 'The source of the corruption', desc: 'The heart of the dungeon. It fights in three phases.' },
};
const FLOORS = [
  { name: 'Forgotten Entrance', boss: 'gatekeeper', enemies: { mushroom: 5, skeleton: 5, bat: 2 }, intro: 'You wake in the dark, small and hungry. Something deeper is calling.', light: .5,
    tiles: { stone: 1, floor: ['#2a2740', '#353150', '#413c60'], wall: ['#1c1a2c', '#4a4668', '#565278', '#6f6a94'], top: ['#141020', '#1c182c', '#2a2540'], pit: ['#101828', '#1c3048', '#3a6a8a'], accent: '#5fae5a', decor: 'bones' } },
  { name: 'Mushroom Caverns', boss: 'overlord', enemies: { mushroom: 5, spider: 3, bat: 3, goblin: 3, ember: 2, frost: 1 }, intro: 'Warm spores drift through the air. The caps are watching.', light: .5,
    tiles: { floor: ['#24332e', '#2d4038', '#3a5246'], wall: ['#16231f', '#3a5a4a', '#46705a', '#5f9074'], top: ['#0f1a17', '#172620', '#243a30'], pit: ['#123038', '#1f5a62', '#5fd8d0'], accent: '#5fd8d0', decor: 'shroom' } },
  { name: 'Spider Nest', boss: 'queen', enemies: { spider: 6, bat: 3, goblin: 4, frost: 2, spark: 2, mage: 1 }, intro: 'The walls are soft here. They should not be soft.', light: .56,
    tiles: { floor: ['#2e2236', '#3b2c45', '#4a3857'], wall: ['#1e1526', '#513a62', '#614676', '#815f98'], top: ['#150f1c', '#1f162a', '#32243f'], pit: ['#0e0a14', '#1a1224', '#3a2a4c'], accent: '#b6e34a', decor: 'web' } },
  { name: 'Ancient Ruins', boss: 'ancient', enemies: { golem: 4, skeleton: 4, mage: 3, goblin: 3, ember: 2, spark: 2 }, intro: 'Someone built all this. Someone carved the wards.', light: .46,
    tiles: { stone: 1, floor: ['#453a34', '#574a40', '#6a5b4e'], wall: ['#2a221e', '#77644e', '#8a7459', '#b0966f'], top: ['#1c1614', '#28201c', '#3c302a'], pit: ['#123044', '#1d5470', '#5fb8d8'], accent: '#5fe0d8', decor: 'rune', pillarGlow: 1 } },
  { name: 'Corrupted Depths', boss: 'guardian', enemies: { mage: 4, golem: 3, spider: 3, ember: 3, frost: 3, spark: 3, bat: 2 }, intro: 'The stone has a pulse. You can feel it in your gel.', light: .56,
    tiles: { floor: ['#331a2c', '#43223a', '#572d4a'], wall: ['#1f0f1c', '#5e2c4c', '#733a5e', '#9a5080'], top: ['#160a14', '#230f1f', '#3a1a32'], pit: ['#3a0d1e', '#7a1c34', '#ff5a5a'], accent: '#e04468', decor: 'vein', pillarGlow: 1 } },
  { name: 'Dungeon Core', boss: 'core', enemies: { mage: 4, golem: 4, skeleton: 2, spider: 2, ember: 3, frost: 3, spark: 3 }, intro: 'You know this place. This is where you were born.', light: .5,
    tiles: { stone: 1, floor: ['#1c1832', '#252042', '#332c5a'], wall: ['#120e22', '#3a2f6a', '#4a3c86', '#7a62c8'], top: ['#0c0818', '#151026', '#2a2048'], pit: ['#3a0d2e', '#a8235a', '#ff8a7a'], accent: '#ff5a9a', decor: 'vein', pillarGlow: 1 } },
];
const ELITE_AFFIXES = {
  swift: { name: 'Swift', color: '#7ef0e0' }, vampiric: { name: 'Vampiric', color: '#ff5a6e' }, volcanic: { name: 'Volcanic', color: '#ff8a3c' },
  shielded: { name: 'Shielded', color: '#8ab4ff' }, summoner: { name: 'Summoner', color: '#c98af0' },
};
