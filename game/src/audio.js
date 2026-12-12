// audio.js — tiny WebAudio synth for card whooshes, hits, coins and the
// market ambience. No audio files, no network: every sound is oscillators
// and filtered noise generated on the fly. Safe before first user gesture.

let ctx = null;
let master = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = "sine", vol = 0.5, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol = 0.4, freq = 1200, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const gain = ac.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  playCard() { noiseBurst(0.12, 0.25, 1800); tone(520, 0.1, "triangle", 0.2, 760); },
  hit() { noiseBurst(0.15, 0.5, 500); tone(140, 0.18, "square", 0.25, 70); },
  block() { tone(300, 0.12, "triangle", 0.3, 220); noiseBurst(0.08, 0.2, 900); },
  hurt() { tone(220, 0.25, "sawtooth", 0.3, 110); },
  coin() { tone(1320, 0.09, "square", 0.18); tone(1760, 0.14, "square", 0.18, null, 0.07); },
  reward() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.3, null, i * 0.09)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "triangle", 0.3, null, i * 0.16)); },
  victory() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, "triangle", 0.32, null, i * 0.12)); },
  click() { tone(700, 0.05, "triangle", 0.15); },
  potion() { tone(400, 0.2, "sine", 0.3, 900); },
  boss() { tone(98, 0.8, "sawtooth", 0.35, 65); tone(147, 0.8, "sawtooth", 0.2, 98, 0.05); },
};
