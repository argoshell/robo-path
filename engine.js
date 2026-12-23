// Game rules only: no page code here, so the tests can run it in Node.
export const CARDS = {
  F1: { label: 'Move 1', move: 1 },
  F2: { label: 'Move 2', move: 2 },
  F3: { label: 'Move 3', move: 3 },
  L: { label: 'Turn left', turn: -1 },
  R: { label: 'Turn right', turn: 1 },
  U: { label: 'Turn around', turn: 2 },
  W: { label: 'Wait', wait: true },   // Factory only
  X: { label: 'Stop', stop: true },
};

export const DIRS = 'NESW';
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];
const key = (x, y) => `${x},${y}`;

export function parse(level) {
  const board = {
    w: Math.max(...level.map.map((r) => r.length)), h: level.map.length,
    tiles: [], path: new Set(), batteries: [], dir: DIRS.indexOf(level.facing),
  };
  level.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    board.tiles.push({ x, y });
    board.path.add(key(x, y));
    if (c === 'S') board.start = { x, y };
    if (c === 'G') board.goal = { x, y };
    if (c === 'b') board.batteries.push(key(x, y));
  }));
  return board;
}

export const atGoal = (board, s) => s.x === board.goal.x && s.y === board.goal.y;
export const startState = (board) => ({ ...board.start, dir: board.dir, got: [] });

// Plays one card from a state. Returns the new state and the steps to animate.
export function playCard(board, state, card) {
  const { turn, move, stop } = CARDS[card];
  const steps = [];
  let { x, y, dir, got } = state;
  if (stop) {
    // The only way to win: stop on the flag with every battery.
    const won = atGoal(board, state) && got.length === board.batteries.length;
    return { state, steps: [{ type: 'stop' }], end: won ? 'goal' : 'stopped' };
  }
  if (turn) {
    dir = (dir + turn + 4) % 4;
    steps.push({ type: 'turn', turn });
    return { state: { x, y, dir, got }, steps };
  }
  for (let i = 0; i < move; i++) {
    x += DX[dir];
    y += DY[dir];
    if (!board.path.has(key(x, y))) {
      steps.push({ type: 'splash', dx: DX[dir], dy: DY[dir] });
      return { state: { x, y, dir, got }, steps, end: 'splash' };
    }
    const step = { type: 'move', x, y };
    if (board.batteries.includes(key(x, y)) && !got.includes(key(x, y))) {
      got = [...got, key(x, y)];
      step.battery = key(x, y);
    }
    steps.push(step);
  }
  return { state: { x, y, dir, got }, steps };
}

// Runs a whole program. end is 'goal', 'splash', 'stopped' (Stop in
// the wrong place) or 'short' (ran out of cards without a Stop).
export function run(board, program) {
  let state = startState(board);
  const steps = [];
  for (let i = 0; i < program.length; i++) {
    const r = playCard(board, state, program[i]);
    state = r.state;
    steps.push(...r.steps.map((s) => ({ ...s, card: i })));
    if (r.end) return { steps, end: r.end, card: i, state };
  }
  return { steps, end: 'short', state };
}
