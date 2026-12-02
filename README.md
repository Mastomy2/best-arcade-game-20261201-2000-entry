# Starlight Salvage — Arcade

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Mastomy2/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Mastomy2/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun bounty](https://make.fun/c/best-arcade-game-20261201-2000): pilot a salvage skiff through a neon asteroid belt, harvest every starshard, dodge the drifting void mines, and outrun the wraiths that hunt you down.

## How to play

Open `game/index.html` from any static server (or run `node serve.ts` and open http://localhost:8080). Keyboard and mouse, no network, no build step.

| Action | Key |
|---|---|
| Steer the skiff | WASD / Arrow keys (or hold the mouse) |
| Pulse blast — clears mines nearby | Click |
| Dash through danger (brief shield) | Space |
| Pause | P |
| Mute | M |
| Restart after game over | R or click |

## The arcade loop

- **Harvest:** every starshard is worth 50 × your combo multiplier. Pick up shards within 3 seconds of each other to raise the combo up to ×8 — take a hit and it resets.
- **Power-ups:** one spawns every wave — MAGNET pulls shards to you for 8s, SHIELD blocks the next hit, DOUBLE pays 2× score for 10s.
- **Risk pays:** golden supernova shards are worth 500 × combo, but they spawn where the mines are thickest.
- **Pulse:** click to blast mines and wraiths in a radius. 3 charges; every 6 shards collected restores one.
- **Waves:** clear every shard to bank a wave bonus and face the next wave — more shards, more mines, faster wraiths.
- **Hull:** 3 lives. A mine hit or a wraith's touch costs one hull and a brief shield; lose all three and the game is over, showing your final score, wave reached and best score.

All art is drawn in code on canvas and all sound is synthesised with WebAudio — no assets, no network.
