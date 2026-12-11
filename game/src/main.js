// main.js — boot and keyboard. Arrows/WASD/vi move (bump = strike),
// B brace, T throw stone, H tonic, . wait, R new seed, Enter replay.
import { createGame, act } from './engine.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const els = { map: document.getElementById('map'), panel: document.getElementById('panel'), log: document.getElementById('log'), end: document.getElementById('end') };
const q = new URLSearchParams(location.search);
let seed = q.get('seed') || 'MOUNTAIN-1';
let g = createGame(seed);
if (q.get('shot')) applyShot(g, q.get('shot'));
render(g, els);

const KEYS = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e', w: 'n', s: 's', a: 'w', d: 'e',
  k: 'n', j: 's', h: 'w', l: 'e', y: 'nw', u: 'ne', b: 'brace', t: 'throw', '.': 'wait', ' ': 'wait' };
document.addEventListener('keydown', (ev) => {
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (k === 'r' && (g.phase === 'won' || g.phase === 'dead')) { seed = 'MOUNTAIN-' + Math.floor(Math.random() * 90000 + 10000); g = createGame(seed); render(g, els); return; }
  if (k === 'Enter' && (g.phase === 'won' || g.phase === 'dead')) { g = createGame(seed); render(g, els); return; }
  if (k === 'h' && ev.shiftKey === false && g.player.tonics > 0 && g.player.hp < g.player.maxHp && !KEYS[k]) return;
  // H drinks a tonic; plain h is vi-left, so tonic is capital H / Shift+H
  if (ev.key === 'H') { act(g, 'tonic'); render(g, els); return; }
  const a = KEYS[k] || KEYS[ev.key];
  if (a) { ev.preventDefault(); act(g, a); render(g, els); }
});
document.getElementById('newseed').addEventListener('click', () => {
  const v = document.getElementById('seedin').value.trim();
  seed = v || 'MOUNTAIN-' + Math.floor(Math.random() * 90000 + 10000);
  g = createGame(seed); render(g, els);
});
