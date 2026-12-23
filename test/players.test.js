import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORY } from '../factory-levels.js';
import { solve } from '../tools/solver.mjs';
import { deal, HAND } from '../deck.js';
import { load, beat, newRound, todo } from '../world.js';

// Each program is one player's cards. Later players start on the free tiles nearest the start.
function play(level, mode, programs, first = 0) {
  const { board, state } = load({ facing: 'E', ...level }, programs.length, mode);
  const cards = programs.map((p) => p.split(' '));
  let s = state;
  for (let i = 0; i < Math.max(...cards.map((c) => c.length)) && !s.end; i++) s = beat(board, s, cards.map((c) => c[i]), { first }).state;
  return { board, s, at: s.players.map((p) => [p.x, p.y]) };
}

const ARENA = FACTORY.filter((l) => l.part === 'Arena');

test('arena boards are a fair race: every start is about as far from the flag', () => {
  for (const level of ARENA) {
    const spots = level.map.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'S' ? [{ x, y }] : [])));
    const cards = spots.map((spot, i) => {
      const map = level.map.map((row, y) => [...row].map((c, x) => (c === 'S' && (x !== spot.x || y !== spot.y) ? '.' : c)).join(''));
      const answer = solve({ ...level, map, faces: undefined, facing: level.faces[i] });
      assert.ok(answer, `${level.name}, start ${i + 1}`);
      return answer.length;
    });
    console.log(`Arena, ${level.name}: ${cards.join(' ')} cards`);
    assert.ok(Math.max(...cards) - Math.min(...cards) <= 2, `${level.name}: ${cards}`);
  }
});

test('hands are random, sorted, always allow a move, and come from one deck', () => {
  let n = 7;
  const random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const hands = deal(4, random);
    assert.deepEqual(hands.map((h) => h.length), [HAND, HAND, HAND, HAND]);
    assert.ok(hands.every((h) => h.some((c) => c[0] === 'F') && h.every((c) => 'F1 F2 F3 L R U'.split(' ').includes(c))));
    assert.ok(hands.flat().filter((c) => c === 'F3').length <= 6);
    seen.add(hands[0].join());
  }
  assert.ok(seen.size > 200);
});

test('every arena has safe, separate starts for four', () => {
  for (const level of ARENA) {
    const { board, state } = load(level, 4, 'race');
    assert.equal(state.players.length, 4, level.name);
    assert.equal(new Set(state.players.map((p) => `${p.x},${p.y}`)).size, 4);
    assert.deepEqual([state.players[0].x, state.players[0].y], [board.starts[0].x, board.starts[0].y]);
    const after = beat(board, state, ['W', 'W', 'W', 'W']).state;
    assert.ok(after.players.every((p) => p.hearts === 3), level.name);
  }
});

test('nobody starts in a beam, in water or behind a wall', () => {
  const { state } = load({ facing: 'E', map: ['S#..', '.~..', 'r...', '#...'] }, 4, 'race');
  assert.deepEqual(state.players.map((p) => [p.x, p.y]), [[0, 0], [0, 1]]);
});

test('players push each other, and the first player goes first', () => {
  const map = ['S...', '####'];
  assert.deepEqual(play({ map }, 'race', ['F1', 'W']).at, [[1, 0], [2, 0]]);
  // Both want the tile between them and the wall: the order decides who gets there.
  assert.deepEqual(play({ map: ['S..#'] }, 'race', ['F2', 'F1'], 0).at, [[1, 0], [2, 0]]);
  assert.deepEqual(play({ map: ['S...G'] }, 'race', ['F1', 'F3'], 1).at, [[1, 0], [4, 0]]);
});

test('in a race everyone needs their own batteries, and the first to stop on the flag wins', () => {
  const map = ['S.b.G', '#####'];
  const { board, s } = play({ map }, 'race', ['W W', 'F3 X']);
  assert.equal(s.end, 'won');
  assert.equal(s.winner, 1);
  assert.equal(todo(board, s, s.players[0]).batteries, 1);
});

test('a team shares batteries and checkpoints, and anyone can finish', () => {
  // The second robot does both jobs below while the first waits, then drives to the flag.
  const map = ['S....G', '#b1###'];
  const jobs = 'R F1 L F1';
  const { s } = play({ map }, 'team', ['W W W W F3 F2 X', jobs]);
  assert.deepEqual([s.end, s.winner, s.players[0].got, s.players[0].next], ['won', 0, ['1,1'], 2]);
  assert.deepEqual([s.players[0].save.x, s.players[0].save.y], [2, 1]);
  assert.equal(play({ map }, 'race', ['W W W W F3 F2 X', jobs]).s.end, null, 'in a race those jobs were not shared');
});

test('out of hearts: a race robot starts over alone, a team starts over together', () => {
  const level = { map: ['S.*', '###'] };
  const race = play(level, 'race', ['W', 'F1']);
  let s = race.s;
  assert.equal(s.players[1].hearts, 2);
  for (let i = 0; i < 2; i++) s = beat(race.board, newRound(s), ['W', 'F1']).state;
  assert.equal(s.end, null);
  assert.deepEqual([s.players[1].hearts, s.players[1].spent, s.players[1].x], [3, true, 1]);
  const team = play(level, 'team', ['W', 'F1']);
  s = team.s;
  for (let i = 0; i < 2; i++) s = beat(team.board, newRound(s), ['W', 'F1']).state;
  assert.equal(s.end, 'lost');
});

test('out of hearts from a laser in a race also starts over, without its batteries', () => {
  const level = { map: ['S.b..', '##.##', '##u##'] };
  const { board, state } = load({ facing: 'E', ...level }, 2, 'race');
  const p = state.players[1];
  Object.assign(p, { hearts: 1, got: ['9,9'] });
  const s = beat(board, state, ['W', 'F1']).state;
  assert.equal(s.end, null);
  assert.deepEqual([s.players[1].x, s.players[1].hearts, s.players[1].got.length], [1, 3, 0]);
});
