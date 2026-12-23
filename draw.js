// Draws a factory board and moves things on it. Used by the game and by the level editor.
import { $, robotArt } from './ui.js';
import { doorOpen } from './world.js';

export const CELL = 100;
export const PAD = 40;
const mid = (n) => n * CELL + CELL / 2;
export const OTHERS = [
  { name: 'Purple robot', body: '#6a55d9', plate: '#46369c' },
  { name: 'Teal robot', body: '#128a8a', plate: '#0b5e5e' },
  { name: 'Brown robot', body: '#9a6420', plate: '#6b4412' },
  { name: 'Pink robot', body: '#c23a80', plate: '#8a2459' },
  { name: 'Black robot', body: '#2c3440', plate: '#55616f' },
  { name: 'Gray robot', body: '#6f7f88', plate: '#4a5861' },
];
// The players' own robots. ink is readable on body.
export const PLAYERS = [
  { name: 'Red', body: '#e5432d', plate: '#a82a18', ink: '#14303a' },
  { name: 'Blue', body: '#2a72d4', plate: '#184a90', ink: '#fff' },
  { name: 'Yellow', body: '#f5bd1f', plate: '#a87a08', ink: '#14303a' },
  { name: 'Green', body: '#37953f', plate: '#205c26', ink: '#14303a' },
];
// With several players each robot also wears its number, so nobody has to rely on color.
export const playerArt = (i, many) => robotArt(PLAYERS[i].body, PLAYERS[i].plate) + (many
  ? `<circle cy="14" r="17" fill="#fff"/><text y="23" text-anchor="middle" font-size="26" font-weight="700" fill="#14303a">${i + 1}</text>` : '');
export const other = (i) => OTHERS[i % OTHERS.length];

/* ---------- pictures ---------- */
const at = (x, y, inner, attrs = '') => `<g transform="translate(${mid(x)} ${mid(y)})" ${attrs}>${inner}</g>`;
const FLOOR = '<rect x="-47" y="-38" width="94" height="94" rx="10" fill="#9fb4b9"/><rect x="-47" y="-47" width="94" height="94" rx="10" fill="#e6eeef"/>';
const BLOCK = '<rect x="-47" y="-38" width="94" height="94" rx="10" fill="#1d2a31"/><rect x="-47" y="-47" width="94" height="94" rx="10" fill="#465a64"/>';

const ART = {
  '#': `${BLOCK}<path d="M-28-28h56v56h-56z" fill="none" stroke="#5d747f" stroke-width="6" stroke-linejoin="round"/>`,
  '*': `${FLOOR}<circle r="38" fill="#1c2430"/><path d="M0-34 8-14 26-24 17-6 36 0 17 6 26 24 8 14 0 34-8 14-26 24-17 6-36 0-17-6-26-24-8-14Z" fill="#e5432d"/><circle r="9" fill="#1c2430"/>`,
  x: `${FLOOR}<rect x="-34" y="-34" width="68" height="68" rx="6" fill="#f7dfb4" stroke="#8a5512" stroke-width="6" stroke-dasharray="14 9"/>`,
  b: `${FLOOR}<g class="battery"><rect x="-8" y="-34" width="16" height="10" rx="3" fill="#14303a"/>
    <rect x="-19" y="-27" width="38" height="58" rx="8" fill="#1d5fa8" stroke="#14303a" stroke-width="5"/><path d="M4-17-9 5H0L-4 21 10-2H1Z" fill="#fff"/></g>`,
  G: `${FLOOR}<g id="flag"><ellipse cx="-14" cy="34" rx="17" ry="6" fill="#9fb4b9"/>
    <path d="M-14 33V-37" stroke="#14303a" stroke-width="7" stroke-linecap="round"/><path d="M-11-36H34L22-19 34-2H-11Z" fill="#1f7440"/></g>`,
  T: `${BLOCK}<circle r="30" fill="#14303a" stroke="#fff" stroke-width="6"/><circle class="lamp" r="16"/>`,
  '=': `<rect x="-44" y="-44" width="88" height="88" rx="10" fill="none" stroke="#8cc4d1" stroke-width="5" stroke-dasharray="12 10"/>
    <g class="planks"><rect x="-47" y="-38" width="94" height="90" rx="8" fill="#6b4412"/><path d="M-47-36H47M-47-12H47M-47 12H47M-47 36H47" stroke="#dba95c" stroke-width="21"/></g>`,
  D: `${FLOOR}<path d="M-47-30V30M47-30V30" stroke="#14303a" stroke-width="10" stroke-linecap="round"/>
    <g class="shut"><rect x="-44" y="-22" width="88" height="44" rx="6" fill="#ffcf4d" stroke="#14303a" stroke-width="6"/>
    <path d="M-26 19-8-19M-2 19 16-19M22 19 36-10" stroke="#14303a" stroke-width="9"/></g>`,
};
// The two portals swirl opposite ways, so they can be told apart without color.
const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315].map((d) => `<circle transform="rotate(${d})" cy="-40" r="7"/>`).join('');
const portal = (color, light, way) => `${FLOOR}<circle r="42" fill="${color}" stroke="#14303a" stroke-width="4"/><circle r="31" fill="#14303a"/>
  <g transform="scale(${way} 1)"><path class="swirl" d="M0 0C4-14 22-12 25 4M0 0C14 4 12 22-4 25M0 0C-4 14-22 12-25-4M0 0C-14-4-12-22 4-25" fill="none" stroke="${light}" stroke-width="7" stroke-linecap="round"/></g>
  <g class="sparks" fill="${light}" stroke="${color}" stroke-width="3">${SPARKS}</g>`;
