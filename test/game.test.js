import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../levels.js';
import { parse, playCard, run, startState } from '../engine.js';

// Shortest program for a level, found by breadth-first search.
function solve(level) {
  const board = parse(level);
  const id = (s) => [s.x, s.y, s.dir, [...s.got].sort().join('|')].join(';');
  let edge = [{ state: startState(board), program: [] }];
  const seen = new Set([id(edge[0].state)]);
  while (edge.length) {
    const next = [];
    for (const { state, program } of edge) {
      for (const card of level.cards) {
        const r = playCard(board, state, card);
        if (r.end === 'goal') return [...program, card];
        if (r.end === 'splash' || seen.has(id(r.state))) continue;
        seen.add(id(r.state));
        next.push({ state: r.state, program: [...program, card] });
      }
    }
    edge = next;
  }
  return null;
}

LEVELS.forEach((level, i) => {
  test(`level ${i + 1} (${level.name}) can be solved in its slots`, () => {
    const program = solve(level);
    assert.ok(program, 'no solution');
    console.log(`${i + 1}. ${level.name}: ${program.length}/${level.slots}  ${program.join(' ')}`);
    assert.ok(program.length <= level.slots, `needs ${program.length}, has ${level.slots}`);
    assert.equal(run(parse(level), program).end, 'goal');
  });
});

test('leaving the path is a splash and names the card', () => {
  const r = run(parse(LEVELS[1]), ['F1', 'F1', 'R']);
  assert.equal(r.end, 'splash');
  assert.equal(r.card, 1);
});

test('only a Stop card on the flag wins', () => {
  const board = parse(LEVELS[0]);
  assert.equal(run(board, ['F1', 'F1']).end, 'short');
  assert.equal(run(board, ['F1', 'F1', 'F1', 'X']).end, 'splash');
  assert.equal(run(board, ['F1', 'X', 'F1']).end, 'stopped');
  assert.equal(run(board, ['F1', 'F1', 'X']).end, 'goal');
});

test('stopping early is short', () => {
  assert.equal(run(parse(LEVELS[0]), ['F1']).end, 'short');
  assert.equal(run(parse(LEVELS[0]), []).end, 'short');
});

test('the flag does not count until the battery is collected', () => {
  const board = parse(LEVELS[7]);
  assert.equal(run(board, ['F3', 'F1', 'X']).end, 'stopped');
  assert.equal(run(board, ['F2', 'L', 'F2', 'U', 'F2', 'L', 'F2', 'X']).end, 'goal');
});

test('left, right and around turn the right way', () => {
  const board = parse({ map: ['###', '#S#', '###', 'G..'], facing: 'N' });
  const at = (p) => { const { x, y } = run(board, p).state; return [x, y]; };
  assert.deepEqual(at(['L', 'F1']), [0, 1]);
  assert.deepEqual(at(['R', 'F1']), [2, 1]);
  assert.deepEqual(at(['U', 'F1']), [1, 2]);
});
