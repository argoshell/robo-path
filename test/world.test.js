import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORY } from '../factory-levels.js';
import { load, beat, newRound } from '../world.js';
import { solve } from '../tools/solver.mjs';

const play = (level, program) => {
  const { board, state } = load({ facing: 'E', round: 9, ...level });
  let s = state;
  for (const card of program.split(' ')) s = beat(board, s, [card], { record: false }).state;
  return s;
};
const pos = (e) => [e.x, e.y];

FACTORY.filter((l) => l.part !== 'Mission' && l.part !== 'Arena').forEach((level, i) => {
  test(`factory ${i + 1} (${level.name}) can be finished unhurt`, () => {
    const program = solve(level);
    assert.ok(program, 'no solution');
    console.log(`F${i + 1}. ${level.name}: ${program.length} cards, ${Math.ceil(program.length / level.round)} rounds of ${level.round}  ${program.join(' ')}`);
    assert.equal(play(level, program.join(' ')).end, 'won');
  });
});

test('belts carry robots and boxes after each card', () => {
  assert.deepEqual(pos(play({ map: ['S>>.'] }, 'F1').players[0]), [2, 0]);
  assert.deepEqual(pos(play({ map: ['SB>>.'] }, 'F1').boxes[0]), [3, 0]);
});

test('a belt does not push into walls, and riders do not share a tile', () => {
  assert.deepEqual(pos(play({ map: ['S>#'] }, 'F1 W').players[0]), [1, 0]);
  const s = play({ map: ['S>.<', '...^'], robots: [{ x: 3, y: 0, facing: 'W', program: ['W'] }] }, 'F1');
  assert.deepEqual([pos(s.players[0]), pos(s.npcs[0])], [[1, 0], [3, 0]]);
});

test('traps, water and the edge cost a heart and lead back to the checkpoint', () => {
  for (const map of [['S1*.'], ['S1~.'], ['S1']]) {
    const p = play({ map }, 'F1 F1').players[0];
    assert.deepEqual([p.x, p.hearts, p.out], [1, 2, 'fell']);
  }
});

test('a robot that fell sits out until the next round', () => {
  const { board, state } = load({ map: ['S.*'], facing: 'E' });
  let s = beat(board, state, ['F2']).state;
  s = beat(board, s, ['F1']).state;
  assert.equal(s.players[0].x, 0);
  s = beat(board, newRound(s), ['F1']).state;
  assert.equal(s.players[0].x, 1);
});

test('losing the last heart ends the mission', () => {
  const { board, state } = load({ map: ['S*'], facing: 'E' });
  let s = state;
  for (let i = 0; i < 3; i++) s = beat(board, newRound(s), ['F1']).state;
  assert.equal(s.end, 'lost');
});

test('pushing moves a whole row unless something solid is behind it', () => {
  let s = play({ map: ['SBB..'] }, 'F1');
  assert.deepEqual([s.players[0].x, ...s.boxes.map((b) => b.x)], [1, 2, 3]);
  s = play({ map: ['SBB#.'] }, 'F1');
  assert.deepEqual([s.players[0].x, ...s.boxes.map((b) => b.x)], [0, 1, 2]);
});

test('a box that falls in comes back where it began, or beside it if that is taken', () => {
  assert.deepEqual(pos(play({ map: ['SB.*'] }, 'F2').boxes[0]), [1, 0]);
  assert.deepEqual(pos(play({ map: ['SB*', '...'] }, 'F1').boxes[0]), [1, 1]);
});

test('a beam is a barrier: it costs a heart and bounces the robot back', () => {
  const map = ['##d#', 'S...', '####'];
  for (const program of ['F2', 'F3', 'F1 F1']) {
    const p = play({ map }, program).players[0];
    assert.deepEqual([p.x, p.hearts], [1, 2], program);
  }
  assert.equal(play({ map }, 'F3 F3').players[0].hearts, 1);
  assert.equal(play({ map }, 'F3 F3 F3').end, 'lost');
});

test('standing in a beam costs a heart per card, and leaving it does not', () => {
  const map = ['d..', 'S..'];
  assert.equal(play({ map }, 'W W').players[0].hearts, 1);
  assert.equal(play({ map }, 'X').players[0].hearts, 2);
  assert.equal(play({ map }, 'F1').players[0].hearts, 3);
});

