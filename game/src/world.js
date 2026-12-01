// World state and update rules for Starlight Salvage. One file owns the
// simulation: the player skiff, shards, mines, wraiths, waves, combo,
// particles and floating score text. Rendering lives in render.js.
import { CONFIG } from './config.js';
import { makeRng, range, pick } from './random.js';

export const PHASES = { TITLE: 'title', PLAY: 'play', PAUSED: 'paused', OVER: 'over' };

const SHARD_COLORS = ['#ff5fd0', '#ffb347', '#7df9ff', '#b6ff5f'];
const WRAITH_COLORS = ['#a06bff', '#ff4d6d'];

export function createWorld(seed) {
  const rng = makeRng(seed || 20261201);
  const world = {
    phase: PHASES.TITLE,
    time: 0,
    score: 0,
    best: 0,
    lives: CONFIG.startLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    shardsCollected: 0,
    shardsSincePulse: 0,
    pulseCharges: CONFIG.pulseChargesMax,
    dashCooldown: 0,
    dashTime: 0,
    invuln: 0,
    shake: 0,
    banner: '',
    bannerSub: '',
    bannerT: 0,
    message: '',
    messageT: 0,
    player: { x: CONFIG.width / 2, y: CONFIG.height / 2, vx: 0, vy: 0, angle: -Math.PI / 2, thrust: 0 },
    shards: [],
    mines: [],
    wraiths: [],
    particles: [],
    floats: [],
    stars: [],
    nebulae: [],
  };
  // Parallax starfield + soft nebula blobs, fixed per seed.
  for (let i = 0; i < 150; i++) {
    world.stars.push({ x: rng() * CONFIG.width, y: rng() * CONFIG.height, z: range(rng, 0.3, 1), r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2) });
  }
  for (let i = 0; i < 6; i++) {
    world.nebulae.push({ x: rng() * CONFIG.width, y: rng() * CONFIG.height, r: range(rng, 140, 320), hue: pick(rng, [265, 200, 320, 180]) });
  }
  return world;
}

function farFromPlayer(world, rng, margin) {
  let x, y, tries = 0;
  do {
    x = range(rng, 60, CONFIG.width - 60);
    y = range(rng, 90, CONFIG.height - 60);
    tries++;
  } while (tries < 20 && Math.hypot(x - world.player.x, y - world.player.y) < margin);
  return { x, y };
}

function spawnShard(world, rng, supernova) {
  const p = farFromPlayer(world, rng, 140);
  world.shards.push({
    x: p.x, y: p.y, r: supernova ? 16 : CONFIG.shardRadius,
    supernova: !!supernova,
    color: supernova ? '#ffd94d' : pick(rng, SHARD_COLORS),
    phase: rng() * Math.PI * 2, spin: range(rng, 0.8, 1.6),
  });
}

function spawnMine(world, rng) {
  const p = farFromPlayer(world, rng, 170);
  world.mines.push({
    x: p.x, y: p.y, r: CONFIG.mineRadius,
    phase: rng() * Math.PI * 2, vx: range(rng, -14, 14), vy: range(rng, -14, 14),
  });
}

function spawnWraith(world, rng, speed) {
  const edge = Math.floor(rng() * 4);
  let x, y;
  if (edge === 0) { x = range(rng, 80, CONFIG.width - 80); y = 90; }
  else if (edge === 1) { x = range(rng, 80, CONFIG.width - 80); y = CONFIG.height - 60; }
  else if (edge === 2) { x = 60; y = range(rng, 110, CONFIG.height - 60); }
  else { x = CONFIG.width - 60; y = range(rng, 110, CONFIG.height - 60); }
  world.wraiths.push({
    x, y, r: CONFIG.wraithRadius, speed,
    color: pick(rng, WRAITH_COLORS), phase: rng() * Math.PI * 2,
    wobble: range(rng, 0.6, 1.4),
  });
}

export function startWave(world, rng, audio) {
  const w = world.wave;
  const shardCount = CONFIG.baseShards + (w - 1) * CONFIG.shardsPerWave;
  const mineCount = CONFIG.baseMines + (w - 1) * CONFIG.minesPerWave;
  const wraithCount = Math.min(6, CONFIG.baseWraiths + (w - 1) * CONFIG.wraithsPerWave);
  world.shards = [];
  world.mines = [];
  world.wraiths = [];
  for (let i = 0; i < shardCount; i++) spawnShard(world, rng, rng() < CONFIG.supernovaChance);
  for (let i = 0; i < mineCount; i++) spawnMine(world, rng);
  for (let i = 0; i < wraithCount; i++) spawnWraith(world, rng, CONFIG.wraithBaseSpeed + (w - 1) * 12);
  world.banner = `WAVE ${w}`;
  world.bannerSub = w === 1
    ? 'Collect every starshard — dodge the mines'
    : `${shardCount} shards · ${mineCount} mines · ${wraithCount} wraiths`;
  world.bannerT = 2.4;
}

