// Starlight Survey — sound, synthesized live with WebAudio.
// No audio files: every blip, chime and alarm is an oscillator shaped
// in code, so the game stays a handful of static files with no network.

let audioCtx = null;
let muted = false;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (Ctor) audioCtx = new Ctor();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, gainValue, when = 0) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

// Short UI blip when a scan answers.
export function playScan() {
  tone(880, 0.18, 'sine', 0.12);
  tone(1320, 0.22, 'sine', 0.08, 0.07);
}

// Rising two-note chime when a discovery lands.
export function playDiscovery() {
  tone(523, 0.3, 'triangle', 0.14);
  tone(784, 0.35, 'triangle', 0.14, 0.12);
  tone(1047, 0.5, 'triangle', 0.12, 0.24);
}

// Low thud when the hull takes a hit.
export function playHit() {
  tone(110, 0.25, 'sawtooth', 0.16);
  tone(70, 0.3, 'square', 0.1, 0.03);
}

// Soft tick while a survey runs.
export function playSurveyTick() {
  tone(660, 0.07, 'sine', 0.06);
}

// Warm two-note chord when the mission completes.
export function playWin() {
  tone(523, 0.5, 'triangle', 0.14);
  tone(659, 0.5, 'triangle', 0.14, 0.15);
  tone(784, 0.7, 'triangle', 0.14, 0.3);
  tone(1047, 0.9, 'triangle', 0.12, 0.45);
}

// Descending alarm when the mission is lost.
export function playLose() {
  tone(392, 0.4, 'sawtooth', 0.1);
  tone(311, 0.4, 'sawtooth', 0.1, 0.2);
  tone(233, 0.8, 'sawtooth', 0.1, 0.4);
}
