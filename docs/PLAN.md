# Plan: Robot Factory (advanced mode)

Built from Jason's interview answers of 2026-12-23, numbered in [DECISIONS.md](DECISIONS.md). Each stage goes live when it works.

| Stage | What | Status |
| --- | --- | --- |
| 1 | New rules engine and tutorials, two per component (now 18) | built, awaiting Jason's review |
| 2 | Full missions of about 10x10, then the level editor with share links | built, awaiting Jason's review |
| 3 | Several players on one device: race and team | built, awaiting Jason's review |
| 4 | Players on different devices: room codes with Firebase | next; needs a Firebase project owned by Jason |

## Rules

Each card is one beat. In every beat, in this order:

1. Players play their card, one after another.
2. The other robots play the next card of their loop.
3. Belts carry everything on them one tile.
4. Anyone still standing in a laser beam loses a heart.

- **Lasers** are always on. A player touching a beam at any moment loses a heart, at most one per card. A robot that drives into a beam bounces back to the tile it came from and loses the rest of that card, so a beam is a barrier: tilt it away with a mirror or block it with a box.
- **Light is power:** doors, bridges, lamp belts and sleeping robots work only while every laser target on the level is lit.
- **Traps and water** (and the edge of the board) cost a heart, send the robot to its last checkpoint and end its round. No hearts left means starting the mission over.
- **Checkpoints** are numbered and must be touched in order. The last one touched is where the robot comes back.
- **Pushing:** a robot shoves whatever is ahead, and that can shove the next thing. Something solid behind stops them all.
- **Boxes** go on the marked tiles. A box that falls in comes back where it began, so a mission cannot be spoiled that way.
- **Mirrors** turn one eighth of a circle per bump, and a bump ends the rest of that move card. Left and right sides turn it clockwise, top and bottom anticlockwise. Only a robot driving into a mirror turns it, not one being pushed or carried.
- **Doors** are open while every laser target is lit. A door never closes on something standing in it.
- **Bridges** are water until the light is on. A bridge never drops while something is on it.
- **Lamp belts** run, and **sleeping robots** play their cards, only while the light is on.
- **Several players** (2 to 4) start on the level's start tiles (arena boards have four). If there are too few, the rest use the nearest free floor that can be driven to and is not in a beam. They choose cards in turn, then all robots play. The first player changes every round, for choosing and for moving.
- **Race:** everyone needs their own batteries and checkpoints, and the first to Stop on the flag wins. A robot with no hearts left starts over alone, without what it collected.
- **Team:** batteries, checkpoints and the newest checkpoint to come back to are shared, and any robot can finish. If anyone runs out of hearts, the whole team starts over.
- **Dealt cards** (Arena and shared levels, can be switched off): each round every player gets 8 cards from one shuffled deck of 78, mixed much like the board game's (`deck.js`). Wait and Stop are never dealt because everyone always has them.
- **Portals:** entering one, by driving, being pushed or riding a belt, leads to the other. Things keep their direction, and the rest of a move card carries on from there. Whatever is on the far portal is pushed along, or blocks the way if it cannot move. Beams go through too, unless something stands on either portal. A level has one orange and one blue portal, or none.
- **Winning:** Stop on the flag with all batteries, boxes and checkpoints done. Stop anywhere else ends that robot's round. Wait stands still for one beat.

## Files

`world.js` holds the rules (no page code), `factory-levels.js` the levels as text maps, `factory.js` the game for both `factory.html` (tutorials), `missions.html` and `arena.html`, and `ui.js` what both modes share. `editor.js` and `editor.html` are the editor, `draw.js` draws the board for both, and `level.js` checks levels and packs them into links. Levels from links are untrusted: `clean()` in `level.js` checks every part before use. The rules take a list of players already, for stages 3 and 4.
