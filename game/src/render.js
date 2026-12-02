// Rendering: one canvas, neon-on-dark. The HUD is drawn, not DOM, so the
// screenshots show exactly what the player sees: score at the top, lives
// in a corner, wave number, and a game-over screen with the final score.
import { CONFIG } from './config.js';
import { PHASES } from './world.js';

function drawBackground(ctx, world) {
  ctx.fillStyle = '#05060f';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  for (const n of world.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `hsla(${n.hue}, 85%, 50%, 0.30)`);
    g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of world.stars) {
    const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + s.tw);
    ctx.globalAlpha = 0.35 + 0.65 * tw * s.z;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = rock.shade;
  ctx.strokeStyle = 'rgba(200,210,230,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const n = rock.verts.length;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = rock.r * rock.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Crater dots + rim light so the rock reads as solid, not flat.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.arc(-rock.r * 0.3, -rock.r * 0.15, rock.r * 0.18, 0, Math.PI * 2);
  ctx.arc(rock.r * 0.25, rock.r * 0.3, rock.r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(-rock.r * 0.2, -rock.r * 0.35, rock.r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, s) {
  const bob = Math.sin(s.phase) * 3;
  const y = s.y + bob;
  ctx.save();
  ctx.translate(s.x, y);
  ctx.rotate(Math.sin(s.phase * 0.5) * 0.25);
  ctx.shadowColor = s.color;
  ctx.shadowBlur = 26;
  ctx.fillStyle = s.color;
  const r = s.r;
  // Four-point star gem.
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.28, -r * 0.28, r, 0);
  ctx.quadraticCurveTo(r * 0.28, r * 0.28, 0, r);
  ctx.quadraticCurveTo(-r * 0.28, r * 0.28, -r, 0);
  ctx.quadraticCurveTo(-r * 0.28, -r * 0.28, 0, -r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.3, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  if (s.supernova) {
    ctx.strokeStyle = '#fff3b0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7 + Math.sin(s.phase * 2) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPowerup(ctx, pu) {
  const bob = Math.sin(pu.phase) * 3;
  ctx.save();
  ctx.translate(pu.x, pu.y + bob);
  ctx.shadowColor = pu.color;
  ctx.shadowBlur = 22;
  // Ring + icon per type: magnet = horseshoe, shield = hexagon, double = ×2 star.
  ctx.strokeStyle = pu.color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, pu.r + 4 + Math.sin(pu.phase * 2) * 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = pu.color;
  ctx.strokeStyle = pu.color;
  if (pu.type === 'magnet') {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -2, 10, Math.PI, 0);
    ctx.moveTo(-10, -2); ctx.lineTo(-10, 8);
    ctx.moveTo(10, -2); ctx.lineTo(10, 8);
    ctx.stroke();
    ctx.fillRect(-13, 8, 6, 5);
    ctx.fillRect(7, 8, 6, 5);
  } else if (pu.type === 'shield') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      else ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0a0618';
    ctx.font = '800 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, 1);
  } else {
    ctx.font = '800 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×2', 0, 1);
  }
  ctx.restore();
}

