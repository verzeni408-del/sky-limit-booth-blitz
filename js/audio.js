// Procedural WebAudio SFX — no audio assets, instant load, booth-safe.
// Everything is created lazily on the first user gesture.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone({ freq, end, type = 'sine', dur = 0.12, gain = 0.16, delay = 0 }) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Hit pitch climbs with the combo so streaks literally sound hotter. */
export function sfxHit(combo) {
  const step = Math.min(combo, 24);
  const base = 520 * Math.pow(2, step / 24);
  tone({ freq: base, end: base * 1.5, type: 'triangle', dur: 0.1, gain: 0.18 });
}

export function sfxGold() {
  tone({ freq: 880, type: 'triangle', dur: 0.1, gain: 0.18 });
  tone({ freq: 1174, type: 'triangle', dur: 0.12, gain: 0.18, delay: 0.06 });
  tone({ freq: 1568, type: 'triangle', dur: 0.18, gain: 0.16, delay: 0.12 });
}

export function sfxTrap() {
  tone({ freq: 220, end: 90, type: 'sawtooth', dur: 0.22, gain: 0.14 });
}

export function sfxMiss() {
  tone({ freq: 180, end: 130, type: 'sine', dur: 0.07, gain: 0.05 });
}

export function sfxCount(final) {
  tone({ freq: final ? 1046 : 660, type: 'square', dur: final ? 0.28 : 0.12, gain: 0.08 });
}

export function sfxFanfare() {
  [523, 659, 784, 1046].forEach((freq, i) =>
    tone({ freq, type: 'triangle', dur: 0.22, gain: 0.16, delay: i * 0.11 }),
  );
}

export function sfxClick() {
  tone({ freq: 740, end: 980, type: 'triangle', dur: 0.06, gain: 0.1 });
}
