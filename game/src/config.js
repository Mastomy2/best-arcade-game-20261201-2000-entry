// Starlight Salvage — tuning constants. One place for every number the
// balance depends on, so a wave or a pickup value changes in one line.
export const CONFIG = {
  width: 1280,
  height: 800,
  // Player skiff
  playerRadius: 16,
  playerAccel: 2600,
  playerMaxSpeed: 340,
  playerDrag: 2.6,
  startLives: 3,
  // Dash: quick burst, brief invulnerability, cooldown shown on the HUD.
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.6,
  dashInvuln: 0.35,
  // Pulse blast (mouse click): clears mines in a radius, limited charges.
  pulseRadius: 150,
  pulseChargesMax: 3,
  pulseRechargeShards: 6, // every N shards collected restores one charge
  // Power-ups: one spawns each wave — MAGNET pulls shards in for 8s,
  // SHIELD blocks the next hit, DOUBLE pays 2x score for 10s.
  powerupDuration: { magnet: 8, double: 10 },
  // Boss: a huge gold-veined MOTHERLODE asteroid every 5th wave — 3 pulse
  // hits to crack, pays 1500 × combo and drops 3 supernova shards.
  bossRadius: 64,
  bossHp: 3,
  bossScore: 1500,
  shardRadius: 14,
  shardBaseScore: 50,
  supernovaScore: 500,
  supernovaChance: 0.14,
  // Asteroid field: decorative drifting rocks for depth (no collision).
  rockCount: 12,
  comboWindow: 3.0, // seconds between pickups to keep the multiplier
  comboMax: 8,
  // Hazards
  mineRadius: 18,
  mineScore: 25, // points for clearing a mine with a pulse
  wraithRadius: 20,
  wraithBaseSpeed: 95,
  // Waves: shards to collect, mines and wraiths added per wave.
  baseShards: 10,
  shardsPerWave: 2,
  baseMines: 4,
  minesPerWave: 2,
  baseWraiths: 1,
  wraithsPerWave: 1,
  waveClearBonus: 250,
  // Timing
  hitInvuln: 1.6,
  shakeDecay: 6,
};
