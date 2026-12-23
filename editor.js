import { CARDS } from './engine.js';
import { load } from './world.js';
import { drawBoard, tileArt, mirrorArt, boxArt, otherArt, other, CELL } from './draw.js';
import { LIMITS, problems, clean, encode } from './level.js';
import { $, store, beep, soundButton, icon, cardClass, robotArt } from './ui.js';

const FACES = 'NESW';
// A tool with turns goes to the next one when the same tile is tapped again.
const TOOLS = [
  { id: 'floor', label: 'Floor', c: '.' },
  { id: 'water', label: 'Water', c: '~' },
  { id: 'wall', label: 'Wall', c: '#' },
  { id: 'trap', label: 'Trap', c: '*' },
  { id: 'start', label: 'Start', c: 'S', only: true, art: () => robotArt() },
  { id: 'flag', label: 'Flag', c: 'G', only: true },
  { id: 'belt', label: 'Belt', turns: '^>v<', turn: 1 },
  { id: 'check', label: 'Checkpoint', c: '1' },
  { id: 'battery', label: 'Battery', c: 'b' },
  { id: 'box', label: 'Box', c: 'B', art: () => boxArt },
  { id: 'spot', label: 'Box place', c: 'x' },
  { id: 'robot', label: 'Robot', art: () => otherArt(0) },
  { id: 'laser', label: 'Laser', turns: 'urdl', turn: 1 },
  { id: 'mirror', label: 'Mirror', turns: '-\\|/', turn: 1, art: () => mirrorArt },
  { id: 'target', label: 'Light target', c: 'T' },
  { id: 'door', label: 'Door', c: 'D' },
  { id: 'bridge', label: 'Bridge', c: '=', art: () => `<g class="up">${tileArt('=')}</g>` },
  { id: 'orange', label: 'Orange portal', c: 'O', only: true },
  { id: 'blue', label: 'Blue portal', c: 'P', only: true },
  { id: 'lamp', label: 'Lamp belt', turns: 'nesw', turn: 1 },
];
const NAMES = { S: 'Start', G: 'Flag' };
for (const t of TOOLS) for (const c of t.turns ?? t.c ?? '') NAMES[c] ??= t.label;

const blank = () => ({
  name: '', tip: '', facing: 'E', round: 5, robots: [], play: 'both',
  map: Array.from({ length: 10 }, (_, y) => (y === 8 ? '.S........' : y === 1 ? '........G.' : '..........')),
});

/* ---------- saved levels ---------- */
let mine = store.get('my-levels', []).flatMap((l) => { try { return [clean(l)]; } catch { return []; } });
if (!mine.length) mine = [blank()];
let current = Math.min(store.get('my-level', 0), mine.length - 1);
let level = mine[current];
let history = [];
let tool = TOOLS[2];
let picked = -1;                      // robot whose cards are being changed
let cursor = { x: 0, y: 0 };          // for painting with the keyboard

function save() {
  mine[current] = level;
  store.set('my-levels', mine);
  store.set('my-level', current);
}
const remember = () => { history.push(structuredClone(level)); history = history.slice(-50); };

/* ---------- painting ---------- */
const at = (x, y) => level.map[y][x];
const set = (x, y, c) => { level.map[y] = level.map[y].slice(0, x) + c + level.map[y].slice(x + 1); };
const robotAt = (x, y) => level.robots.findIndex((r) => r.x === x && r.y === y);

function dropRobot(i) {
  level.robots.splice(i, 1);
  picked = -1;
}

// Keeps checkpoints counting 1, 2, 3 after one is taken away.
function renumber() {
  const spots = level.map.flatMap((row, y) => [...row].flatMap((c, x) => (c >= '1' && c <= '9' ? [{ x, y, c }] : [])));
  spots.sort((a, b) => a.c - b.c).forEach((s, i) => set(s.x, s.y, String(i + 1)));
  return spots.length;
}

