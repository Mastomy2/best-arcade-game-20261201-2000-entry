// Starlight Salvage — entry point. Wires input, audio, world and render
// into a requestAnimationFrame loop, fits the 1280×800 canvas to the window,
// and stages deterministic ?shot= scenes for screenshots.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, updateWorld, PHASES } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261201);
const rng = makeRng(seed);
const world = createWorld(seed);
world.best = Number(window.localStorage.getItem('starlight-salvage-best') || 0);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
  canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// Screenshot scenes: ?shot=cover|play|title|gameover stages a fixed state,
// then the shooter waits for window.__shotReady before capturing.
const shotName = params.get('shot');
if (shotName) {
  applyShot(world, rng, shotName);
  window.__shotReady = true;
} else {
  window.__shotReady = true;
}

let last = performance.now();
let bestSaved = world.best;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  // Global keys, handled once per frame.
  if (input.keys.has('enter')) {
    if (world.phase === PHASES.TITLE) { audio.unlock(); startGame(world, rng, audio); }
    input.keys.delete('enter');
  }
  if (input.keys.has('r')) {
    if (world.phase === PHASES.OVER || world.phase === PHASES.PAUSED) { audio.unlock(); startGame(world, rng, audio); }
    input.keys.delete('r');
  }
  if (input.keys.has('p')) {
    if (world.phase === PHASES.PLAY) world.phase = PHASES.PAUSED;
    else if (world.phase === PHASES.PAUSED) world.phase = PHASES.PLAY;
    input.keys.delete('p');
  }
  if (input.keys.has('m')) {
    audio.toggleMute();
    input.keys.delete('m');
  }
  // Click starts from the title or restarts after game over.
  if (input.mouse.clicked) {
    if (world.phase === PHASES.TITLE) { audio.unlock(); startGame(world, rng, audio); }
    else if (world.phase === PHASES.OVER) { audio.unlock(); startGame(world, rng, audio); }
  }
  if (input.mouse.down) audio.unlock();

  if (world.phase !== PHASES.PAUSED) updateWorld(world, input, rng, audio, dt);
  // Best score persists across runs in this browser.
  if (world.score > bestSaved) {
    bestSaved = world.score;
    world.best = bestSaved;
    try { window.localStorage.setItem('starlight-salvage-best', String(bestSaved)); } catch { /* private mode */ }
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
