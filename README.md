# SLIMEBOUND

Open `index.html` in a desktop browser. No server, install or internet connection is needed, except for multiplayer, which needs the internet.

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
| U | Choose a waiting upgrade (multiplayer) |
| Esc | Pause |

All keys except Esc and the arrows can be changed in Settings.

## Multiplayer

Title screen, Multiplayer. Leave the room code empty to open a new room, or type a friend's code. Copy Invite Link gives a link ending in `?room=CODE` that joins by itself. The link only works for other people when the game is hosted online, for example on GitHub Pages. Up to four players.

- All modes work. Loot is shared: everyone gets a copy. Monsters and bosses have more health with more players.
- A fallen slime comes back when a friend stands next to it for 3 seconds, when the room is cleared, or on the next floor. The run ends when everyone is down.
- The dungeon does not pause for menus.
- If the host leaves, the longest-standing player takes over and the match continues. A player who drops out gets their slime back by rejoining with the same browser.
- A shared run does not touch the saved solo Adventure run.
- Started from a [Game Holder](https://nanikamuzaraki.github.io/GameLists/) room, the game joins by itself, using the names and host from that room.

Players connect directly to each other with [Trystero](https://github.com/dmotz/trystero), loaded from `esm.sh` only when a room is joined. The version is pinned in `js/net.js`, because its API changes between releases. Some strict networks (offices, some mobile providers) refuse direct connections; supporting those needs a TURN server, added to `joinRoom` in `js/net.js`.

## Where things are

- `data/` holds the numbers: enemies, bosses, floors, skills, evolutions, upgrades, mutations, items. Start here to rebalance.
- `data/story.js` holds story text, characters, trades, random events, quests and game modes. Crafting recipes are in `data/items.js`, mutation combinations in `data/upgrades.js`.
- `js/bosses.js`, `js/apex.js` and `js/raids.js` hold the bosses. `js/enemies.js` and `js/beasts.js` hold the monsters.
- `js/world.js` runs ground hazards, random events, characters and requests. `js/modes.js` runs Survival, Boss Rush and the Evolution Trial.
- `js/ui.js` and `js/screens.js` hold the menus.
- `js/sprites.js` paints all pixel art. `js/audio.js` generates all sound and music.
- `js/net.js` handles rooms, choosing the host and replacing it. `js/coop.js` runs a shared match, `js/sync.js` packs the world into updates, `js/commands.js` checks what players ask for from menus, and `js/lobby.js` is the multiplayer screen.
- `js/game.js` is the main loop, room flow, camera and lighting.
- Scripts load in order from `index.html` as plain scripts, because browsers block modules and JSON loading on pages opened from disk.

Progress is stored in the browser's LocalStorage. An Adventure run is saved at the start of each floor. Settings, on the title screen, can back up or restore everything as text.
# SlimeBound
