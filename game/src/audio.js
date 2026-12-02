// Synthesised sound: no audio files, every effect is a WebAudio oscillator
// built at run time. Created lazily on the first user gesture so browsers
// allow it; M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    // Pickup blip climbs in pitch with the combo — the ear hears the streak.
    pickup(combo) { tone(420 + combo * 55, 0.12, 'sine', 0.5, 720 + combo * 80); },
    supernova() { tone(520, 0.3, 'triangle', 0.6, 1560); tone(780, 0.25, 'sine', 0.4, 2000); },
    pulse() { tone(180, 0.25, 'sawtooth', 0.45, 60); },
    dash() { tone(900, 0.12, 'sine', 0.3, 300); },
    hit() { tone(160, 0.35, 'square', 0.55, 50); },
    waveClear() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.5), i * 90)); },
    gameOver() { [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.5), i * 140)); },
    powerup() { [660, 880, 1320].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'sine', 0.5), i * 70)); },
    shieldBreak() { tone(300, 0.2, 'square', 0.5, 90); },
    start() { [262, 392, 523].forEach((f, i) => setTimeout(() => tone(f, 0.15, 'triangle', 0.45), i * 80)); },
  };
}