// first is true for the tap that starts a stroke: only that one turns or removes what is already there.
function paint(x, y, first) {
  const old = at(x, y);
  const robot = robotAt(x, y);
  if (tool.id === 'robot') {
    if (robot >= 0) {
      if (first && picked === robot) level.robots[robot].facing = FACES[(FACES.indexOf(level.robots[robot].facing) + 1) % 4];
      picked = robot;
    } else if (!first || old === 'S' || old === 'G') {
      return;
    } else if (level.robots.length >= LIMITS.robots) {
      say(`${LIMITS.robots} robots is the most a level can have.`);
      return;
    } else {
      set(x, y, '.');
      level.robots.push({ x, y, facing: 'E', program: ['F1', 'U'], powered: false });
      picked = level.robots.length - 1;
    }
    return;
  }
  if (robot >= 0) dropRobot(robot);
  if (tool.turns) {
    if (first && tool.turns.includes(old)) tool.turn = (tool.turns.indexOf(old) + 1) % 4;
    set(x, y, tool.turns[tool.turn]);
  } else if (tool.id === 'check') {
    if (old >= '1' && old <= '9') { if (first) set(x, y, '.'); }
    else {
      const n = renumber();
      if (n < 9) set(x, y, String(n + 1));
    }
  } else if (tool.only) {
    if (old === tool.c) {
      if (first && tool.id === 'start') level.facing = FACES[(FACES.indexOf(level.facing) + 1) % 4];
    } else {
      level.map = level.map.map((row) => row.replaceAll(tool.c, '.'));
      set(x, y, tool.c);
    }
  } else {
    set(x, y, tool.c);
  }
  renumber();
}

function change(fn) {
  remember();
  $('link-row').hidden = true;
  fn();
  save();
  render();
}

/* ---------- showing ---------- */
const say = (text) => { $('say').textContent = text; };
const isBeaten = () => store.get('beaten', []).includes(encode(level));

function advise() {
  const wrong = problems(level);
  const beaten = !wrong.length && isBeaten();
  $('go').disabled = wrong.length > 0;
  $('share-button').disabled = !beaten;
  say(wrong[0] ?? (beaten ? 'You beat this level, so it is ready to share!'
    : 'Paint by tapping or dragging. Tap a belt, laser, mirror or robot again to turn it. Test and beat your level to share it.'));
}

function drawLevel() {
  const { board, state } = load(level);
  drawBoard(board, state);
  const cells = level.map.flatMap((row, y) => [...row].map((_, x) =>
    `<rect x="${x * CELL}" y="${y * CELL}" width="${CELL}" height="${CELL}"/>`)).join('');
  $('board').insertAdjacentHTML('beforeend', `<g class="cells">${cells}</g><rect id="cursor" width="${CELL}" height="${CELL}" rx="10"/>`);
  if (picked >= 0) $(`npc${picked}`).classList.add('picked');
  moveCursor();
}

function moveCursor() {
  $('cursor').setAttribute('x', cursor.x * CELL);
  $('cursor').setAttribute('y', cursor.y * CELL);
}

function drawPalette() {
  $('palette').innerHTML = TOOLS.map((t) => `<button type="button" data-tool="${t.id}" aria-pressed="${t === tool}">
    <svg viewBox="-52 -52 104 112" aria-hidden="true">${t.art ? t.art() : t.c === '~' ? '<rect x="-47" y="-47" width="94" height="94" rx="10" fill="#0d6a80"/>' : tileArt(t.turns ? t.turns[t.turn] : t.c)}</svg>${t.label}</button>`).join('');
}

