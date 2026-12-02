// Sunpatch Garden — bootstrap: build the state, wire input, run the loop.
// With ?shot=<name> in the address the game stages a screenshot scene instead
// of starting a fresh garden (see shots.js); &seed=<n> picks the random seed.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { newGame } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { makeSound } from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot');

const state = newGame(seed);
if (shot) stageShot(shot, state);

const sound = makeSound();
attachInput(state, canvas, sound);

// The canvas keeps its 1280x800 playfield and scales to fit the window.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// For play-testing and screenshots from the outside.
window.__game = state;

const startedAt = performance.now();
let lastMessage = state.message;
function frame(now) {
  const t = now - startedAt;
  // droplets fall and fade
  for (const d of state.droplets) {
    d.y += d.vy;
    d.life -= 0.03;
  }
  state.droplets = state.droplets.filter((d) => d.life > 0 && d.y < 760);
  // floating "+N" labels rise and fade
  for (const f of state.floats) {
    f.y -= 0.6;
    f.life -= 0.02;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  state.messageAge += 1;
  render(state, ctx, t);
  if (state.message !== lastMessage) {
    lastMessage = state.message;
    if (statusEl) statusEl.textContent = state.message;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
