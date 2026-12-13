// Lantern Tide — tiny WebAudio synth. No audio files, everything is
// oscillators and filtered noise shaped into cast / bite / splash sounds.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain, delay) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + (delay || 0);
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export function soundCast() {
  noiseBurst(0.35, 1400, 0.10);
  tone(620, 0.3, 'sine', 0.03, 180);
}

export function soundPlip() {
  tone(840, 0.14, 'sine', 0.10, 320);
  noiseBurst(0.12, 900, 0.06);
}

export function soundBite() {
  tone(1320, 0.12, 'triangle', 0.14);
  tone(1760, 0.18, 'triangle', 0.12, null, 0.09);
}

export function soundHook() {
  tone(300, 0.16, 'square', 0.05, 720);
  noiseBurst(0.2, 700, 0.12);
}

export function soundReelClick() {
  noiseBurst(0.03, 2600, 0.05);
}

export function soundSplash(big) {
  noiseBurst(big ? 0.55 : 0.3, big ? 500 : 800, big ? 0.22 : 0.12);
  tone(big ? 140 : 220, 0.3, 'sine', 0.08, 60);
}

export function soundCoin() {
  tone(1568, 0.1, 'triangle', 0.10);
  tone(2093, 0.22, 'triangle', 0.10, null, 0.08);
}

export function soundSnap() {
  noiseBurst(0.08, 3200, 0.18);
  tone(900, 0.25, 'sawtooth', 0.05, 120);
}

export function soundOrderDone() {
  [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.10, null, i * 0.1));
}

export function soundNightCricket() {
  tone(4200, 0.06, 'sine', 0.015);
  tone(4200, 0.06, 'sine', 0.015, null, 0.12);
}
