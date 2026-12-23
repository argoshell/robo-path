// Parts of the page that both modes share.
import { CARDS } from './engine.js';

export const $ = (id) => document.getElementById(id);
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Progress stays in this browser only. Storage can be blocked, so never rely on it.
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(`robo-path:${k}`)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`robo-path:${k}`, JSON.stringify(v)); } catch { /* play on */ } },
};

/* ---------- sound ---------- */
export const sound = { on: store.get('sound', true) };
let audio;
export function beep(...notes) {
  if (!sound.on) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    notes.forEach((freq, i) => {
      const t = audio.currentTime + i * 0.11;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  } catch { /* no sound available */ }
}

// A whoosh down into a portal, then up out of the other one.
export function whoosh() {
  if (!sound.on) return;
  try {
    audio ??= new AudioContext();
    audio.resume();
    for (const [start, from, to] of [[0, 1100, 140], [0.5, 180, 1500]]) {
      const t = audio.currentTime + start;
      const osc = audio.createOscillator();
      const wobble = audio.createOscillator();
      const depth = audio.createGain();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + 0.4);
      wobble.frequency.value = 22;
      depth.gain.value = 60;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
      wobble.connect(depth).connect(osc.frequency);
      osc.connect(gain).connect(audio.destination);
      for (const o of [osc, wobble]) { o.start(t); o.stop(t + 0.46); }
    }
  } catch { /* no sound available */ }
}

// Wires up the sound button.
export function soundButton(button) {
  const show = () => {
    button.setAttribute('aria-label', sound.on ? 'Sound on' : 'Sound off');
    button.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><path fill="currentColor" d="M4 13h6l9-8v26l-9-8H4z"/><path ${line} d="${sound.on ? 'M24 13q4 5 0 10M29 8q8 10 0 20' : 'M24 14l8 8M32 14l-8 8'}"/></svg>`;
  };
  button.addEventListener('click', () => {
    sound.on = !sound.on;
    store.set('sound', sound.on);
    show();
    beep(520);
  });
  show();
}

/* ---------- drawing ---------- */
const line = 'fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  L: `<path ${line} d="M26 30V17a5 5 0 0 0-5-5H7M13 5l-7 7 7 7"/>`,
  R: `<path ${line} d="M10 30V17a5 5 0 0 1 5-5h14M23 5l7 7-7 7"/>`,
  W: `<path ${line} d="M8 4h20M8 32h20M11 4v5l7 9 7-9V4M11 32v-5l7-9 7 9v5"/>`,
  X: `<path ${line} d="M12 4h12l8 8v12l-8 8H12l-8-8V12z"/><rect x="12.5" y="12.5" width="11" height="11" rx="2" fill="currentColor"/>`,
  U: `<path ${line} d="M27 30V15a8 8 0 0 0-16 0v13M4 22l7 7 7-7"/>`,
};
export function icon(id) {
  const art = ICONS[id]
    ?? `<path ${line} d="M12 30V7M5 14l7-7 7 7"/><text x="28" y="27" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor">${CARDS[id].move}</text>`;
  return `<svg viewBox="0 0 36 36" aria-hidden="true">${art}</svg>`;
}
export const cardClass = (id) => `card ${CARDS[id].move ? 'move' : id}`;

export const robotArt = (body = '#e5432d', plate = '#a82a18') => `
  <rect x="-36" y="-26" width="14" height="56" rx="6" fill="#2b2f3a"/>
  <rect x="22" y="-26" width="14" height="56" rx="6" fill="#2b2f3a"/>
  <rect x="-28" y="-34" width="56" height="66" rx="15" fill="${body}"/>
  <rect x="-16" y="6" width="32" height="17" rx="6" fill="${plate}"/>
  <circle cx="-8" cy="14.5" r="3.5" fill="#ffcf4d"/><circle cx="8" cy="14.5" r="3.5" fill="#fff"/>
  <circle cx="-13" cy="-15" r="11" fill="#fff"/><circle cx="13" cy="-15" r="11" fill="#fff"/>
  <circle cx="-13" cy="-20" r="5.5" fill="#1c2430"/><circle cx="13" cy="-20" r="5.5" fill="#1c2430"/>`;

/* ---------- the row of card spaces ---------- */
// cursor is where the next card goes. mark is a card to outline, in the style markClass.
export function programHtml({ cards, cursor, slots, busy, mark = -1, markClass = '' }) {
  const full = cards.length >= slots;
  const off = busy ? 'disabled' : '';
  return Array.from({ length: slots }, (_, slot) => {
    // The open space sits at the cursor, so cards after it show one place later.
    const open = !full && slot === cursor;
    const i = full || slot < cursor ? slot : slot - 1;
    const id = open ? undefined : cards[i];
    if (!id) {
      const label = open ? `Space ${slot + 1}, next card goes here` : `Empty space ${slot + 1}`;
      return `<li><button type="button" class="empty ${open ? 'next' : ''}" aria-label="${label}" ${off}>${slot + 1}</button></li>`;
    }
    const state = i === mark ? markClass : '';
    const note = state === 'bad' ? ', this card went wrong' : '';
    return `<li><button type="button" class="${cardClass(id)} ${state}" data-i="${i}" aria-label="Card ${i + 1}, ${CARDS[id].label}${note}. Take out" ${off}>${icon(id)}</button></li>`;
  }).join('');
}

export const cardButtons = (ids) => ids.map((id) =>
  `<button type="button" class="${cardClass(id)}" data-card="${id}">${icon(id)}${CARDS[id].label}</button>`).join('');

export const levelButtons = (levels, index, solved) => levels.map((l, i) =>
  `<li><button type="button" data-level="${i}" class="${solved.has(i) ? 'done' : ''}" ${i === index ? 'aria-current="true"' : ''}
    aria-label="${i + 1}, ${l.name}${solved.has(i) ? ', finished' : ''}">${i + 1}</button></li>`).join('');

// The level numbers are one sideways-scrolling row on phones: bring the current one into view.
export function centerLevel(row, i) {
  const here = row.children[i];
  row.scrollLeft = here.offsetLeft - (row.clientWidth - here.offsetWidth) / 2;
}

// On small screens the board can be scrolled away when Go is pressed.
export function showBoard() {
  if ($('board').getBoundingClientRect().top >= 0) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('name').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
}

export const KEYS = { ArrowUp: 'F1', ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'U', w: 'W', W: 'W', s: 'X', S: 'X' };