test('being pushed through a beam hurts', () => {
  const s = play({ map: ['##d##', '.S...', '#####'], robots: [{ x: 0, y: 1, facing: 'E', program: ['F2'] }] }, 'W');
  assert.deepEqual([s.players[0].x, s.players[0].hearts], [3, 2]);
});

test('a box blocks a beam', () => {
  assert.equal(play({ map: ['##d##', 'SB...', '.....'] }, 'F1 R F1 L F3').players[0].x, 4);
});

test('mirrors turn by the side that is bumped, once per card', () => {
  const turn = (map, facing, program) => play({ map, facing }, program).mirrors[0].turn;
  assert.equal(turn(['S-.'], 'E', 'F1'), 1);      // left side: clockwise
  assert.equal(turn(['.-S'], 'W', 'F1'), 1);      // right side: clockwise
  assert.equal(turn(['S', '-'], 'S', 'F1'), 3);   // top: anticlockwise
  assert.equal(turn(['-', 'S'], 'N', 'F1'), 3);   // bottom: anticlockwise
  assert.equal(turn(['S-.'], 'E', 'F3'), 1);
});

test('each mirror position sends the beam the right way', () => {
  // The laser fires right into a mirror in the middle; see which target lights up.
  const lit = (m) => load({ map: ['..T..', '.....', `r.${m}.T`, '.....', '..T..', 'S....'], facing: 'E' }).state.lit;
  assert.deepEqual(lit('/'), ['2,0']);
  assert.deepEqual(lit('\\'), ['2,4']);
  assert.deepEqual(lit('-'), ['4,2']);
  assert.deepEqual(lit('|'), []);
});

test('beams from every side bounce off a slanted mirror correctly', () => {
  // [laser, its place] fires into \ in the centre; the target sits where the beam should leave.
  const lit = (map) => load({ map: [...map, 'S..'], facing: 'E' }).state.lit.length;
  assert.equal(lit(['.d.', '.\\T', '...']), 1);   // down leaves right
  assert.equal(lit(['...', 'T\\.', '.u.']), 1);   // up leaves left
  assert.equal(lit(['.T.', '.\\l', '...']), 1);   // left leaves up
  assert.equal(lit(['.d.', 'T/.', '...']), 1);    // down leaves left
  assert.equal(lit(['...', './T', '.u.']), 1);    // up leaves right
  assert.equal(lit(['...', './l', '.T.']), 1);    // left leaves down
});

test('doors open only while the target is lit', () => {
  const map = ['S.D.', 'r.BT'];
  assert.equal(load({ map, facing: 'E' }).state.open, false);
  assert.equal(play({ map }, 'F2').players[0].x, 1);
  assert.equal(play({ map: ['S.D.', 'r..T'] }, 'F3').players[0].x, 3);
});

test('bridges hold only while lit, but never drop what is on them', () => {
  const lit = ['S==.', 'r..T'];
  assert.equal(play({ map: lit }, 'F3').players[0].x, 3);
  assert.equal(play({ map: ['S==.', 'r.BT'] }, 'F1').players[0].hearts, 2);
  // The other robot walks into the beam while the player is on the bridge.
  const robots = [{ x: 1, y: 2, facing: 'N', program: ['F1', 'W', 'W', 'W'] }];
  const s = play({ map: ['S==.', 'r..T', '....'], robots }, 'F1 W');
  assert.deepEqual([s.open, s.players[0].x, s.players[0].hearts], [false, 1, 3]);
  assert.equal(play({ map: ['S==.', 'r..T', '....'], robots }, 'F1 F1').players[0].hearts, 2);
});

test('power belts run only while lit', () => {
  assert.equal(play({ map: ['Seee.', 'r...T'] }, 'F1').players[0].x, 2);
  assert.equal(play({ map: ['Seee.', 'r.B.T'] }, 'F1').players[0].x, 1);
});

test('sleeping robots play only while lit, and carry on where they left off', () => {
  const robots = [{ x: 0, y: 2, facing: 'E', program: ['F1', 'F2'], powered: true }];
  const awake = play({ map: ['S...', 'r..T', '....'], robots }, 'W').npcs[0];
  assert.deepEqual([awake.x, awake.pc], [1, 1]);
  const asleep = play({ map: ['S...', 'r.BT', '....'], robots }, 'W W').npcs[0];
  assert.deepEqual([asleep.x, asleep.pc], [0, 0]);
});

