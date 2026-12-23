// Rules of the Robot Factory: no page code here, so the tests can run it in Node.
// The order of play within one card is described in docs/PLAN.md.
import { CARDS, DIRS, DX, DY } from './engine.js';

export const HEARTS = 3;
const BELTS = '^>v<';                 // same order as DIRS
const POWER_BELTS = 'nesw';           // run only while the light is on
const EMITTERS = 'urdl';              // laser firing up, right, down, left
const PORTALS = 'OP';                 // orange and blue
const MIRRORS = '-\\|/';              // each is the one before, turned clockwise
const key = (x, y) => `${x},${y}`;
const facing = (e) => ((e.angle % 4) + 4) % 4;   // angle counts quarter turns and never wraps, so turns animate the short way

/* ---------- reading a level ---------- */
// Splits a level into the fixed board and the state that changes during play.
// mode is 'race' (everyone does every job, first to the flag wins) or 'team' (jobs are shared). One player needs neither.
// On a crowded board there may be room for fewer players than asked for.
export function load(level, playerCount = 1, mode = 'team') {
  const board = {
    w: Math.max(...level.map.map((r) => r.length)), h: level.map.length,
    tiles: new Map(), checkpoints: 0, batteries: 0, spots: [], emitters: [], sensors: [], portals: {},
  };
  const state = { mode: playerCount > 1 ? mode : 'solo', players: [], npcs: [], boxes: [], mirrors: [], bridges: [], open: false, beams: [], lit: [], end: null };
  const starts = [];
  level.map.forEach((row, y) => [...row].forEach((c, x) => {
    let tile = c;
    if (c === 'S') { starts.push({ x, y, angle: DIRS.indexOf(level.faces?.[starts.length] ?? level.facing) }); tile = '.'; }
    if (c === 'B') { state.boxes.push({ x, y, home: { x, y }, jumps: 0 }); tile = '.'; }
    if (MIRRORS.includes(c)) { state.mirrors.push({ x, y, turn: MIRRORS.indexOf(c) }); tile = 'm'; }
    if (c === '=') state.bridges.push({ x, y, up: false });
    if (PORTALS.includes(c)) board.portals[c] = { x, y };
    if (c === 'x') board.spots.push({ x, y });
    if (c === 'b') board.batteries++;
    if (c === 'T') board.sensors.push(key(x, y));
    if (EMITTERS.includes(c)) board.emitters.push({ x, y, dir: EMITTERS.indexOf(c) });
    if (c >= '1' && c <= '9') board.checkpoints++;
    board.tiles.set(key(x, y), tile);
  }));
  const [start] = starts;
  const player = (spot) => {
    const home = { x: spot.x, y: spot.y, angle: spot.angle ?? start.angle };
    return { ...home, home, hearts: HEARTS, save: home, got: [], next: 1, out: false, jumps: 0 };
  };
  state.npcs = (level.robots ?? []).map((r) => {
    const home = { x: r.x, y: r.y, angle: DIRS.indexOf(r.facing) };
    return { ...home, home, program: r.program, powered: !!r.powered, pc: 0, jumps: 0 };
  });
  if (start) {
    state.players.push(player(start));
    for (const spot of [...starts.slice(1), ...startSpots(board, state, start)]) {
      if (state.players.length >= playerCount) break;
      if (thingAt(state, spot.x, spot.y)) continue;
      state.players.push(player(spot));
      if (refreshLasers(board, state).size) state.players.pop();   // never start in a beam
    }
  }
  board.starts = state.players.map((p) => p.home);
  refreshLasers(board, state);
  return { board, state };
}

// Empty floor that can be driven to from the start, nearest first: where the other players begin.
function startSpots(board, s, start) {
  const queue = [start];
  const seen = new Set([key(start.x, start.y)]);
  for (const { x, y } of queue) {
    for (let d = 0; d < 4; d++) {
      const n = { x: x + DX[d], y: y + DY[d] };
      if (seen.has(key(n.x, n.y)) || isHazard(board, s, n.x, n.y) || isSolid(board, s, n.x, n.y)) continue;
      seen.add(key(n.x, n.y));
      queue.push(n);
    }
  }
  return queue.filter((q) => tileAt(board, q.x, q.y) === '.' && !thingAt(s, q.x, q.y));
}

