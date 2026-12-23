# Decisions

## Asked for by Jason

- 2026-12-23: a simple Robo Rally style game for children, in the browser, in its own repository on GitHub Pages. The path and goal are laid out for the player, the robot follows the commands the player selects, and the player can retry after getting it wrong.

## Chosen while building, not yet reviewed

- Name "Robo Path", so as not to use the board game's name. Public repository under `argoshell`.
- 12 paths, all unlocked, from one straight line up to 13 cards with a battery and dead ends.
- Leaving the path is a splash. The cards stay, the card that failed is outlined, and tries are unlimited, with no score or timer.
- The player always has every card type the path allows. There is no random hand of cards as in the board game.
- Tapping a card in the program takes it out, and the next card goes in the same place.
- Touching the flag wins at once, even with moves or cards left, provided all batteries are collected.
- No tracking, accounts or outside requests. Progress is in the browser's local storage.
