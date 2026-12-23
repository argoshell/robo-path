// Runs factory.html (the tutorials), missions.html and arena.html (for several players).
import { FACTORY } from './factory-levels.js';
import { CARDS } from './engine.js';
import { load, beat, newRound, todo, onFlag, HEARTS } from './world.js';
import { drawBoard, show as showBoardState, other, playerArt, PLAYERS } from './draw.js';
import { deal, ALWAYS } from './deck.js';
import { decode } from './level.js';
import {
  $, wait, store, beep, whoosh, soundButton, icon, cardClass, programHtml, cardButtons, levelButtons, showBoard, KEYS,
} from './ui.js';

const many = () => state.players.length > 1;
const order = () => state.players.map((_, n) => (first + n) % state.players.length);
const TIMES = { portal: 500, fall: 850, return: 400, zap: 650 };   // the rest take STEP_MS
const STEP_MS = 400;
const NOTES = {
  moved: [520], turn: [420], wait: [380], bump: [620, 700], blocked: [200], pickup: [660, 880],
  other: [340], belt: [260], fall: [300, 220, 150], return: [440], zap: [900, 180], bounce: [240],
};
// Finished levels are kept by name. The first versions kept numbers, for the first 12 levels.
const finished = new Set(store.get('factory-solved', []).map((n) => (typeof n === 'number' ? FACTORY[n]?.name : n)));
const MISSIONS = document.body.dataset.levels === 'missions';
const ARENA = document.body.dataset.levels === 'arena';
const kindOf = (l) => ({ Mission: 'missions', Arena: 'arena' }[l.part]);
const LEVELS = FACTORY.filter((l) => kindOf(l) === document.body.dataset.levels);
const PLACE = MISSIONS ? 'mission-level' : ARENA ? 'arena-level' : 'factory-level';   // where the last level played is kept
const solvedNumbers = () => new Set(LEVELS.flatMap((l, i) => (finished.has(l.name) ? [i] : [])));
// The tutorials are listed in parts, so that each fits across a phone. These start parts 2 and 3.
const PART_STARTS = MISSIONS || ARENA ? [] : ['Robots', 'Portals'].map((name) => LEVELS.findIndex((l) => l.part === name));
const partOf = (i) => PART_STARTS.filter((start) => i >= start).length;
let part = 0;              // the part being listed
let index = 0;             // place in LEVELS, or -1 for a level from a link or from the editor
let custom = null;         // { kind: 'shared' | 'test', code }
let level, board, state;
let count = Math.min(4, Math.max(ARENA ? 2 : 1, Number(store.get('players', 1)) || 1));   // players wanted
let mode = store.get('mode', 'race') === 'team' ? 'team' : 'race';            // the way they like to play together
let dealt = store.get('dealt', true) !== false;   // random cards each round, or any cards you like
let hands = [];            // the cards dealt to each player this round
let programs = [[]];       // one list of cards per player
let who = 0;               // the player choosing cards now
let first = 0;             // who goes first this round
let ready = new Set();     // players who have chosen their cards
let notes = [];            // what each robot says when its player's turn to choose comes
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
  if (many()) showChips(s);
  const p = s.players[0];
  const left = todo(board, s, p);
  const hearts = Math.max(0, p.hearts);
  const jobs = [
    ['Batteries', board.batteries, left.batteries],
    ['Boxes', board.spots.length, left.boxes],
    ['Checkpoints', board.checkpoints, left.checkpoints],
  ].filter(([, all]) => all).map(([name, all, l]) => `<span>${name} ${all - l}/${all}</span>`);
  if (many()) {
    $('status').innerHTML = state.mode === 'team' ? jobs.join('') || '<span>Reach the flag together!</span>' : '<span>Race to the flag!</span>';
    return;
  }
  $('status').innerHTML = `<span class="hearts" role="img" aria-label="${hearts} of ${HEARTS} hearts">${'♥'.repeat(hearts)}<i>${'♥'.repeat(HEARTS - hearts)}</i></span>${jobs.join('')}`;
}

const badge = (i) => `<b style="background:${PLAYERS[i].body};color:${PLAYERS[i].ink}">${i + 1}</b>`;

