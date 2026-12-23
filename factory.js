import { FACTORY } from './factory-levels.js';
import { CARDS } from './engine.js';
import { load, beat, newRound, todo, onFlag, doorOpen, HEARTS } from './world.js';
import {
  $, wait, store, beep, soundButton, icon, cardClass, robotArt, programHtml, cardButtons, levelButtons, centerLevel, showBoard, KEYS,
} from './ui.js';

const CELL = 100;
const mid = (n) => n * CELL + CELL / 2;
const TIMES = { fall: 850, return: 400, zap: 650 };   // the rest take STEP_MS
const STEP_MS = 400;
const NOTES = {
  moved: [520], turn: [420], wait: [380], bump: [620, 700], blocked: [200], pickup: [660, 880],
  other: [340], belt: [260], fall: [300, 220, 150], return: [440], zap: [900, 180], bounce: [240],
};
const OTHERS = [
  { name: 'Purple robot', body: '#6a55d9', plate: '#46369c' },
  { name: 'Teal robot', body: '#128a8a', plate: '#0b5e5e' },
  { name: 'Brown robot', body: '#9a6420', plate: '#6b4412' },
];

const solved = new Set(store.get('factory-solved', []));
let index = 0;
let level, board, state;
let program = [];
let cursor = 0;
let phase = 'edit';        // edit | running | lost | won
let mark = -1;             // card being played
let shown = new Set();     // other robots whose cards are on show
let runId = 0;             // changes whenever a run must stop

/* ---------- drawing the parts that never move ---------- */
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
  D: `${FLOOR}<path d="M-47-30V30M47-30V30" stroke="#14303a" stroke-width="10" stroke-linecap="round"/>
    <g class="shut"><rect x="-44" y="-22" width="88" height="44" rx="6" fill="#ffcf4d" stroke="#14303a" stroke-width="6"/>
    <path d="M-26 19-8-19M-2 19 16-19M22 19 36-10" stroke="#14303a" stroke-width="9"/></g>`,
};
// Three arrows per tile, sliding by one arrow and repeating, so they flow from belt to belt without a jump.
const TREAD = [0, 1, 2, 3].map((n) => `M-20 ${-32 + (n * CELL) / 3} 0 ${-50 + (n * CELL) / 3} 20 ${-32 + (n * CELL) / 3}`).join('');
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

function tileArt(c) {
  if ('^>v<'.includes(c)) return belt('^>v<'.indexOf(c));
  if ('urdl'.includes(c)) return laser('urdl'.indexOf(c));
  if (c >= '1' && c <= '9') return checkpoint(c);
  return c === 'm' ? '' : ART[c] ?? FLOOR;
}

