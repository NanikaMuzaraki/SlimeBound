'use strict';
/* Story text, characters, quests, random events and game modes. */
const INTRO = [
  ['The world once shared a single heartbeat. They called it the Primordial Core, and every creature grew to its rhythm.', 'core'],
  ['Then something found the Core, and built a nest around it. The rhythm changed. So did the creatures.', 'hive'],
  ['Far above, in a cave nobody visits, a very small slime opens its eyes. It has no memories and no strength.', 'slime'],
  ['It has an appetite. Whatever it swallows, it becomes a little more like.', 'eat'],
];
const ENDING = 'The Hive goes quiet, and the old heartbeat comes back, slow and even. You know it. It is the sound you were born to. You are not a stray slime that ate its way here. You are the piece of the Core that got away.';
/* One per floor, kept forever once found. */
const MEMORIES = [
  ['A wet stone', 'You remember falling. Not from the roof of the cave. From much further down, going up.'],
  ['A spore', 'The Overlord was a mushroom the size of your eye once. It bowed to you. Why did it bow?'],
  ['A thread', 'The Queen spun this web to keep something out. She faced it downwards.'],
  ['A carved ward', 'The builders drew the Core as a circle with a small drop leaving it. The drop has eyes.'],
  ['A warm ember', 'The Behemoth guarded the road to the Core for a thousand years. Then it breathed in the wrong thing.'],
  ['A frozen tear', 'The Tyrant froze his whole people so the Hive could not have them. He is still standing watch.'],
  ['A broken oath', '"I will hold the door until it returns." Signed by the Guardian. The door is behind you now.'],
  ['A heartbeat', 'It matches yours exactly. It always has.'],
];
const NPCS = {
  elder: { name: 'Old Mushroom', art: 'elder', hello: 'Oh! A little one. Sit. No, you are already sitting. You are very low.', tips: [
    'Your third strike in a row is the heavy one. It hits wider, and it carries your element once you have one.',
    'Weak monsters can be swallowed whole with {devour}. It heals you, and they are very surprised.',
    'Big monsters leave a body. Go and consume it. One Alpha teaches you more than a dozen pups.',
    'Some mutations get along. Hardened Body and Rapid Regeneration, for example. Hold both and see.',
    'Cracked walls are doors for the impolite. Bounce into them.',
    'Watch the floor, not the monster. The floor always tells you first.' ] },
  guardian: { name: 'Forgotten Guardian', art: 'sentinel', hello: 'Halt. State your... no. Nobody has come in so long. Would you take a request?' },
  keeper: { name: 'Crystal Keeper', art: 'keeper', hello: 'Fair trades. Exact trades. Do not touch the ones that hum.' },
  ancient: { name: 'Ancient Slime', art: 'ancientslime', hello: 'I was you once. I stopped at the comfortable size. Let me show you something I never used.' },
};
const FLOOR_NPC = ['elder', 'guardian', 'keeper', 'ancient', 'guardian', 'keeper', 'ancient', 'elder'];
/* Crystal Keeper trades: [give, get]. Keys are player fields, or parts. */
const TRADES = [[{ essence: 45 }, { crystals: 1 }], [{ crystals: 1 }, { essence: 30 }], [{ crystals: 2 }, { core: 1 }], [{ crystals: 3 }, { materials: 1 }], [{ crystals: 5 }, { ancient: 1 }]];

const EVENTS = {
  migration: { name: 'Monster Migration', desc: 'A herd is passing through. Survive it for a chest.', w: 3, icon: 'skull', color: '#ff8a3c' },
  rare: { name: 'Rare Creature', desc: 'A Prism Drake has made its home here.', w: 2, min: 2, icon: 'star', color: '#ffe58a' },
  surge: { name: 'Essence Surge', desc: 'Everything here is worth three times the essence.', w: 3, icon: 'drop', color: '#b6ffa0' },
  corrupted: { name: 'Corrupted Zone', desc: 'The floor is poisoned, and something good is buried under it.', w: 2, min: 2, icon: 'trap', color: '#ff5a9a' },
  treasure: { name: 'Treasure Discovery', desc: 'Something under this floor sounds hollow.', w: 2, icon: 'coin', color: '#ffd35a' },
  hunt: { name: 'Predator Hunt', desc: 'You are being followed. Get ready.', w: 3, icon: 'eye', color: '#ff5a6e' },
  evoshrine: { name: 'Evolution Shrine', desc: 'Clear the room and the shrine will answer.', w: 2, icon: 'crystal', color: '#7ef0e0' },
  echo: { name: 'Ancient Portal', desc: 'An old enemy left an echo here. Facing it is optional.', w: 2, min: 3, icon: 'gem', color: '#c98af0' },
};