// One small panel per player, in the order they move this round.
function showChips(s = state) {
  const total = board.batteries + board.spots.length + board.checkpoints;
  $('chips').innerHTML = order().map((i) => {
    const p = s.players[i];
    const left = Object.values(todo(board, s, p)).reduce((a, b) => a + b, 0);
    const jobs = state.mode === 'race' && total ? `${total - left}/${total} jobs` : '';
    const picking = phase === 'edit' && i === who;
    const note = picking ? ', choosing cards' : phase === 'edit' && ready.has(i) ? ', ready' : '';
    return `<li><button type="button" data-player="${i}" class="${picking ? 'on' : ''}" ${phase === 'edit' && state.mode === 'team' && ready.has(i) ? '' : 'disabled'}
      aria-label="${PLAYERS[i].name}, ${p.hearts} of ${HEARTS} hearts${jobs ? `, ${jobs}` : ''}${note}">
      ${badge(i)}<span class="hearts">${'♥'.repeat(Math.max(0, p.hearts))}<i>${'♥'.repeat(HEARTS - Math.max(0, p.hearts))}</i></span>
      <span>${phase === 'edit' && ready.has(i) ? 'Ready ✓' : jobs || PLAYERS[i].name}</span></button></li>`;
  }).join('');
}

// While the robots play: the card each player is on.
const nowPlaying = () => order().map((i) => {
  const id = programs[i][mark];
  const name = PLAYERS[i].name;
  return `<li class="turn">${badge(i)}${id ? `<span class="${cardClass(id)}" role="img" aria-label="${name}: ${CARDS[id].label}">${icon(id)}</span>`
    : `<span class="card none" role="img" aria-label="${name}: no card"></span>`}</li>`;
}).join('');

function showOthers() {
  $('others').hidden = !state.npcs.length;
  $('others').innerHTML = state.npcs.map((r, i) => {
    const { name, body } = other(i);
    const open = shown.has(i);
    const cards = r.program.map((id, n) => `<li class="${cardClass(id)} ${n === r.pc ? 'next' : ''}" role="img"
      aria-label="${CARDS[id].label}${n === r.pc ? ', next' : ''}">${icon(id)}</li>`).join('');
    return `<div class="other"><button type="button" data-npc="${i}" aria-expanded="${open}"><b style="background:${body}"></b>${name.replace(' robot', '')}: ${open ? 'hide' : 'see'} cards</button>
      ${open ? `<ol>${cards}</ol>` : ''}</div>`;
  }).join('');
}

function describe() {
  const names = {
    '#': 'Wall', '*': 'Trap', '~': 'Water', '^': 'Belt going up', '>': 'Belt going right', v: 'Belt going down', '<': 'Belt going left',
    u: 'Laser firing up', r: 'Laser firing right', d: 'Laser firing down', l: 'Laser firing left',
    n: 'Power belt going up', e: 'Power belt going right', s: 'Power belt going down', w: 'Power belt going left',
    '=': state.open ? 'Bridge' : 'Bridge, not there now', T: 'Laser target', D: 'Door', G: 'Flag', O: 'Orange portal', P: 'Blue portal', b: 'Battery', x: 'Place for a box',
  };
  const place = (x, y) => `column ${x + 1}, row ${y + 1}`;
  const face = (e) => ['up', 'right', 'down', 'left'][((e.angle % 4) + 4) % 4];
  const found = new Map();
  for (const [k, c] of board.tiles) {
    const name = names[c] ?? (c >= '1' && c <= '9' ? `Checkpoint ${c}` : null);
    if (name) found.set(name, [...(found.get(name) ?? []), place(...k.split(',').map(Number))]);
  }
  $('board').setAttribute('aria-label', [
    `Factory floor, ${board.w} columns by ${board.h} rows.`,
    ...state.players.map((p, i) => `${many() ? `${PLAYERS[i].name} robot` : 'Your robot'} is at ${place(p.x, p.y)}, facing ${face(p)}.`),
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
  const program = programs[who];
  const full = program.length >= level.round;
  const busy = phase === 'running';
  const next = order().find((i) => i !== who && !ready.has(i));
  $('program').innerHTML = many() && mark >= 0 ? nowPlaying() : programHtml({ cards: program, cursor, slots: level.round, busy, mark, markClass: 'now' });
  showCards(phase !== 'edit' || full);
  $('clear').disabled = phase !== 'edit' || !program.length;
  $('go').textContent = {
    edit: many() && next !== undefined ? `Next: ${PLAYERS[next].name}` : 'Go!', running: 'Playing...', lost: 'Try again', won: ARENA ? 'Play again' : custom ? { shared: 'Play again', test: 'Back to the editor' }[custom.kind]
      : index < LEVELS.length - 1 ? (MISSIONS ? 'Next mission' : 'Next level') : MISSIONS ? 'Back to the first mission' : 'Go to the missions',
  }[phase];
  $('go').disabled = busy || (phase === 'edit' && !program.length);
  listLevels();
  showOthers();
  showTogether();
  $('chips').hidden = !many();
  if (many()) showChips();
  const picking = many() && phase === 'edit';
  $('say').style.borderColor = picking ? PLAYERS[who].body : '';
  state.players.forEach((_, i) => $(`player${i}`).classList.toggle('turn', picking && i === who));
}

/* ---------- several players on this device ---------- */
// The arena and shared levels are for several players. Tutorials, missions, and levels being tested by their maker, are for one.
const canShare = () => (custom ? custom.kind === 'shared' : ARENA);
const modeHere = () => (['race', 'team'].includes(level.play) ? level.play : mode);

function showTogether() {
  $('players').hidden = !canShare();
  if (!canShare()) $('together').hidden = true;
  $('players').textContent = many() ? `${state.players.length} players` : '1 player';
  $('players').setAttribute('aria-expanded', !$('together').hidden);
  $('count').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.count) === state.players.length));
  $('count').firstElementChild.hidden = ARENA;
  $('deal').hidden = !many();
  $('deal').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.deal === 'yes') === dealt));
  $('mode').hidden = !many();
  $('mode').querySelectorAll('button').forEach((b) => {
    b.setAttribute('aria-pressed', b.dataset.mode === state.mode);
    b.disabled = ['race', 'team'].includes(level.play) && b.dataset.mode !== level.play;
  });
  $('rules').textContent = {
    solo: 'Play alone, or pick how many of you are sharing this screen.',
    race: 'Everyone does every job. The first to stop on the flag wins!',
    team: 'Share the jobs. When they are all done, any robot can stop on the flag.',
  }[state.mode] + (isDealt() ? ' Each round you get 8 new cards. Wait and Stop are always there too.' : '') + (canShare() && state.players.length < count ? ' There is no room for more robots here.' : '');
}

