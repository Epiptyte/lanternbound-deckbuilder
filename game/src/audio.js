// audio.js — tiny synthesised WebAudio cues. No audio files, no network:
// every sound is an oscillator envelope drawn at play time.

let audioContext = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  return muted;
}
export function isMuted() { return muted; }

function ensureContext() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  }
  if (audioContext && audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freq, seconds, type, gain, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds);
}

export const sfx = {
  playCard() { tone(520, 0.12, "triangle", 0.08, 780); },
  attack() { tone(220, 0.16, "sawtooth", 0.07, 90); },
  block() { tone(330, 0.14, "sine", 0.09, 440); },
  hurt() { tone(160, 0.22, "square", 0.06, 80); },
  draft() { tone(660, 0.18, "triangle", 0.09, 990); },
  gold() { tone(880, 0.1, "sine", 0.07, 1320); },
  victory() { [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => tone(f, 0.3, "triangle", 0.09), i * 130)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) =>
    setTimeout(() => tone(f, 0.34, "sine", 0.09), i * 160)); },
};
