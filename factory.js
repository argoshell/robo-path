// Runs both factory.html (the tutorials) and missions.html.
import { FACTORY } from './factory-levels.js';
import { CARDS } from './engine.js';
import { load, beat, newRound, todo, onFlag, HEARTS } from './world.js';
import { drawBoard, show as showBoardState, other } from './draw.js';
import { decode } from './level.js';
import {
  $, wait, store, beep, soundButton, icon, cardClass, programHtml, cardButtons, levelButtons, showBoard, KEYS,
} from './ui.js';

const TIMES = { fall: 850, return: 400, zap: 650 };   // the rest take STEP_MS
const STEP_MS = 400;
const NOTES = {
  moved: [520], turn: [420], wait: [380], bump: [620, 700], blocked: [200], pickup: [660, 880],
  other: [340], belt: [260], fall: [300, 220, 150], return: [440], zap: [900, 180], bounce: [240],
};
// Finished levels are kept by name. The first versions kept numbers, for the first 12 levels.
const finished = new Set(store.get('factory-solved', []).map((n) => (typeof n === 'number' ? FACTORY[n]?.name : n)));
const MISSIONS = document.body.dataset.levels === 'missions';
const LEVELS = FACTORY.filter((l) => (l.part === 'Mission') === MISSIONS);
const PLACE = MISSIONS ? 'mission-level' : 'factory-level';   // where the last level played is kept
const solvedNumbers = () => new Set(LEVELS.flatMap((l, i) => (finished.has(l.name) ? [i] : [])));
// The tutorials are listed in two parts, so that each fits across a phone. Part 2 starts with the robots.
const PART_2 = MISSIONS ? LEVELS.length : LEVELS.findIndex((l) => l.part === 'Robots');
let part = 0;              // the part being listed
let index = 0;             // place in LEVELS, or -1 for a level from a link or from the editor
let custom = null;         // { kind: 'shared' | 'test', code }
let level, board, state;
let program = [];
let cursor = 0;
let phase = 'edit';        // edit | running | lost | won
let mark = -1;             // card being played
let shown = new Set();     // other robots whose cards are on show
let runId = 0;             // changes whenever a run must stop

function show(s) {
  showBoardState(board, s);
  showStatus(s);
}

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
    const { name, body } = other(i);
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
    n: 'Power belt going up', e: 'Power belt going right', s: 'Power belt going down', w: 'Power belt going left',
    '=': state.open ? 'Bridge' : 'Bridge, not there now', T: 'Laser target', D: 'Door', G: 'Flag', b: 'Battery', x: 'Place for a box',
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
    ...state.npcs.map((r, i) => `${other(i).name} at ${place(r.x, r.y)}, facing ${face(r)}${r.powered && !state.open ? ', asleep' : ''}.`),
    ...state.boxes.map((b) => `Box at ${place(b.x, b.y)}.`),
    ...state.mirrors.map((m) => `Mirror at ${place(m.x, m.y)}, ${['flat', 'slanting down to the right', 'upright', 'slanting up to the right'][m.turn]}.`),
    ...[...found].map(([name, list]) => `${name}: ${list.join('; ')}.`),
    board.sensors.length ? `The power is ${state.open ? 'on' : 'off'}.` : '',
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
    edit: 'Go!', running: 'Playing...', lost: 'Try again', won: custom ? { shared: 'Play again', test: 'Back to the editor' }[custom.kind]
      : index < LEVELS.length - 1 ? (MISSIONS ? 'Next mission' : 'Next level') : MISSIONS ? 'Back to the first mission' : 'Go to the missions',
  }[phase];
  $('go').disabled = busy || (phase === 'edit' && !program.length);
  listLevels();
  showOthers();
}

function listLevels() {
  $('levels').innerHTML = levelButtons(LEVELS, index, solvedNumbers());
  [...$('levels').children].forEach((li, i) => { li.hidden = (i >= PART_2) !== (part === 1); });
  document.querySelectorAll('[data-part]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.part) === part));
}

function restart() {
  runId++;
  ({ board, state } = load(level));
  program = [];
  cursor = 0;
  mark = -1;
  phase = 'edit';
  drawBoard(board, state);
  showStatus(state);
  describe();
  say(level.tip || 'Can you get me to the flag?');
  render();
}

function loadLevel(i) {
  index = i;
  part = i >= PART_2 ? 1 : 0;
  custom = null;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  store.set(PLACE, i);
  open(LEVELS[i], `${LEVELS[i].part}: ${LEVELS[i].name}`);
}

// Links look like #level=... for a shared level and #test=... for one being tried from the editor.
function loadLink() {
  const [, kind, code] = location.hash.match(/^#(level|test)=(.+)$/) ?? [];
  if (!kind) return false;
  index = -1;
  try {
    const shared = decode(code);
    custom = { kind: kind === 'test' ? 'test' : 'shared', code };
    open(shared, `${kind === 'test' ? 'Testing' : 'Shared level'}: ${shared.name || 'No name'}`);
  } catch (e) {
    loadLevel(0);
    say(`${e.message} Ask for the link again, or play one of these levels.`);
  }
  return true;
}

function open(next, title) {
  level = next;
  shown = new Set();
  $('name').textContent = title;
  $('cards').innerHTML = cardButtons(level.cards ?? Object.keys(CARDS));
  restart();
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
    if (custom?.kind === 'test') store.set('beaten', [...store.get('beaten', []), custom.code].slice(-50));
    if (!custom) {
      finished.add(level.name);
      store.set('factory-solved', [...finished]);
    }
    $('flag').classList.add('won');
    beep(523, 659, 784, 1047);
    say(custom?.kind === 'test' ? 'You beat your own level! Now you can share it from the editor.'
      : !custom && solvedNumbers().size === LEVELS.length ? `Hooray! You finished every ${MISSIONS ? 'mission' : 'level in the factory'}!`
        : `${MISSIONS ? 'Mission complete' : 'Well done'}! I stopped right on the flag.`);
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
  else if (phase === 'won' && custom?.kind === 'test') location.href = 'editor.html';
  else if (phase === 'won' && custom) restart();
  else if (phase === 'won' && !MISSIONS && index === LEVELS.length - 1) location.href = 'missions.html';
  else if (phase === 'won') loadLevel((index + 1) % LEVELS.length);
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
$('parts')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-part]');
  if (!b) return;
  part = Number(b.dataset.part);
  listLevels();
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

window.addEventListener('hashchange', loadLink);

const saved = store.get(PLACE, 0);
if (!loadLink()) loadLevel(LEVELS[saved] ? saved : 0);