function drawRobots() {
  $('robots').innerHTML = level.robots.map((r, i) => {
    const { name, body } = other(i);
    const cards = r.program.map((id, n) => `<li><button type="button" class="${cardClass(id)}" data-drop="${n}" data-i="${i}"
      aria-label="${name}, card ${n + 1}, ${CARDS[id].label}. Take out">${icon(id)}</button></li>`).join('');
    const add = Object.keys(CARDS).filter((id) => id !== 'X').map((id) => `<button type="button" class="${cardClass(id)}" data-add="${id}" data-i="${i}"
      aria-label="Add ${CARDS[id].label} to ${name}" ${r.program.length >= LIMITS.program ? 'disabled' : ''}>${icon(id)}</button>`).join('');
    return `<div class="robot">
      <button type="button" class="big" data-pick="${i}" aria-expanded="${i === picked}"><b style="background:${body}"></b>${name}</button>
      <ol>${cards}</ol>
      ${i === picked ? `<p>Tap to add cards. The robot repeats them forever.</p><div class="add">${add}</div>
        <label><input type="checkbox" data-sleep="${i}" ${r.powered ? 'checked' : ''}> Sleeps until the light is on</label>
        <button type="button" class="big" data-remove="${i}">Remove robot</button>` : ''}</div>`;
  }).join('');
}

function fillSettings() {
  $('f-name').value = level.name;
  $('f-tip').value = level.tip;
  $('f-w').value = level.map[0].length;
  $('f-h').value = level.map.length;
  $('f-round').value = level.round;
  $('f-play').value = level.play;
}

function listMine() {
  $('mine').replaceChildren(...mine.map((l, i) => new Option(l.name || `Level ${i + 1}`, i, false, i === current)));
  $('name').textContent = level.name || `Level ${current + 1}`;
}

function render() {
  drawLevel();
  drawPalette();
  drawRobots();
  listMine();
  advise();
  $('undo').disabled = !history.length;
  $('board').setAttribute('aria-label',
    `Board, ${level.map[0].length} columns by ${level.map.length} rows. Move with the arrow keys and press Space to paint.`);
}

function openLevel(i) {
  current = i;
  level = mine[i];
  history = [];
  picked = -1;
  cursor = { x: 0, y: 0 };
  $('link-row').hidden = true;
  save();
  fillSettings();
  render();
}

/* ---------- events ---------- */
let stroke = null;   // the last tile painted while dragging

function tileUnder(e) {
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('board').getScreenCTM().inverse());
  const x = Math.floor(p.x / CELL);
  const y = Math.floor(p.y / CELL);
  return level.map[y]?.[x] ? { x, y } : null;
}

$('board').addEventListener('pointerdown', (e) => {
  const t = tileUnder(e);
  if (!t || e.button) return;
  $('board').setPointerCapture(e.pointerId);
  stroke = t;
  cursor = t;
  change(() => paint(t.x, t.y, true));
  beep(480);
});
$('board').addEventListener('pointermove', (e) => {
  if (!stroke) return;
  const t = tileUnder(e);
  if (!t || (t.x === stroke.x && t.y === stroke.y)) return;
  // A fast drag skips tiles, so paint the whole line from the last one.
  const n = Math.max(Math.abs(t.x - stroke.x), Math.abs(t.y - stroke.y));
  for (let i = 1; i <= n; i++) {
    paint(Math.round(stroke.x + ((t.x - stroke.x) * i) / n), Math.round(stroke.y + ((t.y - stroke.y) * i) / n), false);
  }
  stroke = t;
  cursor = t;
  drawLevel();
});
for (const type of ['pointerup', 'pointercancel']) {
  $('board').addEventListener(type, () => {
    if (!stroke) return;
    stroke = null;
    save();
    render();
  });
}
$('board').addEventListener('keydown', (e) => {
  const d = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[e.key];
  if (!d && e.key !== ' ' && e.key !== 'Enter') return;
  e.preventDefault();
  if (d) {
    cursor = {
      x: Math.min(Math.max(cursor.x + d[0], 0), level.map[0].length - 1),
      y: Math.min(Math.max(cursor.y + d[1], 0), level.map.length - 1),
    };
    moveCursor();
  } else {
    change(() => paint(cursor.x, cursor.y, true));
  }
  const c = at(cursor.x, cursor.y);
  const robot = robotAt(cursor.x, cursor.y);
  $('where').textContent = `Column ${cursor.x + 1}, row ${cursor.y + 1}: ${robot >= 0 ? other(robot).name : c >= '1' && c <= '9' ? `Checkpoint ${c}` : NAMES[c]}`;
});