ART.O = portal('#f0780f', '#ffc27a', 1);
ART.P = portal('#1f78e0', '#8fd0ff', -1);
// Three arrows per tile, sliding by one arrow and repeating, so they flow from belt to belt without a jump.
const TREAD = [0, 1, 2, 3].map((n) => `M-20 ${-32 + (n * CELL) / 3} 0 ${-50 + (n * CELL) / 3} 20 ${-32 + (n * CELL) / 3}`).join('');
const LAMP = '<circle class="lamp" cx="31" cy="-31" r="9" stroke="#14303a" stroke-width="4"/>';
const belt = (quarter) => `${FLOOR}<g transform="rotate(${quarter * 90})">
  <svg x="-36" y="-50" width="72" height="100" viewBox="-36 -50 72 100"><rect x="-36" y="-50" width="72" height="100" fill="#4d5f68"/>
  <path class="tread" d="${TREAD}" fill="none" stroke="#ffcf4d" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/></svg></g>`;
const laser = (quarter) => `${BLOCK}<g transform="rotate(${quarter * 90})"><rect x="-17" y="-46" width="34" height="58" rx="8" fill="#14303a"/>
  <rect x="-10" y="-47" width="20" height="16" rx="4" fill="#ff5a45"/></g>`;
const checkpoint = (n) => `${FLOOR}<g class="check" data-n="${n}"><circle r="33" fill="#fff" stroke="#14303a" stroke-width="6"/>
  <text y="15" text-anchor="middle" font-size="42" font-weight="700" fill="#14303a">${n}</text></g>`;
// The small arrows show which way a bump on that side turns the mirror.
const nudge = (deg) => `<path transform="rotate(${deg})" d="M-39 13V-8M-46-2l7-9 7 9" fill="none" stroke="#14303a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
const nudgeBack = (deg) => `<path transform="rotate(${deg})" d="M-39-13V8M-46 2l7 9 7-9" fill="none" stroke="#14303a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
const MIRROR = `${FLOOR}${nudge(0)}${nudge(180)}${nudgeBack(90)}${nudgeBack(270)}<circle r="29" fill="#b9d3da"/>
  <g class="bar"><rect x="-31" y="-7" width="62" height="14" rx="7" fill="#fff" stroke="#14303a" stroke-width="5"/></g>`;
const BOX = `<rect x="-35" y="-35" width="70" height="70" rx="7" fill="#b9772b" stroke="#6b4412" stroke-width="6"/>
  <path d="M-32-12H32M-32 12H32" stroke="#6b4412" stroke-width="5"/>`;

export function tileArt(c) {
  if ('^>v<'.includes(c)) return belt('^>v<'.indexOf(c));
  if ('urdl'.includes(c)) return laser('urdl'.indexOf(c));
  if (c >= '1' && c <= '9') return checkpoint(c);
  if ('nesw'.includes(c)) return `<g class="power">${belt('nesw'.indexOf(c))}${LAMP}</g>`;
  return c === 'm' ? '' : ART[c] ?? FLOOR;
}
export const mirrorArt = MIRROR;
export const boxArt = BOX;
const LIDS = '<g class="lids"><circle cx="-13" cy="-15" r="11.5" fill="#1c2430"/><circle cx="13" cy="-15" r="11.5" fill="#1c2430"/><path d="M-21-13q8 7 16 0M5-13q8 7 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>';
export const otherArt = (i) => robotArt(other(i).body, other(i).plate) + LIDS;

/* ---------- the board ---------- */
let origin;                // the state as first drawn
const warping = new Set(); // things now inside a portal
const jumps = new Map();   // how often each thing has been put back, to know when not to slide

