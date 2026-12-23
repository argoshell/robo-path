# Decisions

## Asked for by Jason

- 2026-12-23: a simple Robo Rally style game for children, in the browser, in its own repository on GitHub Pages. The path and goal are laid out for the player, the robot follows the commands the player selects, and the player can retry after getting it wrong.

- 2026-12-23: wants an advanced mode: lasers with mirrors that turn when bumped, conveyor belts, obstacles, death traps, other robots doing their own tasks, missions on grids of about 10x10 or larger, a level editor with levels shared by link, and multiplayer on one device or several. Each component gets a tutorial level. (He wrote "layers with mirrors"; read as "lasers", not yet confirmed.)

- 2026-12-23: "The tutorial is forgiving if the robot goes too far, but it should have a stop command to indicate it is in the final correct position." Built: a **Stop** card is needed on the flag to win. This replaces winning on touching the flag.

### Advanced mode interview (started 2026-12-23, nothing built yet)

1. Turns: **the level decides** how many cards go in a round, from 1 up to a full program. The board (belts, lasers, other robots) moves after each card.
2. Damage: **hearts and checkpoints**. 3 hearts; a laser costs one; a death trap costs one and sends the robot back to its last checkpoint; the mission restarts when the hearts run out.
3. Mirrors: **turn by bump side**. Solid, with 4 or more positions; a bump from one side turns it clockwise, from the other side anticlockwise. (Still to settle: which sides count as which, and what a head-on bump does.)
4. Other robots: **visible looping program**. Each repeats its own short list of cards; players can tap a robot to read it, and level makers build it from the same cards.
5. Collisions: **push**. The moving robot shoves the other one along a tile, even onto a belt or into a trap; if a wall is behind it, both stop.

## Chosen while building, not yet reviewed

- Name "Robo Path", so as not to use the board game's name. Public repository under `argoshell`.
- 12 paths, all unlocked, from one straight line up to 14 cards with a battery and dead ends.
- Leaving the path is a splash. The cards stay, the card that failed is outlined, and tries are unlimited, with no score or timer.
- The player always has every card type the path allows. There is no random hand of cards as in the board game.
- Tapping a card in the program takes it out, and the next card goes in the same place.
- Rolling over the flag does nothing by itself. A Stop anywhere else ends the try, and cards after a Stop are not played.
- Each path has one more card space for the Stop, except path 12, which now fits its shortest answer exactly.
- No tracking, accounts or outside requests. Progress is in the browser's local storage.