export function startGame(world, rng, audio) {
  world.score = 0;
  world.lives = CONFIG.startLives;
  world.wave = 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.shardsCollected = 0;
  world.shardsSincePulse = 0;
  world.pulseCharges = CONFIG.pulseChargesMax;
  world.dashCooldown = 0;
  world.dashTime = 0;
  world.invuln = 0;
  world.shake = 0;
  world.particles = [];
  world.floats = [];
  world.player.x = CONFIG.width / 2;
  world.player.y = CONFIG.height / 2;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.angle = -Math.PI / 2;
  world.phase = PHASES.PLAY;
  startWave(world, rng, audio);
  if (audio) audio.start();
}

export function gameOver(world, audio) {
  world.phase = PHASES.OVER;
  world.best = Math.max(world.best, world.score);
  world.shake = 14;
  if (audio) audio.gameOver();
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = range(Math.random, speed * 0.3, speed);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: range(Math.random, 0.3, 0.7), max: 0.7, color, r: range(Math.random, 2, 5) });
  }
}

function floatText(world, x, y, text, color, big) {
  world.floats.push({ x, y, text, color, life: 1.1, max: 1.1, big: !!big });
}

function hurtPlayer(world, audio, reason) {
  if (world.invuln > 0 || world.dashTime > 0) return;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.invuln = CONFIG.hitInvuln;
  world.shake = 12;
  burst(world, world.player.x, world.player.y, '#ff4d6d', 26, 320);
  floatText(world, world.player.x, world.player.y - 30, reason, '#ff6b81', true);
  if (audio) audio.hit();
  if (world.lives <= 0) gameOver(world, audio);
}

export function firePulse(world, audio) {
  if (world.pulseCharges <= 0) return false;
  world.pulseCharges -= 1;
  const p = world.player;
  let cleared = 0;
  world.mines = world.mines.filter((m) => {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < CONFIG.pulseRadius + m.r) {
      burst(world, m.x, m.y, '#ffb347', 14, 240);
      world.score += CONFIG.mineScore * Math.max(1, world.combo);
      cleared++;
      return false;
    }
    return true;
  });
  world.wraiths = world.wraiths.filter((w) => {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < CONFIG.pulseRadius * 0.8 + w.r) {
      burst(world, w.x, w.y, w.color, 18, 280);
      world.score += 100 * Math.max(1, world.combo);
      cleared++;
      return false;
    }
    return true;
  });
  burst(world, p.x, p.y, '#7df9ff', 30, 420);
  world.shake = Math.max(world.shake, 6);
  if (cleared > 0) floatText(world, p.x, p.y - 40, `PULSE +${cleared} cleared`, '#7df9ff', true);
  if (audio) audio.pulse();
  return true;
}