export function drawBoard(board, state) {
  origin = state;
  jumps.clear();
  warping.clear();
  const tiles = [...board.tiles].filter(([, c]) => c !== '~');
  const group = (raised) => tiles.filter(([, c]) => 'urdlT#'.includes(c) === raised).map(([k, c]) => {
    const [x, y] = k.split(',').map(Number);
    return at(x, y, tileArt(c), `data-tile="${k}" data-kind="${c}"`);
  }).join('');
  // In a race, colored dots on batteries and checkpoints show who has been there.
  const race = state.mode === 'race';
  const dots = (x, y) => at(x, y, state.players.map((_, i) =>
    `<circle data-who="${i}" cx="${i % 2 ? 36 : -36}" cy="${i > 1 ? 36 : -36}" r="11" fill="${PLAYERS[i].body}" stroke="#14303a" stroke-width="4"/>`).join(''), `class="dots" data-dots="${x},${y}"`);
  const svg = $('board');
  svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${board.w * CELL + PAD * 2} ${board.h * CELL + PAD * 2}`);
  svg.innerHTML = `${group(false)}
    ${board.starts.map((p) => at(p.x, p.y, '<circle r="42" fill="none" stroke="#9fb4b9" stroke-width="5" stroke-dasharray="10 9"/>')).join('')}
    ${race ? tiles.filter(([, c]) => c === 'b' || (c >= '1' && c <= '9')).map(([k]) => dots(...k.split(',').map(Number))).join('') : ''}
    ${state.mirrors.map((m) => at(m.x, m.y, MIRROR, 'class="mirror"')).join('')}
    <path id="glow"/><path id="beam"/>
    ${group(true)}
    ${state.boxes.map((_, i) => `<g class="thing" id="box${i}">${BOX}</g>`).join('')}
    ${state.npcs.map((_, i) => `<g class="thing npc" id="npc${i}" data-npc="${i}">${otherArt(i)}</g>`).join('')}
    ${state.players.map((_, i) => `<g class="thing" id="player${i}"><circle class="halo" r="46"/>${playerArt(i, state.mode !== 'solo')}</g>`).join('')}`;
  show(board, state, true);
}

function place(id, e, fresh) {
  const el = $(id);
  const still = fresh || jumps.get(id) !== e.jumps;
  jumps.set(id, e.jumps);
  const pose = (turn, scale) => {
    el.style.transform = `translate(${mid(e.x)}px, ${mid(e.y)}px) rotate(${(e.angle ?? 0) * 90 + turn}deg) scale(${scale})`;
  };
  el.classList.toggle('still', still);
  el.classList.toggle('under', !!e.sunk);
  el.classList.toggle('warp', !!e.warp || warping.has(id));
  if (still && warping.delete(id)) pose(-360, 0);   // come out of the portal tiny and spinning, then grow
  else if (still) pose(0, e.sunk ? 0.5 : 1);
  if (still) { el.getBoundingClientRect(); el.classList.remove('still'); }
  if (e.warp) {
    warping.add(id);
    pose(360, 0);
  } else pose(0, e.sunk ? 0.5 : 1);
}

// Sparks fly from the portal that was entered, then from the other one.
function sparkle(board, s) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const entered = [...s.players, ...s.npcs, ...s.boxes].filter((e) => e.warp).map((e) => `${e.x},${e.y}`);
  for (const { x, y } of Object.values(board.portals)) {
    const tile = `${x},${y}`;
    $('board').querySelector(`[data-tile="${tile}"] .sparks`).animate(
      [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.9) rotate(90deg)' }],
      { duration: 700, delay: entered.includes(tile) ? 150 : 550, easing: 'ease-out' });
  }
}

export function show(board, s, fresh = false) {
  s.players.forEach((p, i) => {
    place(`player${i}`, p, fresh);
    $(`player${i}`).classList.toggle('zapped', !!s.zapped?.includes(i));
  });
  s.npcs.forEach((r, i) => {
    place(`npc${i}`, r, fresh);
    $(`npc${i}`).classList.toggle('asleep', r.powered && !s.open);
  });
  s.boxes.forEach((b, i) => place(`box${i}`, b, fresh));
  if (warping.size) sparkle(board, s);
  document.querySelectorAll('.mirror .bar').forEach((bar, i) => {
    bar.classList.toggle('still', fresh);
    bar.style.transform = `rotate(${(origin.mirrors[i].turn + (s.mirrors[i].angle ?? 0)) * 45}deg)`;
    if (fresh) { bar.getBoundingClientRect(); bar.classList.remove('still'); }
  });
  const d = s.beams.map((points) => `M${points.map(([x, y]) => `${mid(x)} ${mid(y)}`).join('L')}`).join('');
  $('beam').setAttribute('d', d);
  $('glow').setAttribute('d', d);
  const all = (fn) => s.players.length > 0 && s.players.every(fn);
  const has = (p, tile) => p.got.includes(tile) || Number(board.tiles.get(tile)) < p.next;
  $('board').querySelectorAll('[data-dots]').forEach((el) => {
    [...el.children].forEach((dot, i) => dot.classList.toggle('on', has(s.players[i], el.dataset.dots)));
  });
  $('board').querySelectorAll('[data-tile]').forEach((el) => {
    const [x, y] = el.dataset.tile.split(',').map(Number);
    const { kind } = el.dataset;
    if (kind === 'D') el.classList.toggle('open', doorOpen(s, x, y));
    if (kind === '=') el.classList.toggle('up', s.bridges.some((b) => b.up && b.x === x && b.y === y));
    if ('nesw'.includes(kind)) el.classList.toggle('lit', s.open);
    if (kind === 'T') el.classList.toggle('lit', s.lit.includes(el.dataset.tile));
    if (kind === 'b') el.classList.toggle('got', all((p) => has(p, el.dataset.tile)));
    if (kind >= '1' && kind <= '9') el.classList.toggle('done', all((p) => has(p, el.dataset.tile)));
  });
}
