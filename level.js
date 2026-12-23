// What a level may contain, and how one is packed into a link. No page code here.
// Links come from other people, so everything read from one is checked before it is used.
import { CARDS } from './engine.js';

export const LIMITS = { min: 3, max: 14, robots: 6, program: 8, round: 10, name: 40, tip: 140 };
export const PLAY = ['both', 'race', 'team'];   // how several players may play a level
export const TILES = '.~*#^>v<nesw=urdl-\\|/TDSGbBxOP123456789';
const FACES = 'NESW';

const count = (level, c) => level.map.join('').split(c).length - 1;

// Returns the problems with a level in words a child can act on. An empty list means it is ready to play.
export function problems(level) {
  const found = [];
  const starts = count(level, 'S');
  const flags = count(level, 'G');
  if (!starts) found.push('Add a start for the robot.');
  if (starts > 4) found.push('There can be at most 4 starts.');
  if (flags !== 1) found.push(flags ? 'There can be only one flag.' : 'Add a flag.');
  if (count(level, 'B') < count(level, 'x')) found.push('Add more boxes: every box place needs one.');
  const powered = [...'nesw=D'].some((c) => count(level, c)) || level.robots.some((r) => r.powered);
  if (powered && !count(level, 'T')) found.push('Add a light target, so the doors, bridges, lamp belts and sleepy robots can work.');
  if (count(level, 'T') && ![...'urdl'].some((c) => count(level, c))) found.push('Add a laser to light the target.');
  if (count(level, 'O') !== 1 || count(level, 'P') !== 1) {
    if (count(level, 'O') || count(level, 'P')) found.push('Portals come in pairs: use one orange and one blue.');
  }
  if (level.robots.some((r) => !r.program.length)) found.push('Give every robot at least one card.');
  const numbers = level.map.join('').replace(/[^1-9]/g, '').split('').sort().join('');
  if (numbers !== '123456789'.slice(0, numbers.length)) found.push('Checkpoints must count up from 1.');
  return found;
}

// Builds a clean level from untrusted data, or throws.
export function clean(raw) {
  const bad = () => { throw new Error('This is not a Robot Factory level.'); };
  const whole = (n, low, high) => (Number.isInteger(n) && n >= low && n <= high ? n : bad());
  const text = (s, max) => (typeof s === 'string' ? s.slice(0, max) : '');
  if (!raw || !Array.isArray(raw.map) || !Array.isArray(raw.robots)) bad();
  whole(raw.map.length, LIMITS.min, LIMITS.max);
  const width = whole(raw.map[0]?.length, LIMITS.min, LIMITS.max);
  for (const row of raw.map) {
    if (typeof row !== 'string' || row.length !== width || [...row].some((c) => !TILES.includes(c))) bad();
  }
  if (raw.robots.length > LIMITS.robots || !FACES.includes(raw.facing) || raw.facing?.length !== 1) bad();
  const taken = new Set();
  const robots = raw.robots.map((r) => {
    if (!r || !Array.isArray(r.program) || r.program.length > LIMITS.program) bad();
    if (r.program.some((id) => !Object.hasOwn(CARDS, id) || id === 'X')) bad();
    if (typeof r.facing !== 'string' || r.facing.length !== 1 || !FACES.includes(r.facing)) bad();
    const x = whole(r.x, 0, width - 1);
    const y = whole(r.y, 0, raw.map.length - 1);
    if (raw.map[y][x] !== '.' || taken.has(`${x},${y}`)) bad();
    taken.add(`${x},${y}`);
    return { x, y, facing: r.facing, program: [...r.program], powered: !!r.powered };
  });
  return {
    name: text(raw.name, LIMITS.name), tip: text(raw.tip, LIMITS.tip), facing: raw.facing,
    round: whole(raw.round, 1, LIMITS.round), map: [...raw.map], robots,
    play: PLAY.includes(raw.play) ? raw.play : 'both',
  };
}

/* ---------- links ---------- */
// The leading 1 is the format number, so old links can still be read if the format ever changes.
export function encode(level) {
  const short = [level.name, level.tip, level.facing, level.round, level.map,
    level.robots.map((r) => [r.x, r.y, r.facing, r.program, r.powered ? 1 : 0])];
  if (level.play && level.play !== 'both') short.push(level.play);   // left out when 'both', as in links made before this existed
  const bytes = new TextEncoder().encode(JSON.stringify(short));
  const base64 = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
  return `1${base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

export function decode(code) {
  if (typeof code !== 'string' || code[0] !== '1' || code.length > 8000) throw new Error('This level link is not complete.');
  let short;
  try {
    const raw = atob(code.slice(1).replaceAll('-', '+').replaceAll('_', '/'));
    short = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
  } catch {
    throw new Error('This level link is not complete.');
  }
  if (!Array.isArray(short) || !Array.isArray(short[5])) throw new Error('This is not a Robot Factory level.');
  const [name, tip, facing, round, map, robots, play] = short;
  const level = clean({
    name, tip, facing, round, map, play,
    robots: robots.map((r) => (Array.isArray(r) ? { x: r[0], y: r[1], facing: r[2], program: r[3], powered: r[4] } : null)),
  });
  const wrong = problems(level);
  if (wrong.length) throw new Error('This level is not finished.');
  return level;
}
