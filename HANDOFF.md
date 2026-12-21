# Continue SlimeBound on another PC

Status on 21 December 2026: the game is complete and playable, solo and in online co-op. Nothing is half finished.

## Set up the other PC

1. First time: `git clone https://github.com/NanikaMuzaraki/SlimeBound.git`. Already cloned: `git pull`.
2. Open `index.html` in a desktop browser. There is nothing to install.
3. Open the folder in Claude Code and say: **Read HANDOFF.md and README.md, then continue from there.**

The old chat does not move with the repository. This file replaces it.

Game progress does not move either, because it is stored in each browser. To take it along, use the backup in Settings on the title screen and restore the text on the other PC.

## What is done

- The full game: 8 floors, bosses, raid bosses, evolutions, mutations, crafting, shops, characters, quests, and the Adventure, Survival, Boss Rush and Evolution Trial modes.
- Online co-op for up to 4 players in every mode, with room codes, invite links, late joining, rejoining, and a new host taking over when the host leaves.
- A fix for enemies getting stuck on rock corners, which could stall a Survival wave.

`README.md` has the controls, the co-op rules and a list of what each file does.

## Rules to keep

- Plain HTML, CSS and JavaScript that works on GitHub Pages and by opening `index.html` from disk. No npm install, build step, `require()`, backend or own WebSocket server.
- Scripts are ordinary `<script>` tags sharing one global scope, so their order in `index.html` matters.
- Solo play must stay as it is and make no internet requests.
- Bosses and characters are original designs. Do not copy names, looks or story from existing works.
- Do not publish the game anywhere other than this repository without asking.
- Update this file at the end of every task: the status date, what is done, what was tested, and next steps. Say so here if some work is not pushed yet.

## How co-op works in the code

- The host's browser runs the whole game in fixed steps of 1/60 second. Guests send keys, cursor and menu orders, receive about 20 updates a second, and draw them. A guest's own movement is predicted, then corrected.
- `G.players` is everyone, `G.me` is the player at this screen, `G.p` is the player being simulated right now, and `G.actor` is whoever caused the current action. New rules code should use `G.p`, not `G.me`. Use `G.as(player, fn)` or `G.everyone(fn)` to act for others.
- Things each player has separately with a shop or character go through `G.own(object)`.
- Menu actions that change the game go through `order(...)` to the `Cmd` table in `js/commands.js`. A new order a guest may give must also be added to `ORDERS` in `js/coop.js`, or the host ignores it.
- New visible state on players, monsters or objects must be added to `SYNC` in `js/sync.js`, or guests will not see it.
- Effects, sounds and messages are sent to guests by the wrappers at the bottom of `js/coop.js`.
- The host sends a checkpoint every 3 seconds, which is what a new host continues from.
- `js/net.js` is the only file that uses Trystero, inside `transport()`. It is pinned to 0.27.0 because its API changes between releases. Raise the version only together with a retest.
- If a change alters the messages between players, raise `PROTO` in `js/net.js` so that old and new versions refuse to mix.

## Tested, and not tested

- Passed on a simulated network with up to 4 players: fighting, loot, shopping, evolving, falling and reviving, all 8 floors and their bosses, late joining, refreshing, host crash, split connection, lost updates and junk messages.
- Passed over real Trystero: two browsers on one computer.
- **Not tested: two different computers or home networks.**
- The automated test scripts were temporary and are not in this repository.

## Possible next steps

1. Play co-op between two PCs, ideally on different networks.
2. If some friends cannot connect, add a TURN server to `joinRoom` in `js/net.js`. Some strict networks need one. Never commit a private TURN password: everything in this repository and on the site can be read by others.
3. Adjust co-op difficulty after real play. The health scaling for extra players is in `js/enemies.js`.