function drawMine(ctx, m) {
  ctx.save();
  ctx.translate(m.x, m.y);
  const pulse = 1 + Math.sin(m.phase * 3) * 0.08;
  ctx.scale(pulse, pulse);
  ctx.shadowColor = '#ff5a3c';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#2a0e08';
  ctx.strokeStyle = '#ff5a3c';
  ctx.lineWidth = 2.5;
  // Spiked orb: 8 spikes around a dark core.
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + m.phase * 0.3;
    const x1 = Math.cos(a) * m.r * 0.7, y1 = Math.sin(a) * m.r * 0.7;
    const x2 = Math.cos(a) * (m.r + 9), y2 = Math.sin(a) * (m.r + 9);
    const a2 = a + Math.PI / 8;
    const x3 = Math.cos(a2) * m.r * 0.7, y3 = Math.sin(a2) * m.r * 0.7;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
  }
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, m.r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff8a5c';
  ctx.beginPath();
  ctx.arc(0, 0, 4 + Math.sin(m.phase * 3) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWraith(ctx, w) {
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.shadowColor = w.color;
  ctx.shadowBlur = 20;
  ctx.fillStyle = w.color;
  // Hooded drifter: teardrop body with a trailing tail.
  ctx.beginPath();
  ctx.moveTo(0, -w.r);
  ctx.quadraticCurveTo(w.r, -w.r * 0.4, w.r * 0.7, w.r * 0.5);
  ctx.quadraticCurveTo(w.r * 0.3, w.r * 1.1, 0, w.r * 0.8);
  ctx.quadraticCurveTo(-w.r * 0.3, w.r * 1.1, -w.r * 0.7, w.r * 0.5);
  ctx.quadraticCurveTo(-w.r, -w.r * 0.4, 0, -w.r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0a0618';
  const look = Math.atan2(0, 1);
  ctx.beginPath();
  ctx.arc(-7, -4, 4.5, 0, Math.PI * 2);
  ctx.arc(7, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-6, -4, 1.6, 0, Math.PI * 2);
  ctx.arc(8, -4, 1.6, 0, Math.PI * 2);
  ctx.fill();
  void look;
  ctx.restore();
}

function drawBoss(ctx, boss) {
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.rotate(boss.rot);
  ctx.shadowColor = '#ffd94d';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#4a4238';
  ctx.strokeStyle = 'rgba(255,217,77,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const n = boss.verts.length;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = boss.r * boss.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // Gold veins: glowing cracks across the rock.
  ctx.strokeStyle = 'rgba(255,217,77,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-boss.r * 0.5, -boss.r * 0.2);
  ctx.lineTo(-boss.r * 0.1, boss.r * 0.15);
  ctx.lineTo(boss.r * 0.35, -boss.r * 0.25);
  ctx.moveTo(boss.r * 0.1, boss.r * 0.45);
  ctx.lineTo(boss.r * 0.45, boss.r * 0.1);
  ctx.stroke();
  // Molten core, pulsing.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 0, 12 + Math.sin(boss.phase * 2) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // HP bar + label above the boss (unrotated, always readable).
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.fillText('MOTHERLODE', boss.x, boss.y - boss.r - 26);
  const bw = 110;
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(boss.x - bw / 2, boss.y - boss.r - 20, bw, 9);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(boss.x - bw / 2, boss.y - boss.r - 20, bw * (boss.hp / boss.maxHp), 9);
  ctx.strokeStyle = 'rgba(255,217,77,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(boss.x - bw / 2, boss.y - boss.r - 20, bw, 9);
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  const blink = world.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  // The skiff renders 1.35x its collision radius so the player reads
  // instantly at a glance; the hitbox stays playerRadius (generous).
  ctx.rotate(p.angle);
  ctx.save();
  ctx.scale(1.35, 1.35);
  // Engine flame when thrusting.
  if (p.thrust > 0) {
    const fl = 16 + Math.random() * 10;
    ctx.fillStyle = '#ff9d2e';
    ctx.shadowColor = '#ff9d2e';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#0e2a33';
  ctx.strokeStyle = '#7df9ff';
  ctx.lineWidth = 2.5;
  // Salvage skiff: arrow hull with twin prongs at the nose.
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-12, -13);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7df9ff';
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // Dash cooldown ring under the ship (widened for the bigger hull).
  if (world.dashCooldown > 0) {
    const frac = 1 - world.dashCooldown / CONFIG.dashCooldown;
    ctx.save();
    ctx.strokeStyle = 'rgba(125,249,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 34, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawHud(ctx, world) {
  // Top bar.
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(0, 0, CONFIG.width, 64);
  ctx.strokeStyle = 'rgba(125,249,255,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 64.5);
  ctx.lineTo(CONFIG.width, 64.5);
  ctx.stroke();

  // Lives (hull) top-left, as ship icons.
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HULL', 24, 24);
  for (let i = 0; i < CONFIG.startLives; i++) {
    const x = 24 + i * 30, y = 44;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < world.lives ? '#7df9ff' : 'rgba(125,249,255,0.18)';
    ctx.strokeStyle = i < world.lives ? '#7df9ff' : 'rgba(125,249,255,0.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(9, 0); ctx.lineTo(-7, -6); ctx.lineTo(-3, 0); ctx.lineTo(-7, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // Pulse charges under the hull icons.
  ctx.fillStyle = '#8fa8c8';
  ctx.fillText('PULSE', 130, 24);
  for (let i = 0; i < CONFIG.pulseChargesMax; i++) {
    ctx.fillStyle = i < world.pulseCharges ? '#ffb347' : 'rgba(255,179,71,0.18)';
    ctx.beginPath();
    ctx.arc(140 + i * 22, 44, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Score top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  ctx.fillText('SCORE', CONFIG.width / 2, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Segoe UI", sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), CONFIG.width / 2, 44);
  if (world.best > 0) {
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(`BEST ${world.best}`, CONFIG.width / 2, 58);
  }

  // Wave progress: shards salvaged this wave vs the wave total — a thin
  // bar under the top bar so the player always sees how close the wave
  // is to clearing.
  if (world.shardTotal > 0) {
    const frac = Math.min(1, world.waveCollected / world.shardTotal);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fa8c8';
    ctx.font = '700 11px "Segoe UI", sans-serif';
    ctx.fillText(`SHARDS ${world.waveCollected}/${world.shardTotal}`, 478, 71);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(490, 68, 300, 6);
    ctx.fillStyle = '#7df9ff';
    ctx.fillRect(490, 68, 300 * frac, 6);
    ctx.textAlign = 'center';
  }

  // Wave top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  ctx.fillText('WAVE', CONFIG.width - 24, 20);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 30px "Segoe UI", sans-serif';
  ctx.fillText(String(world.wave), CONFIG.width - 24, 44);
  // Shards left this wave.
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '600 12px "Segoe UI", sans-serif';
  ctx.fillText(`${world.shards.length} shards left`, CONFIG.width - 24, 58);

  // Active power-up effects, bottom-left: MAGNET / SHIELD / DOUBLE ×2.
  const effects = [];
  if (world.magnetT > 0) effects.push({ label: `MAGNET ${Math.ceil(world.magnetT)}s`, color: '#ff5f5f' });
  if (world.shield) effects.push({ label: 'SHIELD', color: '#5f8dff' });
  if (world.doubleT > 0) effects.push({ label: `DOUBLE ×2 ${Math.ceil(world.doubleT)}s`, color: '#ffd94d' });
  if (effects.length > 0) {
    ctx.textAlign = 'left';
    ctx.font = '800 15px "Segoe UI", sans-serif';
    let ex = 24;
    for (const ef of effects) {
      const w = ctx.measureText(ef.label).width + 20;
      ctx.fillStyle = 'rgba(5,8,20,0.72)';
      ctx.beginPath();
      ctx.roundRect(ex, CONFIG.height - 44, w, 28, 8);
      ctx.fill();
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = ef.color;
      ctx.fillText(ef.label, ex + 10, CONFIG.height - 29);
      ex += w + 10;
    }
  }

  // Combo meter under the score.
  if (world.combo > 1) {
    const frac = world.comboTimer / CONFIG.comboWindow;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5fd0';
    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.fillText(`COMBO ×${world.combo}`, CONFIG.width / 2, 88);
    ctx.fillStyle = 'rgba(255,95,208,0.25)';
    ctx.fillRect(CONFIG.width / 2 - 60, 96, 120, 5);
    ctx.fillStyle = '#ff5fd0';
    ctx.fillRect(CONFIG.width / 2 - 60, 96, 120 * frac, 5);
  }
  if (world.messageT > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7df9ff';
    ctx.font = '700 16px "Segoe UI", sans-serif';
    ctx.fillText(world.message, CONFIG.width / 2, 118);
  }
}

function drawBanner(ctx, world) {
  if (world.bannerT <= 0) return;
  const alpha = Math.min(1, world.bannerT);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  // High on the screen (y 200/240) so the banner never covers the ship
  // and the action at the playfield center.
  ctx.font = '800 46px "Segoe UI", sans-serif';
  ctx.shadowColor = '#7df9ff';
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner, CONFIG.width / 2, 200);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '600 20px "Segoe UI", sans-serif';
  ctx.fillText(world.bannerSub, CONFIG.width / 2, 240);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5,8,20,0.82)';
  ctx.strokeStyle = 'rgba(125,249,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5,6,15,0.55)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  panel(ctx, 290, 130, 700, 540);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 56px "Segoe UI", sans-serif';
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 22;
  ctx.fillText('STARLIGHT', CONFIG.width / 2, 215);
  ctx.fillStyle = '#7df9ff';
  ctx.shadowColor = '#7df9ff';
  ctx.fillText('SALVAGE', CONFIG.width / 2, 280);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '600 19px "Segoe UI", sans-serif';
  ctx.fillText('Harvest the starshards. Dodge the mines.', CONFIG.width / 2, 325);
  ctx.fillText('Outrun the wraiths. Chain the combo.', CONFIG.width / 2, 352);
  ctx.textAlign = 'left';
  ctx.font = '600 17px "Segoe UI", sans-serif';
  const lines = [
    ['WASD / Arrows', '— steer the skiff (or hold the mouse)'],
    ['CLICK', '— pulse blast: clears mines nearby'],
    ['SPACE', '— dash through danger (brief shield)'],
    ['P', '— pause      M — mute      R — restart'],
  ];
  let y = 405;
  for (const [key, desc] of lines) {
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(key, 400, y);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(desc, 610, y);
    y += 30;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5fd0';
  ctx.font = '700 17px "Segoe UI", sans-serif';
  ctx.fillText('Supernova shards pay 500 × combo. Power-ups: MAGNET · SHIELD · DOUBLE ×2', CONFIG.width / 2, 545);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Segoe UI", sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', CONFIG.width / 2, 620);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5,6,15,0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  panel(ctx, 340, 170, 600, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d6d';
  ctx.font = '800 52px "Segoe UI", sans-serif';
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', CONFIG.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.fillText('FINAL SCORE', CONFIG.width / 2, 305);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px "Segoe UI", sans-serif';
  ctx.fillText(String(world.score), CONFIG.width / 2, 375);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '700 20px "Segoe UI", sans-serif';
  ctx.fillText(`WAVE ${world.wave}  ·  ${world.shardsCollected} SHARDS SALVAGED`, CONFIG.width / 2, 425);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '600 18px "Segoe UI", sans-serif';
  ctx.fillText(`BEST ${world.best}`, CONFIG.width / 2, 460);
  ctx.fillStyle = '#8fa8c8';
  ctx.font = '600 16px "Segoe UI", sans-serif';
  ctx.fillText(`BEST COMBO ×${world.bestCombo}  ·  MINES CLEARED ${world.minesCleared}`, CONFIG.width / 2, 495);
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px "Segoe UI", sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', CONFIG.width / 2, 545);
  }
}

function drawPaused(ctx, world) {
  ctx.fillStyle = 'rgba(5,6,15,0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 48px "Segoe UI", sans-serif';
  ctx.fillText('PAUSED', CONFIG.width / 2, CONFIG.height / 2);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '600 18px "Segoe UI", sans-serif';
  ctx.fillText('Press P to resume', CONFIG.width / 2, CONFIG.height / 2 + 40);
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const rock of world.rocks) drawRock(ctx, rock);
  // Pulse blast ring.
  for (const s of world.shards) drawShard(ctx, s);
  for (const pu of world.powerups) drawPowerup(ctx, pu);
  for (const m of world.mines) drawMine(ctx, m);
  for (const w of world.wraiths) drawWraith(ctx, w);
  if (world.boss) drawBoss(ctx, world.boss);
  if (world.phase !== PHASES.TITLE) drawPlayer(ctx, world);
  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Floating score text.
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.font = f.big ? '800 22px "Segoe UI", sans-serif' : '700 16px "Segoe UI", sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.phase === PHASES.TITLE) drawTitle(ctx, world);
  if (world.phase === PHASES.OVER) drawGameOver(ctx, world);
  if (world.phase === PHASES.PAUSED) drawPaused(ctx, world);
}
