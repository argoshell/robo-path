# Decisions

## Asked for by Jason

- 2026-12-23: a simple Robo Rally style game for children, in the browser, in its own repository on GitHub Pages. The path and goal are laid out for the player, the robot follows the commands the player selects, and the player can retry after getting it wrong.

- 2026-12-23: wants an advanced mode: lasers with mirrors that turn when bumped, conveyor belts, obstacles, death traps, other robots doing their own tasks, missions on grids of about 10x10 or larger, a level editor with levels shared by link, and multiplayer on one device or several. Each component gets a tutorial level. (He wrote "layers with mirrors"; read as "lasers", not yet confirmed.)

- 2026-12-23: "The tutorial is forgiving if the robot goes too far, but it should have a stop command to indicate it is in the final correct position." Built: a **Stop** card is needed on the flag to win. This replaces winning on touching the flag.

### Advanced mode interview (2026-12-23; plan and progress in [PLAN.md](PLAN.md))

1. Turns: **the level decides** how many cards go in a round, from 1 up to a full program. The board (belts, lasers, other robots) moves after each card.
2. Damage: **hearts and checkpoints**. 3 hearts; a laser costs one (since 2026-12-23 it also bounces the robot back, see below); a death trap costs one and sends the robot back to its last checkpoint; the mission restarts when the hearts run out.
3. Mirrors: **turn by bump side, shown by arrows**. Solid. Each bump turns the mirror one eighth of a circle through / | \ and —. A small arrow on each side shows the direction: left and right sides clockwise, top and bottom anticlockwise, the same on every mirror.
4. Other robots: **visible looping program**. Each repeats its own short list of cards; players can tap a robot to read it, and level makers build it from the same cards.
5. Collisions: **push**. The moving robot shoves the other one along a tile, even onto a belt or into a trap; if a wall is behind it, both stop.
6. Stop card: **finishes the mission** when played on the flag. ~~Anywhere else the robot waits for one card while the board keeps moving.~~ Changed the same day: "There should be a wait command a player can use." **Wait** stands still for one card; **Stop** anywhere but the flag now just ends the robot's round.
7. Missions: **all four** offered types, besides reaching the flag: collect and return, deliver boxes, power things with lasers (a lit target opens a door or switches something on), visit numbered checkpoints in order.
8. Playing across devices: **room code with Firebase**. No sign-in or names, only robot colors; players can drop out and rejoin. Needs a Firebase project that Jason owns. This will change the "no outside requests" promise for online games, so the README must say so.
9. Multiplayer goal: **the level decides**, marked race, team or both. Same rules underneath.
10. Editor sharing: the whole level is packed into the link, and the maker must **beat it first** before the share button unlocks.
11. Move order, for each card: **players in turn, then the other robots, then belts, ~~then lasers fire~~** (lasers are now always on). The first player changes every round, and the order is shown on screen.
12. Tutorials: **two levels per component** (a tiny board to see it work, then a small puzzle that needs it), about 12 in all, then a few full missions. All open from the start.

13. Build order: **tutorials, then missions and editor, then one device, then room codes**. Each stage goes live when it works.

- 2026-12-23: "I prefer to keep lasers constantly on and requiring mirrors to tilt them to get around if they are in the way. They can also be a power source that does things like open a door way." Built: beams are barriers at all times; two tutorials replaced to match.

- 2026-12-23: belts should be seen moving, and a banner should offer users the latest version. Both built.

- 2026-12-23: "do all three, then start on the missions and level editor": the three offered machines that light can power. Built: bridges over water, belts that run only while lit, and sleeping robots, each with two tutorials.

- 2026-12-23: missions should be on their own page, apart from the Factory. Built: `missions.html`, and the same menu (Paths, Factory, Missions, Editor) on every page.

- 2026-12-23: list the Factory as Part 1 and Part 2, so there is no scrolling on a phone. Built: 1 to 10 (belts to mirrors) and 11 to 18 (robots and light-powered machines), with numbers that shrink to fit. The split point was chosen while building, to keep each machine's two levels together.

- 2026-12-23: portals as their own section: orange and blue, landing on one hops to the other, with a fun animation and sound. Boxes and lasers go through too (he wrote "blocks and lasers can also go through lasers"; read as "through portals"). Built as a third section of the Factory page with six tutorials, and as two tiles in the editor.

