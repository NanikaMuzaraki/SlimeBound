# SLIMEBOUND

Open `index.html` in a desktop browser. No server, install or internet connection is needed.

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Left mouse (hold) | Attack toward the cursor |
| Space | Bounce (you cannot be hurt during it) |
| Q, E, R | Skills |
| C | Absorption: swallow weakened enemies to heal |
| F | Interact |
| 1 | Drink a potion |
| I or Tab | Inventory, skills, mutations |
| V | Evolution tree |
| Esc | Pause |

All keys except Esc and the arrows can be changed in Settings.

## Where things are

- `data/` holds the numbers: enemies, bosses, floors, skills, evolutions, upgrades, mutations, items. Start here to rebalance.
- `js/raids.js` holds the five raid bosses (art, stats and attacks). `js/bosses.js` holds the six floor bosses.
- `js/sprites.js` paints all pixel art. `js/audio.js` generates all sound and music.
- `js/game.js` is the main loop, room flow, camera and lighting.
- Scripts load in order from `index.html` as plain scripts, because browsers block modules and JSON loading on pages opened from disk.

Progress is stored in the browser's LocalStorage. A run is saved at the start of each floor.
# SlimeBound
