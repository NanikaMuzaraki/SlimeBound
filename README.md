# SLIMEBOUND

Open `index.html` in a desktop browser. No server, install or internet connection is needed.

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Left mouse (hold) | Attack toward the cursor. Every third strike is a heavy one |
| Right mouse | Spit: a ranged attack that changes with your element |
| Space | Bounce (you cannot be hurt during it) |
| Q, E, R | Skills |
| C | Absorption: swallow weakened enemies to heal |
| F | Interact, talk, consume the body of an elite |
| 1 | Drink a potion |
| I or Tab | Inventory, skills, mutations |
| V | Evolution tree |
| M | Map |
| J | Journal: quests, memories, items, mutation combinations |
| Esc | Pause |

All keys except Esc and the arrows can be changed in Settings.

## Where things are

- `data/` holds the numbers: enemies, bosses, floors, skills, evolutions, upgrades, mutations, items. Start here to rebalance.
- `data/story.js` holds story text, characters, trades, random events, quests and game modes. Crafting recipes are in `data/items.js`, mutation combinations in `data/upgrades.js`.
- `js/bosses.js`, `js/apex.js` and `js/raids.js` hold the bosses. `js/enemies.js` and `js/beasts.js` hold the monsters.
- `js/world.js` runs ground hazards, random events, characters and requests. `js/modes.js` runs Survival, Boss Rush and the Evolution Trial.
- `js/ui.js` and `js/screens.js` hold the menus.
- `js/sprites.js` paints all pixel art. `js/audio.js` generates all sound and music.
- `js/game.js` is the main loop, room flow, camera and lighting.
- Scripts load in order from `index.html` as plain scripts, because browsers block modules and JSON loading on pages opened from disk.

Progress is stored in the browser's LocalStorage. An Adventure run is saved at the start of each floor. Settings, on the title screen, can back up or restore everything as text.
# SlimeBound
