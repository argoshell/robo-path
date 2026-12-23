import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORY } from '../factory-levels.js';
import { load, beat } from '../world.js';

// Shortest answers found with: node tools/solver.mjs "mission name"
// Searching again takes minutes on the big boards, so the tests only replay them.
// If a map or a rule changes and one fails, run the solver and paste the new answer here.
const ANSWERS = {
  'Battery run': 'R F3 F3 F3 U F2 F3 R F2 F3 L F2 L F3 U F3 L F2 R F1 F3 R F3 F2 F3 X',
  'Post office': 'R F1 L F1 F3 F3 U F1 F3 F3 L F1 F3 R F2 U F1 L F1 R F1 R F2 U F2 R F3 R F2 F3 L F1 F3 X',
  'Grand tour': 'R F1 F3 L F1 F3 L F1 F3 R F2 F3 R F1 F3 F3 F3 R F3 F3 F3 F1 F3 F3 L F1 U F1 L F1 L F1 X',
  'Power station': 'R F3 F3 U F1 R F1 F3 U F1 R F3 R F3 L F2 R F1 F3 R F1 F3 R F1 L F1 L F1 R F2 F3 R F1 F3 X',
  'Night shift': 'F3 L R F1 R F3 F3 R F2 R F2 U F2 L F1 F3 F3 R F2 R F1 F3 F3 X',
  Lighthouse: 'F2 R F3 F3 F3 L F3 U F2 F3 R F1 R F2 L F3 U F3 F3 F3 X',
  'Special portal delivery': 'L L L F1 L F2 F3 R F1 L F1 R F2 R F1 U F1 L F2 L F3 L F3 F3 R F3 F3 L F1 X',
  'The whole works': 'F1 F1 R F2 F3 U F1 F3 L F2 L F1 F3 R F3 F3 F3 R F2 F3 U F2 L F3 U F1 L F3 L F1 F3 R F1 F3 R F2 X',
};

FACTORY.filter((l) => l.part === 'Mission').forEach((level) => {
  test(`mission "${level.name}" can be finished unhurt`, () => {
    const { board, state } = load(level);
    let s = state;
    for (const card of ANSWERS[level.name].split(' ')) s = beat(board, s, [card], { record: false }).state;
    assert.equal(s.end, 'won');
    assert.equal(s.players[0].hearts, 3);
  });
});