/* val() reads saved progress, so quests count across every run. */
const eaten = k => Save.data.bestiary[k] || 0, tot = k => Save.data.total[k] || 0;
const bossQuest = (id, name, desc, reward) => ({ id: 'q_' + id, cat: 'Story', name, desc, goal: 1, reward, val: () => Math.min(1, eaten(id)), boss: id });
const QUESTS = [
  bossQuest('gatekeeper', 'The Way Down', 'Defeat the Corrupted Gatekeeper', 15), bossQuest('overlord', 'Forest Guardian', 'Defeat the Mushroom Overlord', 25), bossQuest('queen', 'Cut the Thread', 'Defeat the Spider Queen', 35), bossQuest('ancient', 'The Ruins Stood Up', 'Defeat the Ancient Golem', 45),
  bossQuest('behemoth', 'Breath of the Mountain', 'Defeat the Flame Behemoth', 60), bossQuest('tyrant', 'The Long Winter', 'Defeat the Frost Tyrant', 75), bossQuest('guardian', 'The Broken Oath', 'Defeat the Corrupted Guardian', 90), bossQuest('hive', 'Mother of Corruption', 'Defeat the Hive', 120), bossQuest('core', 'The Old Heartbeat', 'Defeat the Primordial Core', 200),
  { id: 'meal', cat: 'Hunting', name: 'A Balanced Diet', desc: 'Absorb 30 creatures', goal: 30, reward: 20, val: () => tot('eaten') },
  { id: 'predator', cat: 'Hunting', name: 'Predator', desc: 'Defeat 50 enemies', goal: 50, reward: 25, val: () => Object.values(Save.data.bestiary).reduce((a, b) => a + b, 0) },
  { id: 'exterminator', cat: 'Hunting', name: 'Top of the Food Chain', desc: 'Defeat 1000 enemies', goal: 1000, reward: 150, val: () => Object.values(Save.data.bestiary).reduce((a, b) => a + b, 0) },
  { id: 'biggame', cat: 'Hunting', name: 'Big Game', desc: 'Consume the bodies of 5 elites', goal: 5, reward: 40, val: () => tot('husks') },
  { id: 'stronger', cat: 'Evolution', name: 'Growing Stronger', desc: 'Reach level 10 in a run', goal: 10, reward: 30, val: () => Math.max(Save.data.best.level, G.p ? G.p.level : 0) },
  { id: 'element', cat: 'Evolution', name: 'Elemental Awakening', desc: 'Become an elemental slime', goal: 1, reward: 30, val: () => PATHS.some(e => Save.data.forms[e + 3]) ? 1 : 0 },
  { id: 'shapes', cat: 'Evolution', name: 'Every Shape', desc: 'Discover all 14 forms', goal: 14, reward: 200, val: () => Object.keys(Save.data.forms).length },
  { id: 'fusions', cat: 'Evolution', name: 'Mixed Blood', desc: 'Discover 4 mutation combinations', goal: 4, reward: 60, val: () => Object.keys(Save.data.fusions).length },
  { id: 'memories', cat: 'Collection', name: 'What Was Forgotten', desc: 'Find all 8 memories', goal: 8, reward: 120, val: () => Object.keys(Save.data.memories).length },
  { id: 'items', cat: 'Collection', name: 'Body Full of Things', desc: 'Discover 15 kinds of equipment', goal: 15, reward: 50, val: () => Object.keys(Save.data.items).length },
  { id: 'crafts', cat: 'Collection', name: 'Alchemist', desc: 'Craft or temper 5 times', goal: 5, reward: 40, val: () => tot('crafts') },
  { id: 'bounties', cat: 'Challenge', name: 'Good Neighbour', desc: 'Finish 3 requests for the Forgotten Guardian', goal: 3, reward: 50, val: () => tot('bounties') },
  { id: 'events', cat: 'Challenge', name: 'Seen It All', desc: 'Come through 10 random events', goal: 10, reward: 40, val: () => tot('events') },
  { id: 'waves', cat: 'Challenge', name: 'Wave Breaker', desc: 'Clear 10 waves in Survival', goal: 10, reward: 60, val: () => Save.data.best.waves || 0 },
  { id: 'trials', cat: 'Challenge', name: 'Four Trials', desc: 'Win the Evolution Trial with every element', goal: 4, reward: 200, val: () => Object.keys(Save.data.trials).length },
];

const MODES = {
  adventure: { name: 'Adventure', desc: 'The full story. Eight regions, down to the Heart of the Hive. Your run is saved at each floor.', icon: 'sword', color: '#86ea78' },
  survival: { name: 'Survival', desc: 'Endless waves in one arena. A boss every fifth wave, then a rest before the next region.', icon: 'shield', color: '#8ab4ff', arena: 1 },
  rush: { name: 'Boss Rush', desc: 'All fourteen bosses in a row. You level up between fights, with a fountain every third one.', icon: 'crown', color: '#ffb03c', arena: 1, need: 'Defeat any boss first' },
  trial: { name: 'Evolution Trial', desc: 'Start as an elemental slime in the Ancient Ruins and beat the Frost Tyrant. Each element unlocks its own mutation.', icon: 'flame', color: '#ff8a3c', need: 'Become an elemental slime first' },
};
const RUSH = [['gatekeeper', 1, 4], ['overlord', 2, 6], ['cinderhog', 2, 8], ['queen', 3, 10], ['tidecrab', 3, 12], ['ancient', 4, 14], ['duelist', 4, 16], ['behemoth', 5, 18], ['tyrant', 6, 19], ['moth', 6, 20], ['guardian', 7, 21], ['bell', 7, 22], ['hive', 8, 23], ['core', 8, 24]];
