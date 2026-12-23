# Robo Path

A robot programming game for children, played in the browser. Pick cards (Move 1, Turn left and so on), press **Go**, and the robot follows them along the path. The last card must be **Stop**, played on the flag. If the robot splashes into the water or ends in the wrong place, your cards stay put, so you can fix them and try again as often as you like.

**Play:** https://argoshell.github.io/robo-path/

There are two parts:

- **Paths:** 12 starter puzzles, planned in one go.
- **Robot Factory:** played in rounds of a few cards, with belts, traps, boxes, lasers, mirrors, doors and other robots. So far it has 12 tutorials, two for each machine. Missions, a level editor and multiplayer are planned in [docs/PLAN.md](docs/PLAN.md).

All levels are open from the start. Finished levels and the sound setting are saved in the player's own browser; the game collects nothing and loads nothing from other sites.

Keyboard: up arrow = Move 1, left / right = turn, down = turn around, W = Wait (Factory), S = Stop, Backspace = take out a card.

## Working on it

Plain HTML, CSS and JavaScript with no build step.

| File | What it holds |
| --- | --- |
| `levels.js`, `factory-levels.js` | The levels, drawn as text maps. Edit these to add or change one. |
| `engine.js`, `world.js` | The rules for Paths and for the Factory. No page code. |
| `index.html` + `app.js`, `factory.html` + `factory.js` | The two pages. |
| `ui.js`, `style.css` | What both pages share. |
| `test/` | Checks the rules, and that every level can be finished. |

- Run it: `npm start`, then open http://localhost:8670
- Test it: `npm test` (also prints the shortest answer to each level)
- Publish it: push to `main`. GitHub Actions runs the tests, then `tools/build.mjs`, then deploys to GitHub Pages.

Each published version is stamped with its commit. An open page compares its stamp with `version.json` when it loads, when the player returns to it and every 5 minutes, and shows an "Update now" banner if they differ (`update.js`).

Decisions are in [docs/DECISIONS.md](docs/DECISIONS.md).