// The next player takes over the cards.
function choose(i) {
  who = i;
  ready.delete(i);
  cursor = programs[i].length;
  say(notes[i]);
  render();
}

function done() {
  ready.add(who);
  const next = order().find((i) => !ready.has(i));
  if (next === undefined) play();
  else choose(next);
}

const isDealt = () => many() && dealt;
const spare = (id) => ALWAYS.includes(id) || hands[who].filter((c) => c === id).length > programs[who].filter((c) => c === id).length;

// Every kind of card, or the player's own hand with the ones already played grayed out.
function showCards(off) {
  const ids = isDealt() ? [...hands[who], ...ALWAYS] : level.cards ?? Object.keys(CARDS);
  $('cards').classList.toggle('hand', isDealt());
  $('cards').innerHTML = cardButtons(ids);
  const used = [...programs[who]];
  [...$('cards').children].forEach((b, i) => {
    const at = isDealt() && !ALWAYS.includes(ids[i]) ? used.indexOf(ids[i]) : -1;
    if (at >= 0) used.splice(at, 1);
    b.classList.toggle('used', at >= 0);
    b.disabled = off || at >= 0;
  });
}
const newHands = () => { hands = isDealt() ? deal(state.players.length) : []; };

function listLevels() {
  $('levels').innerHTML = levelButtons(LEVELS, index, solvedNumbers());
  [...$('levels').children].forEach((li, i) => { li.hidden = partOf(i) !== part; });
  document.querySelectorAll('[data-part]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.part) === part));
}

function restart() {
  runId++;
  ({ board, state } = load(level, canShare() ? count : 1, modeHere()));
  programs = state.players.map(() => []);
  newHands();
  first = 0;
  ready = new Set();
  mark = -1;
  phase = 'edit';
  drawBoard(board, state);
  showStatus(state);
  describe();
  const tip = level.tip || 'Can you get me to the flag?';
  notes = state.players.map((_, i) => (many() ? `${PLAYERS[i].name}, pick your cards!${i ? '' : ` ${tip}`}` : tip));
  choose(first);
}

function loadLevel(i) {
  index = i;
  part = partOf(i);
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
  restart();
}

async function play() {
  const me = ++runId;
  phase = 'running';
  say(many() ? 'Here we go!' : 'Here I go!');
  showBoard();
  const zapped = new Set();
  const step = many() ? 330 : STEP_MS;
  for (let i = 0; programs.some((cards, n) => i < cards.length && !state.players[n].out); i++) {
    mark = i;
    render();
    const result = beat(board, state, programs.map((cards) => cards[i]), { first });
    for (const { kind, state: s } of result.frames) {
      show(s);
      if (kind === 'portal') whoosh();
      else beep(...NOTES[kind]);
      s.zapped?.forEach((n) => zapped.add(n));
      await wait(TIMES[kind] ?? step);
      if (me !== runId) return;
    }
    state = result.state;
    show(state);
    if (state.end) break;
  }
  finishRound(zapped);
}

function finishRound(zapped) {
  mark = -1;
  if (state.end === 'won') {
    phase = 'won';
    if (custom?.kind === 'test') store.set('beaten', [...store.get('beaten', []), custom.code].slice(-50));
    if (!custom && !ARENA) {
      finished.add(level.name);
      store.set('factory-solved', [...finished]);
    }
    $('flag').classList.add('won');
    beep(523, 659, 784, 1047);
    say(many() ? (state.mode === 'race' ? `${PLAYERS[state.winner].name} wins the race!` : 'You did it together!')
      : custom?.kind === 'test' ? 'You beat your own level! Now you can share it from the editor.'
      : !custom && solvedNumbers().size === LEVELS.length ? `Hooray! You finished every ${MISSIONS ? 'mission' : 'level in the factory'}!`
        : `${MISSIONS ? 'Mission complete' : 'Well done'}! I stopped right on the flag.`);
  } else if (state.end === 'lost') {
    phase = 'lost';
    const spent = state.players.findIndex((p) => p.hearts <= 0);
    say(many() ? `Oh no, ${PLAYERS[spent].name} has no hearts left. Shall we all try again from the start?`
      : 'Oh no, I have no hearts left. Shall we try this level again from the start?');
  } else {
    phase = 'edit';
    notes = state.players.map((p, i) => (many() ? `${PLAYERS[i].name}: ` : '') + roundMessage(p, zapped.has(i)));
    programs = programs.map(() => []);
    newHands();
    ready = new Set();
    state = newRound(state);
    first = (first + 1) % state.players.length;   // the first player changes every round
    choose(first);
  }
  describe();
  render();
}

function roundMessage(p, zapped) {
  if (p.spent) return 'I ran out of hearts, so I start again from the beginning with 3 new ones. Pick cards for me!';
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
  const program = programs[who];
  if (phase !== 'edit' || program.length >= level.round || (isDealt() && !spare(id))) return;
  program.splice(cursor, 0, id);
  cursor++;
  beep(CARDS[id].move ? 520 : 420);
  render();
}

function removeCard(i) {
  const program = programs[who];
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
  if (phase === 'edit') done();
  else if (phase === 'won' && custom?.kind === 'test') location.href = 'editor.html';
  else if (phase === 'won' && (custom || ARENA)) restart();
  else if (phase === 'won' && !MISSIONS && index === LEVELS.length - 1) location.href = 'missions.html';
  else if (phase === 'won') loadLevel((index + 1) % LEVELS.length);
  else if (phase === 'lost') restart();
});
$('restart').addEventListener('click', restart);
$('clear').addEventListener('click', () => {
  programs[who] = [];
  cursor = 0;
  render();
  $('cards').querySelector('button').focus();
});
$('cards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-card]');
  if (!b) return;
  const place = [...$('cards').children].indexOf(b);
  addCard(b.dataset.card);
  // The cards were redrawn: stay on this one, or go to the next that can be used.
  const now = [...$('cards').children];
  (now.slice(place).find((c) => !c.disabled) ?? now.find((c) => !c.disabled) ?? $('go')).focus({ preventScroll: true });
});
$('program').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || phase !== 'edit') return;
  const slot = [...$('program').children].indexOf(b.parentElement);
  if ('i' in b.dataset) removeCard(Number(b.dataset.i));
  else { cursor = programs[who].length; render(); }
  $('program').children[slot].firstElementChild.focus();   // the list was redrawn
});
$('levels').addEventListener('click', (e) => {
  const b = e.target.closest('[data-level]');
  if (!b) return;
  loadLevel(Number(b.dataset.level));
  $('levels').children[index].firstElementChild.focus();
});
$('players').addEventListener('click', () => {
  $('together').hidden = !$('together').hidden;
  showTogether();
});
$('together').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.count) { count = Number(b.dataset.count); store.set('players', count); }
  if (b.dataset.deal) { dealt = b.dataset.deal === 'yes'; store.set('dealt', dealt); }
  if (b.dataset.mode) { mode = b.dataset.mode; store.set('mode', mode); }
  restart();
});
$('chips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-player]');
  if (b) choose(Number(b.dataset.player));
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

if (ARENA && !store.get('arena-level', null)) $('together').hidden = false;   // show newcomers the choices
const saved = store.get(PLACE, 0);
if (!loadLink()) loadLevel(LEVELS[saved] ? saved : 0);