function drawBoard() {
  const pad = 40;
  const tiles = [...board.tiles].filter(([, c]) => c !== '~');
  const group = (raised) => tiles.filter(([, c]) => 'urdlT#'.includes(c) === raised).map(([k, c]) => {
    const [x, y] = k.split(',').map(Number);
    return at(x, y, tileArt(c), `data-tile="${k}" data-kind="${c}"`);
  }).join('');
  const svg = $('board');
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${board.w * CELL + pad * 2} ${board.h * CELL + pad * 2}`);
  svg.innerHTML = `${group(false)}
    ${at(board.start.x, board.start.y, '<circle r="42" fill="none" stroke="#9fb4b9" stroke-width="5" stroke-dasharray="10 9"/>')}
    ${state.mirrors.map((m) => at(m.x, m.y, MIRROR, 'class="mirror"')).join('')}
    <path id="glow"/><path id="beam"/>
    ${group(true)}
    ${state.boxes.map((_, i) => `<g class="thing" id="box${i}">${BOX}</g>`).join('')}
    ${state.npcs.map((_, i) => `<g class="thing npc" id="npc${i}" data-npc="${i}">${robotArt(OTHERS[i % OTHERS.length].body, OTHERS[i % OTHERS.length].plate)}</g>`).join('')}
    <g class="thing" id="player0">${robotArt()}</g>`;
}

/* ---------- drawing the parts that change ---------- */
const jumps = new Map();   // how often each thing has been put back, to know when not to slide

function place(id, e, fresh) {
  const el = $(id);
  const still = fresh || jumps.get(id) !== e.jumps;
  jumps.set(id, e.jumps);
  el.classList.toggle('still', still);
  el.classList.toggle('under', !!e.sunk);
  el.style.transform = `translate(${mid(e.x)}px, ${mid(e.y)}px) rotate(${(e.angle ?? 0) * 90}deg) scale(${e.sunk ? 0.5 : 1})`;
  if (still) { el.getBoundingClientRect(); el.classList.remove('still'); }
}

function show(s, fresh = false) {
  s.players.forEach((p, i) => {
    place(`player${i}`, p, fresh);
    $(`player${i}`).classList.toggle('zapped', !!s.zapped?.includes(i));
  });
  s.npcs.forEach((r, i) => place(`npc${i}`, r, fresh));
  s.boxes.forEach((b, i) => place(`box${i}`, b, fresh));
  document.querySelectorAll('.mirror .bar').forEach((bar, i) => {
    const m = s.mirrors[i];
    bar.classList.toggle('still', fresh);
    bar.style.transform = `rotate(${(state0.mirrors[i].turn + (m.angle ?? 0)) * 45}deg)`;
    if (fresh) { bar.getBoundingClientRect(); bar.classList.remove('still'); }
  });
  const d = s.beams.map((points) => `M${points.map(([x, y]) => `${mid(x)} ${mid(y)}`).join('L')}`).join('');
  $('beam').setAttribute('d', d);
  $('glow').setAttribute('d', d);
  document.querySelectorAll('[data-tile]').forEach((el) => {
    const [x, y] = el.dataset.tile.split(',').map(Number);
    const { kind } = el.dataset;
    if (kind === 'D') el.classList.toggle('open', doorOpen(s, x, y));
    if (kind === 'T') el.classList.toggle('lit', s.lit.includes(el.dataset.tile));
    if (kind === 'b') el.classList.toggle('got', s.players[0].got.includes(el.dataset.tile));
    if (kind >= '1' && kind <= '9') el.classList.toggle('done', Number(kind) < s.players[0].next);
  });
  showStatus(s);
}

let state0;   // the level as it began

function showStatus(s) {
  const p = s.players[0];
  const left = todo(board, s, p);
  const hearts = Math.max(0, p.hearts);
  const jobs = [
    ['Batteries', board.batteries, left.batteries],
    ['Boxes', board.spots.length, left.boxes],
    ['Checkpoints', board.checkpoints, left.checkpoints],
  ].filter(([, all]) => all).map(([name, all, l]) => `<span>${name} ${all - l}/${all}</span>`);
  $('status').innerHTML = `<span class="hearts" role="img" aria-label="${hearts} of ${HEARTS} hearts">${'♥'.repeat(hearts)}<i>${'♥'.repeat(HEARTS - hearts)}</i></span>${jobs.join('')}`;
}

function showOthers() {
  $('others').hidden = !state.npcs.length;
  $('others').innerHTML = state.npcs.map((r, i) => {
    const { name, body } = OTHERS[i % OTHERS.length];
    const open = shown.has(i);
    const cards = r.program.map((id, n) => `<li class="${cardClass(id)} ${n === r.pc ? 'next' : ''}" role="img"
      aria-label="${CARDS[id].label}${n === r.pc ? ', next' : ''}">${icon(id)}</li>`).join('');
    return `<div class="other"><button type="button" data-npc="${i}" aria-expanded="${open}"><b style="background:${body}"></b>${name}: ${open ? 'hide' : 'see'} cards</button>
      ${open ? `<ol>${cards}</ol>` : ''}</div>`;
  }).join('');
}

function describe() {
  const names = {
    '#': 'Wall', '*': 'Trap', '~': 'Water', '^': 'Belt going up', '>': 'Belt going right', v: 'Belt going down', '<': 'Belt going left',
    u: 'Laser firing up', r: 'Laser firing right', d: 'Laser firing down', l: 'Laser firing left',
    T: 'Laser target', D: 'Door', G: 'Flag', b: 'Battery', x: 'Place for a box',
  };
  const place = (x, y) => `column ${x + 1}, row ${y + 1}`;
  const face = (e) => ['up', 'right', 'down', 'left'][((e.angle % 4) + 4) % 4];
  const found = new Map();
  for (const [k, c] of board.tiles) {
    const name = names[c] ?? (c >= '1' && c <= '9' ? `Checkpoint ${c}` : null);
    if (name) found.set(name, [...(found.get(name) ?? []), place(...k.split(',').map(Number))]);
  }
  const p = state.players[0];
  $('board').setAttribute('aria-label', [
    `Factory floor, ${board.w} columns by ${board.h} rows. Your robot is at ${place(p.x, p.y)}, facing ${face(p)}.`,
    ...state.npcs.map((r, i) => `${OTHERS[i % OTHERS.length].name} at ${place(r.x, r.y)}, facing ${face(r)}.`),
    ...state.boxes.map((b) => `Box at ${place(b.x, b.y)}.`),
    ...state.mirrors.map((m) => `Mirror at ${place(m.x, m.y)}, ${['flat', 'slanting down to the right', 'upright', 'slanting up to the right'][m.turn]}.`),
    ...[...found].map(([name, list]) => `${name}: ${list.join('; ')}.`),
    board.sensors.length ? `The door is ${state.open ? 'open' : 'shut'}.` : '',
  ].join(' '));
}

const say = (text) => { $('say').textContent = text; };

/* ---------- controls ---------- */
function render() {
  const full = program.length >= level.round;
  const busy = phase === 'running';
  $('program').innerHTML = programHtml({ cards: program, cursor, slots: level.round, busy, mark, markClass: 'now' });
  $('cards').querySelectorAll('button').forEach((b) => { b.disabled = phase !== 'edit' || full; });
  $('clear').disabled = phase !== 'edit' || !program.length;
  $('go').textContent = {
    edit: 'Go!', running: 'Playing...', lost: 'Try again', won: index === FACTORY.length - 1 ? 'Back to the first level' : 'Next level',
  }[phase];
  $('go').disabled = busy || (phase === 'edit' && !program.length);
  $('levels').innerHTML = levelButtons(FACTORY, index, solved);
  showOthers();
}

function restart() {
  runId++;
  ({ board, state } = load(level));
  state0 = state;
  program = [];
  cursor = 0;
  mark = -1;
  phase = 'edit';
  jumps.clear();
  drawBoard();
  show(state, true);
  describe();
  say(level.tip);
  render();
}

function loadLevel(i) {
  index = i;
  level = FACTORY[i];
  shown = new Set();
  store.set('factory-level', i);
  $('name').textContent = `${level.part}: ${level.name}`;
  $('cards').innerHTML = cardButtons(level.cards ?? Object.keys(CARDS));
  restart();
  centerLevel($('levels'), i);
}

async function play() {
  const me = ++runId;
  phase = 'running';
  say('Here I go!');
  showBoard();
  let zapped = false;
  for (let i = 0; i < program.length; i++) {
    mark = i;
    render();
    const result = beat(board, state, [program[i]]);
    for (const { kind, state: s } of result.frames) {
      show(s);
      beep(...NOTES[kind]);
      zapped ||= kind === 'zap';
      await wait(TIMES[kind] ?? STEP_MS);
      if (me !== runId) return;
    }
    state = result.state;
    show(state);
    if (state.end || state.players[0].out) break;
  }
  finishRound(zapped);
}

function finishRound(zapped) {
  const p = state.players[0];
  mark = -1;
  if (state.end === 'won') {
    phase = 'won';
    solved.add(index);
    store.set('factory-solved', [...solved]);
    $('flag').classList.add('won');
    beep(523, 659, 784, 1047);
    say(solved.size === FACTORY.length ? 'Hooray! You know every machine in the factory!' : 'Mission complete! I stopped right on the flag.');
  } else if (state.end === 'lost') {
    phase = 'lost';
    say('Oh no, I have no hearts left. Shall we try this level again from the start?');
  } else {
    phase = 'edit';
    program = [];
    cursor = 0;
    say(roundMessage(p, zapped));
    state = newRound(state);
  }
  describe();
  render();
}

function roundMessage(p, zapped) {
  if (p.out === 'fell') return `I fell in and lost a heart! I am back at ${p.next > 1 ? `checkpoint ${p.next - 1}` : 'the start'}. Pick new cards for me.`;
  const left = todo(board, state, p);
  const jobs = [
    left.batteries && (left.batteries === 1 ? 'a battery' : `${left.batteries} batteries`),
    left.boxes && (left.boxes === 1 ? 'a box put in place' : `${left.boxes} boxes put in place`),
    left.checkpoints && `checkpoint ${p.next}`,
  ].filter(Boolean);
  const ouch = zapped ? 'Ouch, a laser got me and I lost a heart! ' : '';
  if (onFlag(board, p)) {
    return ouch + (jobs.length ? `I am on the flag, but I still need ${jobs.join(' and ')}.` : 'I am on the flag! Play a Stop card to finish.');
  }
  if (p.out === 'stopped') return `${ouch}I stopped, but I am not on the flag yet. If you want me to stand still for a moment, use a Wait card.`;
  return `${ouch}I am ready for more cards. Where to next?`;
}

function addCard(id) {
  if (phase !== 'edit' || program.length >= level.round) return;
  program.splice(cursor, 0, id);
  cursor++;
  beep(CARDS[id].move ? 520 : 420);
  render();
}

function removeCard(i) {
  if (phase !== 'edit' || i < 0 || i >= program.length) return;
  program.splice(i, 1);
  cursor = i;
  beep(300);
  render();
}

function toggleOther(i) {
  if (!shown.delete(i)) shown.add(i);
  showOthers();
}

/* ---------- events ---------- */
$('go').addEventListener('click', () => {
  if (phase === 'edit') play();
  else if (phase === 'won') loadLevel((index + 1) % FACTORY.length);
  else if (phase === 'lost') restart();
});
$('restart').addEventListener('click', restart);
$('clear').addEventListener('click', () => {
  program = [];
  cursor = 0;
  render();
  $('cards').querySelector('button').focus();
});
$('cards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-card]');
  if (b) addCard(b.dataset.card);
});
$('program').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || phase !== 'edit') return;
  const slot = [...$('program').children].indexOf(b.parentElement);
  if ('i' in b.dataset) removeCard(Number(b.dataset.i));
  else { cursor = program.length; render(); }
  $('program').children[slot].firstElementChild.focus();   // the list was redrawn
});
$('levels').addEventListener('click', (e) => {
  const b = e.target.closest('[data-level]');
  if (!b) return;
  loadLevel(Number(b.dataset.level));
  $('levels').children[index].firstElementChild.focus();
});
$('board').addEventListener('click', (e) => {
  const r = e.target.closest('[data-npc]');
  if (r) toggleOther(Number(r.dataset.npc));
});
$('others').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  toggleOther(Number(b.dataset.npc));
  $('others').querySelector(`[data-npc="${b.dataset.npc}"]`).focus();
});
soundButton($('sound'));
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const card = KEYS[e.key];
  if (card && (level.cards ?? [card]).includes(card)) { e.preventDefault(); addCard(card); }
  else if (e.key === 'Backspace') { e.preventDefault(); removeCard(cursor - 1); }
});

const saved = store.get('factory-level', 0);
loadLevel(FACTORY[saved] ? saved : 0);
