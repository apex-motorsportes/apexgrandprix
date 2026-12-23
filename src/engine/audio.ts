// Subtle procedural Web Audio FX synthesizer (no external assets needed)

let audioCtx: AudioContext | null = null;
let enabled = true;

export function setAudioEnabled(val: boolean) {
  enabled = val;
}

function getCtx(): AudioContext | null {
  if (!enabled || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.05, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  vol.gain.setValueAtTime(0.0001, now);
  vol.gain.linearRampToValueAtTime(gain, now + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(vol);
  vol.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  click() {
    playTone(520, 0.045, 'triangle', 0.03);
  },
  confirm() {
    playTone(440, 0.08, 'sine', 0.04);
    playTone(660, 0.12, 'sine', 0.045, 0.06);
  },
  upgrade() {
    playTone(392, 0.09, 'triangle', 0.05);
    playTone(523, 0.09, 'triangle', 0.05, 0.08);
    playTone(784, 0.18, 'triangle', 0.055, 0.16);
  },
  lightsOut() {
    playTone(330, 0.12, 'square', 0.03, 0);
    playTone(330, 0.12, 'square', 0.03, 0.25);
    playTone(660, 0.35, 'sawtooth', 0.035, 0.5);
  },
  pitRadio() {
    playTone(980, 0.06, 'sine', 0.035, 0);
    playTone(740, 0.06, 'sine', 0.03, 0.07);
  },
  checkered() {
    playTone(523.25, 0.12, 'triangle', 0.055, 0);
    playTone(659.25, 0.12, 'triangle', 0.055, 0.1);
    playTone(783.99, 0.14, 'triangle', 0.055, 0.2);
    playTone(1046.5, 0.32, 'triangle', 0.06, 0.32);
  },
  warning() {
    playTone(280, 0.14, 'sawtooth', 0.035, 0);
    playTone(220, 0.18, 'sawtooth', 0.035, 0.12);
  },
};
