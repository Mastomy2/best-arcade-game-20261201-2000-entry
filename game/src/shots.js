// Screenshot scenes: deterministic states the headless shooter loads with
// ?shot=<name>&seed=<n>. Each stages the game so one screenshot proves a
// different part of the arcade loop — no hand-posing in an editor.
import { CONFIG } from './config.js';
import { PHASES, startWave } from './world.js';

function stagePlay(world, rng, opts) {
  world.phase = PHASES.PLAY;
  world.score = opts.score || 0;
  world.wave = opts.wave || 1;
  world.lives = opts.lives ?? CONFIG.startLives;
  world.combo = opts.combo || 0;
  world.comboTimer = opts.combo ? CONFIG.comboWindow : 0;
  world.pulseCharges = opts.pulse ?? CONFIG.pulseChargesMax;
  world.shardsCollected = opts.collected || 0;
  world.best = opts.best || 0;
  startWave(world, rng);
  world.bannerT = 0;
}

export const SHOTS = {
  // Cover: wave 5 mid-action — combo maxed, supernova shard in view, a
  // DOUBLE ×2 power-up and an active SHIELD, a wraith closing in, mines
  // scattered, HUD full.
  cover: (world, rng) => {
    stagePlay(world, rng, { score: 42650, wave: 5, lives: 3, combo: 8, pulse: 2, collected: 87, best: 42650 });
    world.waveCollected = 12;
    world.player.x = 640; world.player.y = 430;
    world.player.angle = -0.5;
    world.player.thrust = 1;
    world.doubleT = 6.2;
    world.shield = true;
    world.shards.push({ x: 820, y: 330, r: 20, supernova: true, color: '#ffd94d', phase: 1.2, spin: 1.2 });
    world.shards.push({ x: 480, y: 300, r: 14, supernova: false, color: '#ff5fd0', phase: 0.4, spin: 1.0 });
    world.shards.push({ x: 950, y: 560, r: 14, supernova: false, color: '#7df9ff', phase: 2.1, spin: 1.4 });
    world.powerups.push({ x: 950, y: 300, r: 18, type: 'double', phase: 0.7, color: '#ffd94d' });
    world.powerups.push({ x: 420, y: 620, r: 18, type: 'magnet', phase: 1.9, color: '#ff5f5f' });
    world.wraiths.push({ x: 430, y: 520, r: 20, speed: 120, color: '#a06bff', phase: 1.0, wobble: 1.0 });
    world.mines.push({ x: 760, y: 610, r: 18, phase: 0.8, vx: 10, vy: -8 });
    world.mines.push({ x: 1010, y: 380, r: 18, phase: 2.4, vx: -12, vy: 6 });
    // Boss (auto-spawned by startWave for wave 5): show it already cracked
    // once, so the HP bar reads 2/3, placed lower-right clear of the
    // +5000 float and the DOUBLE ring.
    if (world.boss) { world.boss.hp = 2; world.boss.x = 900; world.boss.y = 480; }
    world.banner = 'WAVE 5';
    world.bannerSub = `${world.shards.length} shards · ${world.mines.length} mines · ${world.wraiths.length} wraiths`;
    world.bannerT = 5;
    world.floats.push({ x: 820, y: 300, text: '+5000 ×8', color: '#ffd94d', life: 1.1, max: 1.1, big: true });
  },
  // Early play: wave 2, clean and readable — shards ahead, a MAGNET
  // power-up in view, one mine, the loop visible in the HUD.
  play: (world, rng) => {
    stagePlay(world, rng, { score: 1250, wave: 2, lives: 3, combo: 4, pulse: 3, collected: 9, best: 1250 });
    world.waveCollected = 3;
    world.player.x = 420; world.player.y = 520;
    world.player.angle = -0.9;
    world.player.thrust = 1;
    world.magnetT = 5.0;
    world.shards.push({ x: 640, y: 380, r: 14, supernova: false, color: '#ffb347', phase: 0.6, spin: 1.1 });
    world.shards.push({ x: 900, y: 300, r: 14, supernova: false, color: '#7df9ff', phase: 1.9, spin: 0.9 });
    world.powerups.push({ x: 760, y: 420, r: 18, type: 'magnet', phase: 0.3, color: '#ff5f5f' });
    world.mines.push({ x: 980, y: 600, r: 18, phase: 1.5, vx: 8, vy: 10 });
    world.floats.push({ x: 640, y: 350, text: '+400 ×4', color: '#ffb347', life: 1.1, max: 1.1, big: false });
  },
  // Title screen: the full game name, controls and promise in one frame.
  title: (world, rng) => {
    world.phase = PHASES.TITLE;
    world.score = 0;
    world.wave = 1;
    world.lives = CONFIG.startLives;
    world.pulseCharges = CONFIG.pulseChargesMax;
    startWave(world, rng);
    world.bannerT = 0;
    world.shards = world.shards.slice(0, 5);
  },
  // Game over: final score, wave reached and best, with the restart prompt.
  gameover: (world, rng) => {
    stagePlay(world, rng, { score: 38900, wave: 5, lives: 0, combo: 0, pulse: 1, collected: 87, best: 38900 });
    world.bestCombo = 8;
    world.minesCleared = 3;
    world.phase = PHASES.OVER;
    world.bannerT = 0;
    world.wraiths.push({ x: 640, y: 430, r: 20, speed: 130, color: '#ff4d6d', phase: 0.5, wobble: 1.2 });
  },
};

export function applyShot(world, rng, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(world, rng);
  return true;
}
