# Robo Path

A robot programming game for children, played in the browser. Pick cards (Move 1, Turn left and so on), press **Go**, and the robot follows them along the path. The last card must be **Stop**, played on the flag. If the robot splashes into the water or ends in the wrong place, your cards stay put, so you can fix them and try again as often as you like.

**Play:** https://argoshell.github.io/robo-path/

There are 12 paths. All of them are open from the start. Finished paths and the sound setting are saved in the player's own browser; the game collects nothing and loads nothing from other sites.

Keyboard: up arrow = Move 1, left / right = turn, down = turn around, S = Stop, Backspace = take out a card.

## Working on it

Plain HTML, CSS and JavaScript with no build step.

| File | What it holds |
| --- | --- |
| `levels.js` | The paths, drawn as text maps. Edit this to add or change a path. |
| `engine.js` | The rules. No page code. |
| `app.js`, `style.css`, `index.html` | The page. |
| `test/` | Checks the rules, and that every path can be solved in its card spaces. |

- Run it: `npm start`, then open http://localhost:8670
- Test it: `npm test` (also prints the shortest answer to each path)
- Publish it: push to `main`. GitHub Actions runs the tests, then deploys to GitHub Pages.

Decisions are in [docs/DECISIONS.md](docs/DECISIONS.md).
