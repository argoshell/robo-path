import test from 'node:test';
import assert from 'node:assert/strict';
import { FACTORY } from '../factory-levels.js';
import { clean, problems, encode, decode } from '../level.js';

const whole = (l) => ({ tip: '', robots: [], ...l });
const good = () => ({
  name: 'Ünïcode 🤖 <b>', tip: 'Go!', facing: 'N', round: 4, map: ['S..', '...', '..G'],
  robots: [{ x: 1, y: 1, facing: 'W', program: ['F1', 'W'], powered: false }], play: 'both',
});

test('every built-in level is a proper level with no problems', () => {
  for (const l of FACTORY) {
    const wide = l.map[0].length;
    assert.ok(l.map.every((r) => r.length === wide), l.name);
    if (l.map.length < 3) continue;                 // the first lesson is a single row, smaller than the editor allows
    assert.deepEqual(problems(clean(whole(l))), [], l.name);
  }
});

test('level names are not repeated, because finished levels are kept by name', () => {
  assert.equal(new Set(FACTORY.map((l) => l.name)).size, FACTORY.length);
});

test('a level survives being packed into a link', () => {
  assert.deepEqual(decode(encode(good())), good());
  assert.match(encode(good()), /^1[\w-]+$/);
  for (const l of FACTORY.filter((x) => x.part === 'Mission')) {
    assert.deepEqual(decode(encode(whole(l))).map, l.map);
    assert.ok(encode(whole(l)).length < 1000, 'short enough to send in a message');
  }
});

test('a link remembers how several players may play, and older links allow both', () => {
  assert.equal(decode(encode({ ...good(), play: 'race' })).play, 'race');
  assert.equal(decode(encode({ ...good(), play: 'nonsense' })).play, 'both');
  assert.equal(encode({ ...good(), play: undefined }), encode(good()));
});

test('broken or tampered links are refused', () => {
  const code = encode(good());
  for (const bad of ['', '1', 'hello', '2' + code.slice(1), code.slice(0, -9), '1' + btoa('null'), '1' + btoa('[1,2]'), '1' + btoa('{"a":1}')]) {
    assert.throws(() => decode(bad), Error, bad);
  }
  const spoil = (fn) => { const l = good(); fn(l); return () => decode(encode(l)); };
  assert.throws(spoil((l) => { l.map[0] = 'S.?'; }));
  assert.throws(spoil((l) => { l.map[0] = 'S.'; }));
  assert.throws(spoil((l) => { l.map = Array(99).fill('...'); }));
  assert.throws(spoil((l) => { l.map[2] = '...'; }), /not finished/);
  assert.throws(spoil((l) => { l.facing = 'NE'; }));
  assert.throws(spoil((l) => { l.facing = ''; }));
  assert.throws(spoil((l) => { l.round = 1000; }));
  assert.throws(spoil((l) => { l.robots[0].x = 9; }));
  assert.throws(spoil((l) => { l.robots[0].program = ['constructor']; }));
  assert.throws(spoil((l) => { l.robots.push(l.robots[0]); }));
  assert.throws(spoil((l) => { l.robots = Array(50).fill(l.robots[0]); }));
});

test('portals must be a pair', () => {
  const l = good();
  l.map = ['S.O', '...', 'P.G'];
  assert.deepEqual(problems(l), []);
  l.map = ['S.O', '...', 'O.G'];
  assert.equal(problems(l).length, 1);
  l.map = ['S.O', '...', '..G'];
  assert.equal(problems(l).length, 1);
});

test('problems are explained', () => {
  const l = good();
  l.map = ['.D.', '.xx', '.B.'];
  l.robots[0].program = [];
  assert.equal(problems(l).length, 5);
});
