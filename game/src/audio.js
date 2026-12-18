// Emberkeep — synthesized sound: no audio files, everything is WebAudio.
// One job: short tones and sweeps for draw / play / hit / shield / heal / win / lose.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ac() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when, slideTo) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + (when ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type ?? 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain ?? 0.12, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.08); },
  draw() { tone(420, 0.09, 'sine', 0.1, 0, 640); },
  play() { tone(520, 0.12, 'triangle', 0.12, 0, 780); tone(780, 0.1, 'sine', 0.07, 0.05); },
  hit() { tone(160, 0.16, 'sawtooth', 0.14, 0, 70); tone(90, 0.2, 'square', 0.1, 0, 50); },
  shield() { tone(880, 0.14, 'sine', 0.09, 0, 1180); },
  heal() { tone(523, 0.12, 'sine', 0.09); tone(659, 0.14, 'sine', 0.09, 0.09); tone(784, 0.18, 'sine', 0.08, 0.18); },
  thorn() { tone(300, 0.12, 'sawtooth', 0.08, 0, 180); },
  resonance() { tone(587, 0.1, 'triangle', 0.1); tone(880, 0.12, 'triangle', 0.1, 0.08); tone(1175, 0.16, 'sine', 0.09, 0.16); },
  phase() { tone(392, 0.16, 'sine', 0.07, 0, 523); },
  turn() { tone(440, 0.08, 'triangle', 0.07); },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.11));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.1, i * 0.16));
  },
};
