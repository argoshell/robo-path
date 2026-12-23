# Robo Path

A robot programming game for children, played in the browser. Pick cards (Move 1, Turn left and so on), press **Go**, and the robot follows them along the path. The last card must be **Stop**, played on the flag. If the robot splashes into the water or ends in the wrong place, your cards stay put, so you can fix them and try again as often as you like.

**Play:** https://argoshell.github.io/robo-path/

There are four parts, each on its own page:

- **Paths:** 12 starter puzzles, planned in one go.
- **Robot Factory:** played in rounds of a few cards, with belts, traps, boxes, lasers, mirrors, doors, bridges and other robots. It has 18 tutorials, two for each machine.
- **Missions:** 6 bigger factory boards that mix the machines, for one player or for 2 to 4 sharing a screen, as a race or a team. Levels shared by link can be played together too. Playing across devices is planned in [docs/PLAN.md](docs/PLAN.md).
- **Level editor:** paint your own factory, test it, and share it with a link. You must beat your level before you can share it.

All levels are open from the start. Finished levels, levels made in the editor and the sound setting are saved in the player's own browser. A shared level travels inside its link and is not stored anywhere else; the game collects nothing and loads nothing from other sites.

Keyboard: up arrow = Move 1, left / right = turn, down = turn around, W = Wait (Factory and Missions), S = Stop, Backspace = take out a card.

## Working on it

Plain HTML, CSS and JavaScript with no build step.

| File | What it holds |
| --- | --- |
| `levels.js`, `factory-levels.js` | The levels, drawn as text maps. Edit these to add or change one. |
| `engine.js`, `world.js` | The rules for Paths and for the Factory. No page code. |
| `index.html` + `app.js`, `factory.html` + `factory.js`, `missions.html` + `factory.js`, `editor.html` + `editor.js` | The four pages. Factory and Missions share their code. |
| `level.js` | Checks a level, and packs it into a link and back. |
| `draw.js` | Draws the Factory board, for the game and the editor. |
| `ui.js`, `style.css` | What the pages share. |
| `tools/solver.mjs` | Finds the shortest answer to a Factory level. |
| `test/` | Checks the rules, and that every level can be finished. |

- Run it: `npm start`, then open http://localhost:8670
- Test it: `npm test` (also prints the shortest answer to the paths and tutorials)
- Solve a mission: `node tools/solver.mjs "grand tour"` (big ones take up to a few minutes). The tests replay the saved answers in `test/missions.test.js`, so update those when a mission changes.
- Publish it: push to `main`. GitHub Actions runs the tests, then `tools/build.mjs`, then deploys to GitHub Pages.

Each published version is stamped with its commit. An open page compares its stamp with `version.json` when it loads, when the player returns to it and every 5 minutes, and shows an "Update now" banner if they differ (`update.js`).

Decisions are in [docs/DECISIONS.md](docs/DECISIONS.md).