$('palette').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tool]');
  if (!b) return;
  tool = TOOLS.find((t) => t.id === b.dataset.tool);
  drawPalette();
  $('palette').querySelector(`[data-tool="${tool.id}"]`).focus();
});

$('robots').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { pick, i, drop, add, remove } = b.dataset;
  if (pick !== undefined) { picked = picked === Number(pick) ? -1 : Number(pick); render(); }
  if (drop !== undefined) change(() => { level.robots[i].program.splice(Number(drop), 1); picked = Number(i); });
  if (add !== undefined) change(() => level.robots[i].program.push(add));
  if (remove !== undefined) change(() => dropRobot(Number(remove)));
  const again = pick !== undefined ? `[data-pick="${pick}"]` : add !== undefined ? `[data-add="${add}"]` : i !== undefined ? `[data-pick="${i}"]` : null;
  if (again) $('robots').querySelector(again)?.focus();
});
$('robots').addEventListener('change', (e) => {
  const i = e.target.dataset.sleep;
  if (i === undefined) return;
  change(() => { level.robots[i].powered = e.target.checked; });
  $('robots').querySelector(`[data-sleep="${i}"]`).focus();
});

function resize(w, h) {
  level.map = Array.from({ length: h }, (_, y) => (level.map[y] ?? '').slice(0, w).padEnd(w, '.'));
  level.robots = level.robots.filter((r) => r.x < w && r.y < h);
  picked = -1;
  cursor = { x: 0, y: 0 };
  renumber();
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => new Option(a + i));
$('f-w').append(...range(LIMITS.min, LIMITS.max));
$('f-h').append(...range(LIMITS.min, LIMITS.max));
$('f-round').append(...range(1, LIMITS.round));
for (const id of ['f-w', 'f-h']) $(id).addEventListener('change', () => change(() => resize(Number($('f-w').value), Number($('f-h').value))));
$('f-round').addEventListener('change', () => change(() => { level.round = Number($('f-round').value); }));
$('f-play').addEventListener('change', () => change(() => { level.play = $('f-play').value; }));
$('f-name').addEventListener('change', () => change(() => { level.name = $('f-name').value.trim(); }));
$('f-tip').addEventListener('change', () => change(() => { level.tip = $('f-tip').value.trim(); }));

$('undo').addEventListener('click', () => {
  level = history.pop();
  picked = -1;
  cursor = { x: 0, y: 0 };
  $('link-row').hidden = true;
  save();
  fillSettings();
  render();
});
$('go').addEventListener('click', () => { save(); location.href = `factory.html#test=${encode(level)}`; });
$('share-button').addEventListener('click', async () => {
  $('link').value = new URL(`factory.html#level=${encode(level)}`, location.href).href;
  $('link-row').hidden = false;
  $('link').select();
  try {
    await navigator.clipboard.writeText($('link').value);
    say('The link is copied. Paste it in a message to a friend!');
  } catch {
    say('Copy the link below and send it to a friend.');
  }
});

$('mine').addEventListener('change', () => openLevel(Number($('mine').value)));
$('new').addEventListener('click', () => { mine.push(blank()); openLevel(mine.length - 1); });
let sure = false;
$('delete').addEventListener('click', () => {
  if (!sure) {
    sure = true;
    $('delete').textContent = 'Tap again to delete it';
    return;
  }
  notSure();
  mine.splice(current, 1);
  if (!mine.length) mine.push(blank());
  openLevel(Math.min(current, mine.length - 1));
});
function notSure() { sure = false; $('delete').textContent = 'Delete this level'; }
$('delete').addEventListener('blur', notSure);

soundButton($('sound'));
openLevel(current);