/* ---------- looking things up ---------- */
const tileAt = (board, x, y) => board.tiles.get(key(x, y)) ?? '~';
const bridgeUp = (s, x, y) => s.bridges.some((b) => b.up && b.x === x && b.y === y);
function isHazard(board, s, x, y) {
  const t = tileAt(board, x, y);
  return t === '~' || t === '*' || (t === '=' && !bridgeUp(s, x, y));
}
// Where something ends up when it enters a tile: a portal leads to the other one. Undefined if it is not a portal.
const exit = (board, x, y) => board.portals[{ O: 'P', P: 'O' }[tileAt(board, x, y)]];
const things = (s) => [...s.players, ...s.npcs, ...s.boxes];
const thingAt = (s, x, y) => things(s).find((e) => !e.sunk && e.x === x && e.y === y);
export const doorOpen = (s, x, y) => s.open || !!thingAt(s, x, y);

function isSolid(board, s, x, y) {
  const t = tileAt(board, x, y);
  return t === '#' || t === 'm' || t === 'T' || EMITTERS.includes(t) || (t === 'D' && !doorOpen(s, x, y));
}

export const onFlag = (board, p) => tileAt(board, p.x, p.y) === 'G';

// What a player still has to do before the flag counts.
export function todo(board, s, p) {
  return {
    batteries: board.batteries - p.got.length,
    boxes: board.spots.filter((t) => !s.boxes.some((b) => b.x === t.x && b.y === t.y)).length,
    checkpoints: board.checkpoints - (p.next - 1),
  };
}
const allDone = (board, s, p) => Object.values(todo(board, s, p)).every((n) => n === 0);

/* ---------- lasers ---------- */
function reflect(turn, dir) {
  const flat = turn === 0;            // -
  const tall = turn === 2;            // |
  if (flat || tall) return (dir % 2 === 1) === flat ? dir : null;   // slips past the thin edge, or bounces straight back
  return turn === 1 ? 3 - dir : [1, 0, 3, 2][dir];                  // \ then /
}

function trace(board, s) {
  const beams = [];
  const hit = new Set();
  const lit = new Set();
  for (const { x: ex, y: ey, dir: ed } of board.emitters) {
    let [x, y, dir] = [ex, ey, ed];
    let points = [[x, y]];
    const seen = new Set();
    for (;;) {
      x += DX[dir];
      y += DY[dir];
      const t = tileAt(board, x, y);
      if (!board.tiles.has(key(x, y)) && (x < 0 || y < 0 || x >= board.w || y >= board.h)) {
        points.push([x - DX[dir] * 0.4, y - DY[dir] * 0.4]);
        break;
      }
      if (t === 'm') {
        const step = `${key(x, y)},${dir}`;
        const next = seen.has(step) ? null : reflect(s.mirrors.find((m) => m.x === x && m.y === y).turn, dir);
        seen.add(step);
        points.push([x, y]);
        if (next === null) break;
        dir = next;
        continue;
      }
      const through = !thingAt(s, x, y) && exit(board, x, y);
      if (through) {
        const step = `${key(x, y)},${dir}`;
        points.push([x, y]);
        if (seen.has(step)) break;    // going round for ever
        seen.add(step);
        beams.push(points);
        ({ x, y } = through);
        points = [[x, y]];
      }
      const thing = thingAt(s, x, y);
      if (thing || isSolid(board, s, x, y)) {
        if (s.players.includes(thing)) hit.add(thing);
        if (t === 'T') lit.add(key(x, y));
        points.push([x - DX[dir] * 0.36, y - DY[dir] * 0.36]);
        break;
      }
    }
    beams.push(points);
  }
  return { beams, hit, lit };
}

// Doors follow the lasers and lasers pass open doors, so settle the two together.
function refreshLasers(board, s) {
  let r;
  for (let i = 0; i < 4; i++) {
    r = trace(board, s);
    const open = board.sensors.length > 0 && r.lit.size === board.sensors.length;
    if (open === s.open) break;
    s.open = open;
  }
  // A bridge, like a door, stays put while something is on it.
  for (const b of s.bridges) b.up = s.open || (b.up && !!thingAt(s, b.x, b.y));
  s.beams = r.beams;
  s.lit = [...r.lit];
  return r.hit;
}

/* ---------- moving ---------- */
// chain holds the things already being pushed: portals can lead a push back to where it began.
function shove(board, s, e, dir, chain = []) {
  const step = { x: e.x + DX[dir], y: e.y + DY[dir] };
  if (isSolid(board, s, step.x, step.y)) return false;
  const to = exit(board, step.x, step.y) ?? step;
  const other = thingAt(s, to.x, to.y);
  if (other && (other === e || chain.includes(other) || !shove(board, s, other, dir, [...chain, e]))) return false;
  enter(e, step, to);
  return true;
}

