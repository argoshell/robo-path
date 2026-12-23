import { LEVELS } from './levels.js';
import { CARDS, parse, run, atGoal } from './engine.js';
import {
  $, wait, store, beep, soundButton, robotArt, programHtml, cardButtons, levelButtons, centerLevel, showBoard, KEYS,
} from './ui.js';

const CELL = 100;
const STEP_MS = 460;
const mid = (n) => n * CELL + CELL / 2;
const spot = (k) => k.split(',').map(Number);

const solved = new Set(store.get('solved', []));
let index = 0;
let level, board;
let program = [];
let cursor = 0;        // where the next card goes
let phase = 'edit';    // edit | running | failed | won
let mark = -1;         // card being played, or the card that went wrong
let angle = 0;
let runId = 0;         // changes whenever a run must stop

/* ---------- drawing ---------- */
const tileRects = (tiles, drop, fill) => tiles.map(({ x, y }) =>
  `<rect x="${x * CELL + 3}" y="${y * CELL + drop}" width="94" height="94" rx="14" fill="${fill}"/>`).join('');

const batteryArt = (k) => {
  const [x, y] = spot(k);
  return `<g transform="translate(${mid(x)} ${mid(y)})"><g class="battery" data-k="${k}">
    <rect x="-8" y="-34" width="16" height="10" rx="3" fill="#14303a"/>
    <rect x="-19" y="-27" width="38" height="58" rx="8" fill="#1d5fa8" stroke="#14303a" stroke-width="5"/>
    <path d="M4-17-9 5H0L-4 21 10-2H1Z" fill="#fff"/></g></g>`;
};

function drawBoard() {
  const { w, h, tiles, batteries, goal, start } = board;
  const pad = 62;
  const svg = $('board');
  svg.setAttribute('viewBox', `${-pad} ${-pad} ${w * CELL + pad * 2} ${h * CELL + pad * 2}`);
  svg.innerHTML = `
    ${tileRects(tiles, 12, '#c98a1b')}
    ${tileRects(tiles, 3, '#ffcf4d')}
    <circle cx="${mid(start.x)}" cy="${mid(start.y)}" r="42" fill="none" stroke="#c98a1b" stroke-width="5" stroke-dasharray="10 9"/>
    <g transform="translate(${mid(goal.x)} ${mid(goal.y)})"><g id="flag">
      <ellipse cx="-14" cy="34" rx="17" ry="6" fill="#c98a1b"/>
      <path d="M-14 33V-37" stroke="#14303a" stroke-width="7" stroke-linecap="round"/>
      <path d="M-11-36H34L22-19 34-2H-11Z" fill="#1f7440"/>
    </g></g>
    ${batteries.map(batteryArt).join('')}
    <g id="splash"><circle class="ring" r="8"/><circle class="ring" r="8"/></g>
    <g id="robot">${robotArt()}</g>`;

  const facing = { N: 'up', E: 'right', S: 'down', W: 'left' }[level.facing];
  const at = ({ x, y }) => `column ${x + 1}, row ${y + 1}`;
  svg.setAttribute('aria-label', [
    `Path of ${tiles.length} tiles on a ${w} by ${h} grid.`,
    `Robot at ${at(start)}, facing ${facing}. Flag at ${at(goal)}.`,
    ...batteries.map((k) => { const [x, y] = spot(k); return `Battery at ${at({ x, y })}.`; }),
    `Tiles: ${tiles.map(at).join('; ')}.`,
  ].join(' '));
}

function placeRobot(x, y, scale = 1) {
  $('robot').style.transform = `translate(${mid(x)}px, ${mid(y)}px) rotate(${angle}deg) scale(${scale})`;
}

function resetRobot() {
  runId++;
  mark = -1;
  angle = board.dir * 90;
  const robot = $('robot');
  robot.setAttribute('class', 'still');
  placeRobot(board.start.x, board.start.y);
  robot.getBoundingClientRect();      // apply the jump before motion is switched back on
  robot.setAttribute('class', '');
  $('splash').setAttribute('class', '');
  $('flag').setAttribute('class', '');
  document.querySelectorAll('.battery').forEach((b) => b.classList.remove('got'));
}

const say = (text) => { $('say').textContent = text; };

/* ---------- controls ---------- */
function render() {
  const full = program.length >= level.slots;
  const busy = phase === 'running';
  $('program').innerHTML = programHtml({
    cards: program, cursor, slots: level.slots, busy, mark, markClass: phase === 'failed' ? 'bad' : 'now',
  });
  $('cards').querySelectorAll('button').forEach((b) => { b.disabled = busy || full || phase === 'won'; });
  $('clear').disabled = busy || !program.length;

  const last = index === LEVELS.length - 1;
  $('go').textContent = {
    edit: 'Go!', running: 'Back to start', failed: 'Try again', won: last ? 'Play from the start' : 'Next path',
  }[phase];
  $('go').disabled = phase === 'edit' && !program.length;

  $('levels').innerHTML = levelButtons(LEVELS, index, solved);
}

