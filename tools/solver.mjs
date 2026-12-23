// Finds the fewest cards that finish a level without losing a heart (breadth-first search).
// Usage: node tools/solver.mjs [part of a level name]    or import { solve }
import { pathToFileURL } from 'node:url';
import { CARDS } from '../engine.js';
import { load, beat, HEARTS } from '../world.js';

const mod = (n) => ((n % 4) + 4) % 4;
const id = (s) => {
  const p = s.players[0];
  return [p.x, p.y, mod(p.angle), [...p.got].sort().join('_'), p.next,
    s.npcs.map((r) => [r.x, r.y, mod(r.angle), r.pc]).join('_'),
    s.boxes.map((b) => b.x * 100 + b.y).sort().join('_'),
    s.mirrors.map((m) => m.turn).join(''), s.bridges.map((b) => +b.up).join('')].join();
};

export function solve(level, limit = Infinity) {
  const { board, state } = load(level);
  const cards = level.cards ?? Object.keys(CARDS);
  let edge = [{ state, card: null, from: null }];
  const seen = new Set([id(state)]);
  while (edge.length) {
    const next = [];
    for (const node of edge) {
      for (const card of cards) {
        const r = beat(board, node.state, [card], { record: false }).state;
        const step = { state: r, card, from: node };
        if (r.end === 'won') {
          const program = [];
          for (let n = step; n.card; n = n.from) program.unshift(n.card);
          return program;
        }
        if (r.end || r.players[0].hearts < HEARTS || r.players[0].out) continue;
        const k = id(r);
        if (seen.has(k)) continue;
        if (seen.size >= limit) return undefined;      // gave up, which is not the same as impossible
        seen.add(k);
        next.push(step);
      }
    }
    edge = next;
  }
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { FACTORY } = await import('../factory-levels.js');
  const want = (process.argv[2] ?? '').toLowerCase();
  for (const level of FACTORY.filter((l) => l.name.toLowerCase().includes(want))) {
    const t = Date.now();
    const p = solve(level, 3e6);
    console.log(`${level.name}: ${p ? `${p.length} cards  ${p.join(' ')}` : p === null ? 'IMPOSSIBLE' : 'gave up'}  (${Date.now() - t} ms)`);
  }
}
