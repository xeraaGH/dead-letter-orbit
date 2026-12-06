// Small synth sounds for a postal ship: a scan that answers, a stamp
// that lands, an engine that complains. No audio files, all oscillators.

let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export function soundScan() { tone(880, 0.35, 'sine', 0.06, 1320); tone(1760, 0.2, 'sine', 0.03, null, 0.12); }
export function soundStamp() { tone(140, 0.18, 'triangle', 0.16, 70); tone(520, 0.12, 'square', 0.03, null, 0.02); }
export function soundForward() { tone(660, 0.14, 'triangle', 0.07); tone(990, 0.2, 'triangle', 0.07, null, 0.13); }
export function soundScrape() { tone(90, 0.25, 'sawtooth', 0.1, 55); }
export function soundDepot() { tone(440, 0.16, 'triangle', 0.07); tone(554, 0.16, 'triangle', 0.07, null, 0.14); tone(659, 0.3, 'triangle', 0.08, null, 0.28); }
export function soundWin() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.16)); }