function loadLevel(i) {
  index = i;
  level = LEVELS[i];
  board = parse(level);
  program = [];
  cursor = 0;
  phase = 'edit';
  store.set('level', i);
  $('name').textContent = `Path ${i + 1}: ${level.name}`;
  $('cards').innerHTML = cardButtons(level.cards);
  drawBoard();
  resetRobot();
  say(level.tip);
  render();
  centerLevel($('levels'), i);
}

// Any change to the program after a run puts the robot back at the start.
function backToEdit() {
  if (phase === 'edit') return;
  phase = 'edit';
  resetRobot();
  say('I am back at the start. Change my cards, then press Go.');
}

function addCard(id) {
  if (phase === 'running' || phase === 'won' || program.length >= level.slots) return;
  backToEdit();
  program.splice(cursor, 0, id);
  cursor++;
  beep(CARDS[id].move ? 520 : 420);
  if (program.length === level.slots) say('My program is full. Press Go, or tap a card to take it out.');
  render();
}

function removeCard(i) {
  if (phase === 'running' || i < 0 || i >= program.length) return;
  backToEdit();
  program.splice(i, 1);
  cursor = i;
  beep(300);
  render();
}

async function play() {
  const result = run(board, program);
  resetRobot();
  phase = 'running';
  showBoard();
  const me = runId;
  say('Here I go!');
  render();
  let at = board.start;
  await wait(250);
  for (const step of result.steps) {
    if (me !== runId) return;
    if (mark !== step.card) { mark = step.card; render(); }
    if (step.type === 'turn') {
      angle += step.turn * 90;
      placeRobot(at.x, at.y);
      beep(420);
    } else if (step.type === 'move') {
      at = step;
      placeRobot(at.x, at.y);
      beep(step.battery ? 780 : 520);
      if (step.battery) document.querySelector(`[data-k="${step.battery}"]`).classList.add('got');
    } else if (step.type === 'stop') {
      beep(380);
    } else {
      const x = at.x + step.dx * 0.76;
      const y = at.y + step.dy * 0.76;
      $('splash').setAttribute('transform', `translate(${mid(x)} ${mid(y)})`);
      $('splash').setAttribute('class', 'splash');
      $('robot').setAttribute('class', 'sunk');
      angle += 50;
      placeRobot(x, y, 0.65);   // left bobbing, to show where it fell in
      beep(300, 220, 150);
    }
    await wait(step.type === 'splash' ? 900 : STEP_MS);
  }
  if (me === runId) finish(result);
}

function finish({ end, card, state }) {
  mark = -1;
  if (end === 'goal') {
    phase = 'won';
    solved.add(index);
    store.set('solved', [...solved]);
    $('flag').setAttribute('class', 'won');
    beep(523, 659, 784, 1047);
    say(solved.size === LEVELS.length ? 'Hooray! You finished every path. You are a real robot programmer!'
      : 'Hooray, I stopped right on the flag!');
  } else if (end === 'splash') {
    phase = 'failed';
    mark = card;
    say(`Splash! Card ${card + 1} took me off the path. Tap it to take it out, or change a card before it.`);
  } else {
    phase = 'failed';
    if (end === 'stopped') mark = card;
    const left = board.batteries.length - state.got.length;
    const flag = atGoal(board, state);
    if (flag && left) {
      say(`I am at the flag, but I still need ${left === 1 ? 'a battery' : `${left} batteries`}. Can you change my cards?`);
    } else if (flag) {
      say('I am on the flag, but nobody told me to stop! Can you put a Stop card at the end?');
    } else if (end === 'stopped') {
      say(`Card ${card + 1} told me to stop, but I am not on the flag. Can you change my cards?`);
    } else if (program.length < level.slots) {
      say('I ran out of cards before I got to the flag. Can you add some more?');
    } else {
      say('I ran out of cards before I got to the flag. Can you find a shorter way?');
    }
    beep(330, 262);
  }
  render();
}

/* ---------- events ---------- */
$('go').addEventListener('click', () => {
  if (phase === 'edit') play();
  else if (phase === 'won') loadLevel((index + 1) % LEVELS.length);
  else { backToEdit(); render(); }
});
$('clear').addEventListener('click', () => {
  backToEdit();
  program = [];
  cursor = 0;
  say(level.tip);
  render();
  $('cards').querySelector('button').focus();
});
$('cards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-card]');
  if (b) addCard(b.dataset.card);
});
$('program').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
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
soundButton($('sound'));
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const card = KEYS[e.key];
  if (card && level.cards.includes(card)) { e.preventDefault(); addCard(card); }
  else if (e.key === 'Backspace') { e.preventDefault(); removeCard(cursor - 1); }
});

const saved = store.get('level', 0);
loadLevel(LEVELS[saved] ? saved : 0);