- 2026-12-23: "The missions should remain as single player. For multi-player we want more wide open levels designed to be more of a toss up. Also, in multi player mode allow randomized commands to be generated similar to the deck for robot rally, but with pause always being an option." Built: `arena.html` with six open boards, and dealt cards. Missions are for one player again.

- 2026-12-23: in level 24 (Round and round) the other robot goes faster and the opposite way, to make it harder. Built: two tiles per card, right to left; the shortest answer went from 7 cards to 9.

- 2026-12-23: "Another couple levels with portals and maybe robots repeatedly bumping lasers should be added to the missions for extra spice" (read as bumping the mirrors). Built: missions 7 (Lighthouse) and 8 (Special portal delivery). In both, a robot bumps a mirror every other card, so the light is on for 2 cards in every 8.

## Chosen while building, not yet reviewed

Arena and portals:

- "Pause" is the Wait card. Stop is always available as well, since without it nobody could finish.
- Dealt cards are on by default, with a switch to "Any cards". 8 cards are dealt for 5 spaces, fresh every round; hearts lost do not mean fewer cards. A hand always has at least one move.
- Arena boards have four starts. A test checks that the shortest answers from them differ by at most 2 cards.
- The other robots and the players keep their direction through a portal. A level can have only one pair.

Several players on one device (stage 3, asked for 2026-12-23):

- In the Arena and on levels opened from a link. Tutorials, missions and a maker's own test are for one player.
- 2 to 4 players: Red, Blue, Yellow and Green, numbered on the robot so color is not the only sign. The other robots no longer use green; that one is now black.
- Cards are chosen in turn on the shared screen. A player's cards disappear when the next player starts, but nothing stops others from looking. In a team, a player who is ready can be tapped to change their cards; in a race they cannot.
- In a race, no hearts means starting over alone, so nobody is knocked out. In a team, everyone starts over.
- Boxes belong to everybody, whether racing or in a team.
- Level makers choose race, team or both; "both" is the default and applies to links made before this existed.
- Arena boards are never ticked off as finished.

Missions and level editor (stage 2):

- Six missions on 10x10 boards, 24 to 37 cards at best, all with 5 cards a round. The solver confirmed each can be finished without losing a heart.
- One light rule for everything: all powered machines on a level need every target lit. Targets are not wired to particular machines.
- Editor limits: boards from 3 to 14 tiles each way, 1 to 10 cards a round, 6 robots with up to 8 cards each, 9 checkpoints.
- "Beat it first" is per exact level: any change, even to the name, means beating it again before sharing. It is a nudge for makers, not protection; someone could build a link by hand.
- Levels are kept in the maker's browser only. Clearing browser data deletes them, but a shared link keeps working.
- Names and hints in shared levels are written by whoever made the link and are not filtered. They show as plain text, labelled "Shared level".

Robot Factory (stage 1):

- Named "Robot Factory", on its own page (`factory.html`), linked from the starter paths.
- Driving into a beam bounces the robot back to the tile it came from, besides costing a heart; otherwise a player could spend hearts to run through. Lasers hurt players, not other robots, and any robot or box blocks a beam.
- After a fall, the rest of that round's cards are lost. Boxes and other robots that fall in come back where they began.
- A push can move several things in a row. Only a robot driving into a mirror turns it, once per card.
- All doors open together while every laser target on the level is lit.
- Every checkpoint must be touched, in number order, and also serves as the place to come back to.
- Unlike the starter paths, cards are cleared after each round, since the robot carries on from where it stopped.

Starter paths:

- Name "Robo Path", so as not to use the board game's name. Public repository under `argoshell`.
- 12 paths, all unlocked, from one straight line up to 14 cards with a battery and dead ends.
- Leaving the path is a splash. The cards stay, the card that failed is outlined, and tries are unlimited, with no score or timer.
- The player always has every card type the path allows. There is no random hand of cards as in the board game.
- Tapping a card in the program takes it out, and the next card goes in the same place.
- Rolling over the flag does nothing by itself. A Stop anywhere else ends the try, and cards after a Stop are not played.
- Each path has one more card space for the Stop, except path 12, which now fits its shortest answer exactly.
- No tracking, accounts or outside requests. Progress is in the browser's local storage.
