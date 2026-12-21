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
  wolf: { name: 'Cave Wolf', art: 'wolf', ai: 'wolf', hp: 32, atk: 10, def: 0, speed: 76, range: 74, wind: .42, lunge: 300, cd: 1.7, r: 7, xp: 9, diff: 'Medium', elite: 'Alpha Wolf', color: '#8a8498', desc: 'Circles at the edge of your sight, then pounces. Sidestep and bite back.' },
  ghost: { name: 'Lost Ghost', art: 'ghost', ai: 'ghost', hp: 34, atk: 11, def: 0, speed: 46, range: 30, wind: .45, lunge: 150, cd: 2, r: 6, xp: 13, fly: 1, phase: 1, diff: 'Medium', elite: 'Wailing Ghost', color: '#c8d8f0', desc: 'Drifts through pillars and fades from view. It must take shape to hurt you.' },
  salamander: { name: 'Salamander', art: 'salamander', ai: 'breather', hp: 62, atk: 12, def: 2, speed: 46, range: 78, wind: .6, cd: 2.1, r: 8, xp: 15, el: 'fire', diff: 'Hard', elite: 'Furnace Salamander', color: '#f0602c', desc: 'A fire beast. When its throat glows, get beside it.' },
  magma: { name: 'Magma Golem', art: 'magma', ai: 'golem', hp: 112, atk: 18, def: 9, speed: 25, range: 36, wind: .85, cd: 1.7, r: 9, xp: 22, heavy: 1, el: 'fire', burst: 6, diff: 'Hard', elite: 'Eruption Golem', desc: 'Its slam throws molten rock in every direction.' },
  frostwolf: { name: 'Frost Wolf', art: 'frostwolf', ai: 'wolf', hp: 44, atk: 12, def: 1, speed: 82, range: 80, wind: .38, lunge: 320, cd: 1.6, r: 7, xp: 14, el: 'ice', diff: 'Hard', elite: 'White Alpha', color: '#a8d8f8', desc: 'An ice beast. Its bite chills, and it knows ice better than you do.' },
  crawler: { name: 'Hive Crawler', art: 'crawler', ai: 'spider', hp: 46, atk: 11, def: 2, speed: 84, range: 56, wind: .3, lunge: 270, cd: 1.4, r: 7, xp: 15, el: 'poison', puddle: 1, diff: 'Hard', elite: 'Brood Crawler', color: '#c83a7a', desc: 'A child of the Hive. It bursts into a toxic pool when it dies.' },
  drake: { name: 'Prism Drake', art: 'drake', ai: 'drake', hp: 330, atk: 13, def: 4, speed: 62, range: 120, wind: .6, cd: 1.5, r: 10, xp: 60, fly: 1, heavy: 1, rare: 1, diff: 'Rare', elite: 'Elder Prism Drake', color: '#ffe58a', desc: 'A rare creature that breathes all four elements. Consume its body for a unique mutation.' },
};
const BOSSES = {
  gatekeeper: { name: 'Corrupted Gatekeeper', hp: 700, atk: 13, def: 2, r: 9, xp: 70, art: 'skeleton', scale: 2, title: 'It has forgotten what it was guarding', desc: 'The first guardian. Swings wide, throws bones, calls the buried.' },
  overlord: { name: 'Mushroom Overlord', hp: 3200, atk: 17, def: 3, r: 18, xp: 120, art: 'overlord', title: 'King of the damp and dark', desc: 'Leaps on intruders and sprouts new subjects.' },
  queen: { name: 'Spider Queen', hp: 6500, atk: 21, def: 4, r: 17, xp: 170, art: 'queen', el: 'poison', title: 'Every thread leads to her', desc: 'Lays webs, spits venom and hatches her brood.' },
  ancient: { name: 'Ancient Golem', hp: 13500, atk: 25, def: 10, r: 19, xp: 230, art: 'ancient', title: 'The ruins stood up', desc: 'Its slams send out rings. Dash through them.' },
  guardian: { name: 'Corrupted Guardian', hp: 42000, atk: 30, def: 8, r: 15, xp: 300, art: 'guardian', title: 'Four elements, one broken oath', desc: 'Cycles through fire, ice, poison and lightning.' },
  behemoth: { name: 'Flame Behemoth', hp: 21000, atk: 26, def: 7, r: 20, xp: 270, art: 'behemoth', el: 'fire', title: 'The mountain is awake', desc: 'Lava runs where its blood should. It sets the arena alight as it tires.' },
  tyrant: { name: 'Frost Tyrant', hp: 31000, atk: 28, def: 9, r: 16, xp: 330, art: 'tyrant', el: 'ice', title: 'He ruled the cold before the cold had a name', desc: 'Locks intruders in ice, then breaks the ice. Look for the gap.' },
  hive: { name: 'The Hive', hp: 46000, atk: 31, def: 8, r: 24, xp: 450, art: 'hive', el: 'poison', title: 'Mother of the corruption', desc: 'The source of every twisted creature. The Primordial Core beats inside it.' },
  core: { name: 'Primordial Core', hp: 54000, atk: 32, def: 8, r: 23, xp: 500, art: 'core', title: 'What the Hive was built around', desc: 'The heart of the dungeon, exposed when the Hive falls. It fights in three phases.' },
};
const FLOORS = [
  { name: 'Forgotten Entrance', boss: 'gatekeeper', enemies: { mushroom: 5, skeleton: 5, bat: 2, wolf: 2 }, intro: 'You wake in the dark, small and hungry. Something deeper is calling.', light: .5,
    tiles: { stone: 1, floor: ['#2a2740', '#353150', '#413c60'], wall: ['#1c1a2c', '#4a4668', '#565278', '#6f6a94'], top: ['#141020', '#1c182c', '#2a2540'], pit: ['#101828', '#1c3048', '#3a6a8a'], accent: '#5fae5a', decor: 'bones' } },
  { name: 'Mushroom Caverns', boss: 'overlord', hazard: 'spore', music: 'forest', enemies: { mushroom: 5, spider: 2, bat: 3, goblin: 4, wolf: 3, ember: 2, frost: 1 }, intro: 'Warm spores drift through the air. The caps are watching.', light: .5,
    tiles: { floor: ['#24332e', '#2d4038', '#3a5246'], wall: ['#16231f', '#3a5a4a', '#46705a', '#5f9074'], top: ['#0f1a17', '#172620', '#243a30'], pit: ['#123038', '#1f5a62', '#5fd8d0'], accent: '#5fd8d0', decor: 'shroom' } },
  { name: 'Spider Nest', boss: 'queen', hazard: 'web', music: 'nest', enemies: { spider: 6, bat: 3, goblin: 4, frost: 2, spark: 2, mage: 1 }, intro: 'The walls are soft here. They should not be soft.', light: .56,
    tiles: { floor: ['#2e2236', '#3b2c45', '#4a3857'], wall: ['#1e1526', '#513a62', '#614676', '#815f98'], top: ['#150f1c', '#1f162a', '#32243f'], pit: ['#0e0a14', '#1a1224', '#3a2a4c'], accent: '#b6e34a', decor: 'web' } },
  { name: 'Ancient Ruins', boss: 'ancient', enemies: { golem: 4, skeleton: 3, mage: 3, goblin: 3, ghost: 3, ember: 2, spark: 2 }, intro: 'Someone built all this. Someone carved the wards.', light: .46,
    tiles: { stone: 1, floor: ['#453a34', '#574a40', '#6a5b4e'], wall: ['#2a221e', '#77644e', '#8a7459', '#b0966f'], top: ['#1c1614', '#28201c', '#3c302a'], pit: ['#123044', '#1d5470', '#5fb8d8'], accent: '#5fe0d8', decor: 'rune', pillarGlow: 1 } },
  { name: 'Volcanic Lands', boss: 'behemoth', hazard: 'vent', music: 'volcanic', enemies: { salamander: 5, ember: 4, magma: 3, goblin: 2, bat: 2, spark: 1 }, intro: 'The dark ends in red light. The ground breathes before it burns.', light: .42,
    tiles: { floor: ['#2c1a1c', '#3b2324', '#50302c'], wall: ['#1a0e10', '#5c3029', '#723d30', '#9c573e'], top: ['#120a0c', '#1f1112', '#371d1a'], pit: ['#8a2410', '#d8501c', '#ffb03c'], accent: '#ff8a3c', decor: 'vein', pillarGlow: 1 } },
  { name: 'Frozen Caverns', boss: 'tyrant', hazard: 'ice', music: 'frozen', enemies: { frostwolf: 5, frost: 4, golem: 2, ghost: 3, mage: 2 }, intro: 'Something down here never let the winter end.', light: .4,
    tiles: { floor: ['#2a3b58', '#34486a', '#466086'], wall: ['#17233a', '#48699a', '#5a80b0', '#8cb8dc'], top: ['#0f192b', '#17253b', '#28405e'], pit: ['#10243c', '#1c4468', '#7fcdf5'], accent: '#a8e6ff', decor: 'ice', pillarGlow: 1 } },
  { name: 'Corrupted Wasteland', boss: 'guardian', hazard: 'pool', music: 'waste', enemies: { crawler: 5, mage: 4, golem: 2, salamander: 2, frostwolf: 2, ghost: 2, spark: 3, magma: 1 }, intro: 'The stone has a pulse. You can feel it in your gel.', light: .56,
    tiles: { floor: ['#331a2c', '#43223a', '#572d4a'], wall: ['#1f0f1c', '#5e2c4c', '#733a5e', '#9a5080'], top: ['#160a14', '#230f1f', '#3a1a32'], pit: ['#3a0d1e', '#7a1c34', '#ff5a5a'], accent: '#e04468', decor: 'vein', pillarGlow: 1 } },
  { name: 'Heart of the Hive', boss: 'hive', hazard: 'pool', music: 'waste', enemies: { crawler: 6, mage: 4, magma: 2, golem: 2, ember: 2, frost: 2, spark: 3, ghost: 2 }, intro: 'You know this place. This is where you were born.', light: .5,
    tiles: { stone: 1, floor: ['#1c1832', '#252042', '#332c5a'], wall: ['#120e22', '#3a2f6a', '#4a3c86', '#7a62c8'], top: ['#0c0818', '#151026', '#2a2048'], pit: ['#3a0d2e', '#a8235a', '#ff8a7a'], accent: '#ff5a9a', decor: 'vein', pillarGlow: 1 } },
];
const ELITE_AFFIXES = {
  swift: { name: 'Swift', color: '#7ef0e0' }, vampiric: { name: 'Vampiric', color: '#ff5a6e' }, volcanic: { name: 'Volcanic', color: '#ff8a3c' },
  shielded: { name: 'Shielded', color: '#8ab4ff' }, summoner: { name: 'Summoner', color: '#c98af0' },
};