// Moves something onto a tile. via remembers the portal it went in by, until that has been shown.
function enter(e, step, to) {
  if (to !== step) e.via = step;
  e.x = to.x;
  e.y = to.y;
}

// Drives one tile ahead. Returns 'moved', 'bump' (turned a mirror) or 'blocked'.
function drive(board, s, e) {
  const dir = facing(e);
  const mirror = s.mirrors.find((m) => m.x === e.x + DX[dir] && m.y === e.y + DY[dir]);
  if (mirror) {
    // Driving left or right hits a left or right side: clockwise. Up or down: anticlockwise.
    mirror.turn = (mirror.turn + (dir % 2 === 1 ? 1 : 3)) % 4;
    mirror.angle = (mirror.angle ?? 0) + (dir % 2 === 1 ? 1 : -1);
    return 'bump';
  }
  return shove(board, s, e, dir) ? 'moved' : 'blocked';
}

// The free floor tile nearest to a spot, for things coming back after a fall.
function freeSpot(board, s, from) {
  const queue = [from];
  const seen = new Set([key(from.x, from.y)]);
  for (const { x, y } of queue) {
    if (!isHazard(board, s, x, y) && !isSolid(board, s, x, y) && !exit(board, x, y) && !thingAt(s, x, y)) return { x, y };
    for (let d = 0; d < 4; d++) {
      const n = { x: x + DX[d], y: y + DY[d] };
      if (seen.has(key(n.x, n.y)) || !board.tiles.has(key(n.x, n.y))) continue;
      seen.add(key(n.x, n.y));
      queue.push(n);
    }
  }
  return from;
}

/* ---------- one card ---------- */
const copy = (s) => ({
  ...s,
  players: s.players.map((p) => ({ ...p, got: [...p.got] })),
  ...Object.fromEntries(['npcs', 'boxes', 'mirrors', 'bridges'].map((k) => [k, s[k].map((e) => ({ ...e }))])),
});

