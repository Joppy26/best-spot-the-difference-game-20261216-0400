// Tiny WebAudio sound kit: every effect is oscillators, no audio files.
// The context is created lazily on the first user gesture (browser policy),
// and every call is a no-op while muted or before that first gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

// Call from any click/key handler so the context may start.
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A found difference: a bright two-note chime, higher as the scene fills up.
export function playFound(foundCount) {
  const base = 660 + foundCount * 40;
  tone(base, 0, 0.18, 'sine', 0.14);
  tone(base * 1.5, 0.09, 0.26, 'sine', 0.12);
}

// A wrong click: a soft low buzz, unmistakable but not harsh.
export function playWrong() {
  tone(160, 0, 0.22, 'square', 0.05);
  tone(120, 0.02, 0.24, 'square', 0.04);
}

// A hint: a gentle glassy ping.
export function playHint() {
  tone(1180, 0, 0.3, 'triangle', 0.1);
  tone(1770, 0.07, 0.34, 'triangle', 0.06);
}

export function playClick() {
  tone(520, 0, 0.07, 'triangle', 0.06);
}

// Scene or game complete: a little clockwork fanfare.
export function playComplete() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.12));
  tone(1319, 0.56, 0.5, 'sine', 0.1);
}

export function playTimeUp() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.3, 'triangle', 0.1));
}
