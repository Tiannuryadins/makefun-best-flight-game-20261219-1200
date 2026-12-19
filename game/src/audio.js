// Tiny WebAudio chimes and engine hum, made in code. No audio files.

let ctx = null;
let engineOsc = null;
let engineGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch (err) {
    ctx = null;
  }
}

export function setEngine(throttle, speed, flying) {
  if (!ctx || !engineOsc) return;
  const target = muted || !flying ? 0 : 0.018 + throttle * 0.035;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
  engineOsc.frequency.setTargetAtTime(52 + throttle * 58 + speed * 0.12, ctx.currentTime, 0.12);
}

export function chime(kind) {
  if (!ctx || muted) return;
  const notes = {
    ring: [880, 1318],
    drop: [659, 988],
    land: [523, 659, 784],
    crash: [196, 147],
    buy: [784, 1046],
  }[kind] || [660];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const at = ctx.currentTime + i * 0.11;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.11, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.46);
  });
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