// Plays one card for every player (cards[i] may be missing), then the board.
// Returns the new state and, unless record is false, a list of { kind, state } frames to animate.
export function beat(board, before, cards, { record = true, first = 0 } = {}) {
  const s = copy(before);
  const frames = [];
  const frame = (kind) => { if (record) frames.push({ kind, state: copy(s) }); };

  // Lasers are always on. Being in a beam costs a heart, at most one per card.
  const reset = new Set();            // robots put back during this card sit it out
  const burned = new Set();
  const inBeam = (p) => p.out !== 'fell' && !p.sunk && refreshLasers(board, s).has(p);
  const burn = () => {
    const hit = s.players.filter((p) => inBeam(p) && !burned.has(p));
    if (!hit.length) return;
    hit.forEach((p) => { burned.add(p); p.hearts--; });
    const spent = hit.filter((p) => p.hearts <= 0);
    if (spent.length && s.mode !== 'race') s.end = 'lost';
    s.zapped = hit.map((p) => s.players.indexOf(p));
    frame('zap');
    delete s.zapped;
    if (!spent.length || s.end) return;
    for (const p of spent) {
      startOver(p);
      p.sunk = true;                  // out of the way while looking for a free tile
      Object.assign(p, freeSpot(board, s, p.save), { angle: p.save.angle, sunk: false });
      p.jumps++;
    }
    refreshLasers(board, s);
    frame('return');
  };
  // In a race, running out of hearts sends only that robot back to begin again.
  const startOver = (p) => Object.assign(p, { hearts: HEARTS, got: [], next: 1, save: p.home, out: 'fell', spent: true });

  // After anything moves: pick things up, update lasers, show it, then deal with beams and falls.
  const settle = (kind) => {
    const hopping = things(s).filter((e) => e.via);
    if (hopping.length) {
      if (record) {
        // First show them going into the portal; the next frame has them at the other one.
        const now = copy(s);
        for (const e of things(now)) if (e.via) Object.assign(e, e.via, { warp: true });
        frames.push({ kind: 'portal', state: now });
      }
      for (const e of hopping) { delete e.via; e.jumps++; }
    }
    for (const p of s.players) {
      const t = tileAt(board, p.x, p.y);
      if (t === 'b' && !p.got.includes(key(p.x, p.y))) { p.got.push(key(p.x, p.y)); kind = 'pickup'; }
      if (t === String(p.next)) { p.next++; p.save = { x: p.x, y: p.y, angle: p.angle }; kind = 'pickup'; }
      // A team shares what it has collected, and comes back at the newest checkpoint.
      if (s.mode === 'team') s.players.forEach((q) => Object.assign(q, { got: [...p.got], next: p.next, save: p.save }));
    }
    refreshLasers(board, s);
    const fallen = things(s).filter((e) => isHazard(board, s, e.x, e.y));
    if (fallen.length) {
      fallen.forEach((e) => { e.sunk = true; });
      refreshLasers(board, s);
    }
    frame(fallen.length ? 'fall' : kind);
    burn();
    if (!fallen.length) return;
    for (const e of fallen) {
      const isPlayer = s.players.includes(e);
      if (isPlayer) {
        e.hearts--;
        e.out = 'fell';               // sits out the rest of the round
        if (e.hearts <= 0) {
          if (s.mode !== 'race') { s.end = 'lost'; continue; }
          startOver(e);
        }
      }
      const home = isPlayer ? e.save : e.home;
      Object.assign(e, freeSpot(board, s, home), 'angle' in home ? { angle: home.angle } : {});
      if (e.program) { e.pc = 0; reset.add(e); }
      e.sunk = false;
      e.jumps++;
    }
    refreshLasers(board, s);
    frame('return');
  };

  // 1. Players, one after another
  for (let n = 0; n < s.players.length && !s.end; n++) {
    const i = (first + n) % s.players.length;
    const p = s.players[i];
    const card = CARDS[cards[i]];
    if (!card || p.out) continue;
    if (card.stop) {
      if (onFlag(board, p) && allDone(board, s, p)) { s.end = 'won'; s.winner = i; }
      else p.out = 'stopped';         // done for this round
      frame('wait');
    } else if (card.wait) {
      frame('wait');
    } else if (card.turn) {
      p.angle += card.turn;
      settle('turn');
    } else {
      for (let k = 0; k < card.move && !p.out; k++) {
        const from = { x: p.x, y: p.y };
        const r = drive(board, s, p);
        settle(r);
        if (r !== 'moved' || s.end) break;
        if (inBeam(p)) {
          // A beam is a barrier: bounce back out of it and lose the rest of the card.
          if (Math.abs(p.x - from.x) + Math.abs(p.y - from.y) > 1) p.jumps++;   // back through a portal: do not slide there
          Object.assign(p, from);
          refreshLasers(board, s);
          frame('bounce');
          break;
        }
      }
    }
  }
  if (s.end) return { state: s, frames };

  // 2. Other robots, side by side in the animation but in list order in the rules
  const awake = s.npcs.map((r) => (s.open || !r.powered) && !reset.has(r));
  const busy = s.npcs.map((r, i) => awake[i] && CARDS[r.program[r.pc]]);
  for (let k = 0; k < 3 && !s.end; k++) {
    let any = false;
    s.npcs.forEach((r, i) => {
      const card = busy[i];
      if (!card || reset.has(r)) return;
      if (card.turn) { r.angle += card.turn; busy[i] = null; any = true; }
      else if (card.move > k) {
        any = true;
        if (drive(board, s, r) !== 'moved' || isHazard(board, s, r.x, r.y)) busy[i] = null;
      }
    });
    if (!any) break;
    settle('other');
  }
  s.npcs.forEach((r, i) => { if (awake[i] && !reset.has(r)) r.pc = (r.pc + 1) % r.program.length; });
  if (s.end) return { state: s, frames };

  // 3. Belts carry everything at the same moment
  const riding = new Map();
  for (const e of things(s)) {
    const t = tileAt(board, e.x, e.y);
    const d = s.open && POWER_BELTS.includes(t) ? POWER_BELTS.indexOf(t) : BELTS.indexOf(t);
    if (d < 0) continue;
    const step = { x: e.x + DX[d], y: e.y + DY[d] };
    riding.set(e, { step, ...(exit(board, step.x, step.y) ?? step) });
  }
  for (let stuck = [null]; stuck.length;) {
    stuck = [...riding].filter(([e, to]) => {
      const there = thingAt(s, to.x, to.y);
      const next = riding.get(there);
      const swap = next && next.x === e.x && next.y === e.y;
      const clash = [...riding].some(([o, t]) => o !== e && t.x === to.x && t.y === to.y);
      return isSolid(board, s, to.x, to.y) || (there && !next) || swap || clash;
    });
    stuck.forEach(([e]) => riding.delete(e));
  }
  if (riding.size) {
    riding.forEach(({ step, x, y }, e) => enter(e, step, x === step.x && y === step.y ? step : { x, y }));
    settle('belt');
  }
  if (s.end) return { state: s, frames };

  // 4. Anyone still standing in a beam is hurt by it
  burn();
  return { state: s, frames };
}

// Everyone may play again in a new round.
export const newRound = (s) => ({ ...s, players: s.players.map((p) => ({ ...p, out: false, spent: false })) });
