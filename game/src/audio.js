// Tiny WebAudio synth: no audio files, every sound is two oscillators and an envelope.
let ctx = null, muted = false;
export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }
function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + at, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination); osc.start(t); osc.stop(t + dur);
  } catch { /* sound is decoration; never break play */ }
}
export const sfx = {
  find(combo = 1) { const base = 523 * Math.pow(1.059, Math.min(combo, 8)); tone(base, 0, 0.18, 'sine', 0.2); tone(base * 1.5, 0.07, 0.24, 'sine', 0.16); },
  miss() { tone(160, 0, 0.2, 'triangle', 0.14); tone(120, 0.08, 0.24, 'triangle', 0.12); },
  hint() { tone(880, 0, 0.3, 'sine', 0.1); tone(1174, 0.12, 0.36, 'sine', 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.4, 'sine', 0.18)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.4, 'triangle', 0.14)); },
  click() { tone(660, 0, 0.07, 'sine', 0.07); },
  tick() { tone(1046, 0, 0.05, 'square', 0.04); },
};