test('other robots repeat their program and push the player', () => {
  const s = play({ map: ['.S...'], robots: [{ x: 0, y: 0, facing: 'E', program: ['F1', 'W'] }] }, 'W W W');
  assert.deepEqual([s.npcs[0].x, s.players[0].x, s.npcs[0].pc], [2, 3, 1]);
});

test('Wait lets the board carry on, Stop off the flag ends the round', () => {
  assert.deepEqual(pos(play({ map: ['S>>>.'] }, 'F1 W').players[0]), [3, 0]);
  const p = play({ map: ['S...G'] }, 'F1 X F1').players[0];
  assert.deepEqual([p.x, p.out], [1, 'stopped']);
});

test('portals carry robots onward, facing the same way', () => {
  const map = ['S.O.', '....', 'P...'];
  assert.deepEqual(pos(play({ map }, 'F2').players[0]), [0, 2]);
  const p = play({ map }, 'F3').players[0];
  assert.deepEqual([...pos(p), p.angle], [1, 2, 1]);
});

test('boxes, belts and other robots use portals too', () => {
  assert.deepEqual(pos(play({ map: ['SBO.', 'P...'] }, 'F1').boxes[0]), [0, 1]);
  assert.deepEqual(pos(play({ map: ['S>O.', 'P...'] }, 'F1').players[0]), [0, 1]);
  assert.deepEqual(pos(play({ map: ['S...', '..O.', 'P...'], robots: [{ x: 0, y: 1, facing: 'E', program: ['F2'] }] }, 'W').npcs[0]), [0, 2]);
});

test('something on the far portal is pushed along, or blocks the way in', () => {
  let s = play({ map: ['SBO.', 'P...'] }, 'F1 F1');
  assert.deepEqual([pos(s.players[0]), pos(s.boxes[0])], [[0, 1], [1, 1]]);
  s = play({ map: ['SBO.', 'P#..'] }, 'F1 F1');
  assert.deepEqual([pos(s.players[0]), pos(s.boxes[0])], [[1, 0], [0, 1]]);
});

test('a push that comes back to where it began goes nowhere', () => {
  assert.deepEqual(pos(play({ map: ['SPO.'] }, 'F1 F1').players[0]), [3, 0]);
  const s = play({ map: ['PSBO'] }, 'F1 F1 F1');
  assert.ok(s.players[0].hearts > 0);
  assert.notDeepEqual(pos(s.players[0]), pos(s.boxes[0]));
});

test('beams go through portals, and anything on either portal stops them', () => {
  const beam = (map) => load({ facing: 'E', map }).state;
  assert.equal(beam(['rO.S', 'P..T']).open, true);
  assert.equal(beam(['rO.S', 'PB.T']).open, false);
  assert.equal(beam(['r.OS', '....', 'P..O'.replace('O', '.')]).beams.length, 2);
  assert.ok(beam(['rO.P', 'S...']).beams.length >= 2);
  assert.ok(beam(['rP.O', 'S...']).beams.length >= 2, 'a beam that loops still ends');
  assert.equal(play({ map: ['rB.O', 'S...', 'P..T'], facing: 'E' }, 'W').open, false);
  // Driving into the light that comes out of a portal is still a bump into a barrier.
  const p = play({ map: ['r..O', 'S...', 'P...'], facing: 'S' }, 'F1').players[0];
  assert.deepEqual([...pos(p), p.hearts], [0, 1, 2]);
});

test('going through a portal is shown in two steps', () => {
  const { board, state } = load({ facing: 'E', map: ['SO.', 'P..'] });
  const { frames, state: s } = beat(board, state, ['F1']);
  assert.deepEqual(frames.map((f) => f.kind), ['portal', 'moved']);
  assert.deepEqual([pos(frames[0].state.players[0]), frames[0].state.players[0].warp], [[1, 0], true]);
  assert.deepEqual([pos(s.players[0]), s.players[0].warp, s.players[0].via], [[0, 1], undefined, undefined]);
});

test('Stop wins only on the flag with everything done', () => {
  assert.equal(play({ map: ['SbG'] }, 'F2 X').end, 'won');
  assert.equal(play({ map: ['S.G', '.b.'] }, 'F2 X').end, null);
  assert.equal(play({ map: ['S2G', '.1.'] }, 'F2 X').end, null);
  assert.equal(play({ map: ['S.G', '.Bx'] }, 'F2 X').end, null);
  assert.equal(play({ map: ['S.G'] }, 'F2').end, null);
});