export function updateWorld(world, input, rng, audio, dt) {
  world.time += dt;
  if (world.bannerT > 0) world.bannerT -= dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - CONFIG.shakeDecay * dt * 10);
  if (world.invuln > 0) world.invuln -= dt;
  if (world.dashCooldown > 0) world.dashCooldown -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  // Particles and floating text always animate, even on title / game over.
  for (const pt of world.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.96; pt.vy *= 0.96; pt.life -= dt; }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) { f.y -= 34 * dt; f.life -= dt; }
  world.floats = world.floats.filter((f) => f.life > 0);

  if (world.phase !== PHASES.PLAY) return;
  const p = world.player;

  // --- Movement: WASD / arrows, thrust toward the held direction. ---
  let ax = 0, ay = 0;
  if (input.isDown('w', 'arrowup')) ay -= 1;
  if (input.isDown('s', 'arrowdown')) ay += 1;
  if (input.isDown('a', 'arrowleft')) ax -= 1;
  if (input.isDown('d', 'arrowright')) ax += 1;
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len; ay /= len;
    p.vx += ax * CONFIG.playerAccel * dt;
    p.vy += ay * CONFIG.playerAccel * dt;
    p.angle = Math.atan2(ay, ax);
    p.thrust = 1;
  } else {
    p.thrust = 0;
  }
  // Mouse: hold to steer toward the cursor — same frame, no lag.
  if (input.mouse.down) {
    const dx = input.mouse.x - p.x, dy = input.mouse.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 8) {
      p.vx += (dx / d) * CONFIG.playerAccel * 0.7 * dt;
      p.vy += (dy / d) * CONFIG.playerAccel * 0.7 * dt;
      p.angle = Math.atan2(dy, dx);
      p.thrust = 1;
    }
  }
  // Dash (Space): burst of speed + brief invulnerability.
  if (input.isDown('space') && world.dashCooldown <= 0 && world.dashTime <= 0) {
    world.dashTime = CONFIG.dashTime;
    world.dashCooldown = CONFIG.dashCooldown;
    world.invuln = Math.max(world.invuln, CONFIG.dashInvuln);
    const sp = Math.hypot(p.vx, p.vy);
    const dir = sp > 10 ? Math.atan2(p.vy, p.vx) : p.angle;
    p.vx = Math.cos(dir) * CONFIG.dashSpeed;
    p.vy = Math.sin(dir) * CONFIG.dashSpeed;
    burst(world, p.x, p.y, '#7df9ff', 10, 160);
    if (audio) audio.dash();
  }
  if (world.dashTime > 0) world.dashTime -= dt;

  // Drag + clamp speed, then integrate and bounce softly off the walls.
  const drag = Math.exp(-CONFIG.playerDrag * dt);
  p.vx *= drag; p.vy *= drag;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > CONFIG.playerMaxSpeed && world.dashTime <= 0) {
    p.vx = (p.vx / speed) * CONFIG.playerMaxSpeed;
    p.vy = (p.vy / speed) * CONFIG.playerMaxSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const m = CONFIG.playerRadius + 4;
  if (p.x < m) { p.x = m; p.vx = Math.abs(p.vx) * 0.5; }
  if (p.x > CONFIG.width - m) { p.x = CONFIG.width - m; p.vx = -Math.abs(p.vx) * 0.5; }
  if (p.y < 64 + m) { p.y = 64 + m; p.vy = Math.abs(p.vy) * 0.5; }
  if (p.y > CONFIG.height - m) { p.y = CONFIG.height - m; p.vy = -Math.abs(p.vy) * 0.5; }

  // Pulse blast on click.
  if (input.consumeClick()) firePulse(world, audio);

  // --- Shards: bob, spin, collect. ---
  for (const s of world.shards) s.phase += dt * s.spin * 2;
  const px = p.x, py = p.y;
  world.shards = world.shards.filter((s) => {
    const d = Math.hypot(s.x - px, s.y - py);
    if (d < s.r + CONFIG.playerRadius) {
      world.combo = Math.min(CONFIG.comboMax, world.combo + 1);
      world.comboTimer = CONFIG.comboWindow;
      const mult = Math.max(1, world.combo);
      const value = (s.supernova ? CONFIG.supernovaScore : CONFIG.shardBaseScore) * mult;
      world.score += value;
      world.shardsCollected += 1;
      world.shardsSincePulse += 1;
      burst(world, s.x, s.y, s.color, s.supernova ? 30 : 12, s.supernova ? 380 : 220);
      floatText(world, s.x, s.y - 18, `+${value}${mult > 1 ? ` ×${mult}` : ''}`, s.color, s.supernova);
      if (world.shardsSincePulse >= CONFIG.pulseRechargeShards && world.pulseCharges < CONFIG.pulseChargesMax) {
        world.pulseCharges += 1;
        world.shardsSincePulse = 0;
        world.message = 'PULSE CHARGE RESTORED';
        world.messageT = 1.6;
      }
      if (audio) { if (s.supernova) audio.supernova(); else audio.pickup(world.combo); }
      return false;
    }
    return true;
  });

  // --- Mines drift slowly; touching one costs a hull. ---
  for (const mn of world.mines) {
    mn.phase += dt;
    mn.x += mn.vx * dt;
    mn.y += mn.vy * dt;
    if (mn.x < 40 || mn.x > CONFIG.width - 40) mn.vx *= -1;
    if (mn.y < 100 || mn.y > CONFIG.height - 40) mn.vy *= -1;
    const d = Math.hypot(mn.x - px, mn.y - py);
    if (d < mn.r + CONFIG.playerRadius - 4) {
      burst(world, mn.x, mn.y, '#ffb347', 22, 300);
      world.mines = world.mines.filter((x) => x !== mn);
      hurtPlayer(world, audio, 'MINE HIT!');
      if (world.phase !== PHASES.PLAY) return;
    }
  }

  // --- Wraiths chase with a wobble; touching one costs a hull. ---
  for (const w of world.wraiths) {
    w.phase += dt * w.wobble;
    const dx = px - w.x, dy = py - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const wob = Math.sin(w.phase * 3) * 0.5;
    const nx = dx / d, ny = dy / d;
    w.x += (nx * Math.cos(wob) - ny * Math.sin(wob)) * w.speed * dt;
    w.y += (nx * Math.sin(wob) + ny * Math.cos(wob)) * w.speed * dt;
    const dd = Math.hypot(w.x - px, w.y - py);
    if (dd < w.r + CONFIG.playerRadius - 4) {
      burst(world, w.x, w.y, w.color, 22, 300);
      world.wraiths = world.wraiths.filter((x) => x !== w);
      hurtPlayer(world, audio, 'WRAITH CAUGHT YOU!');
      if (world.phase !== PHASES.PLAY) return;
    }
  }

  // --- Wave clear: all shards gone → bonus, next wave. ---
  if (world.shards.length === 0) {
    const bonus = CONFIG.waveClearBonus * world.wave;
    world.score += bonus;
    world.wave += 1;
    floatText(world, CONFIG.width / 2, CONFIG.height / 2 - 40, `WAVE BONUS +${bonus}`, '#ffd94d', true);
    if (audio) audio.waveClear();
    startWave(world, rng, audio);
  }
}
