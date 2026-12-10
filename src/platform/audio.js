// @ts-check
// WebAudio sound effects (spec M9), synthesized in code: no audio files. Browser only. Nothing plays until the player has
// interacted with the page (browsers require it), and volume 0 or the sound setting off keeps everything silent.

/** @type {AudioContext|null} */
let ctx = null;
/** @type {() => {volume: number, sound: boolean}} */
let getSettings = () => ({ volume: 0.5, sound: true });

/** @param {() => {volume: number, sound: boolean}} fn */
export function configureAudio(fn) { getSettings = fn; }

/** @returns {AudioContext|null} */
function ac() {
  if (ctx) return ctx;
  const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { ctx = null; }
  return ctx;
}

/** The recipe for each sound: a list of tones and noise bursts. t = start offset (s), d = duration, f = Hz (to = end Hz). */
export const SOUNDS = {
  click: [{ w: 'square', f: 520, to: 380, d: 0.04, g: 0.25 }],
  step: [{ w: 'noise', d: 0.05, g: 0.18, lp: 700 }],
  hit: [{ w: 'noise', d: 0.09, g: 0.7, lp: 2200 }, { w: 'sine', f: 140, to: 50, d: 0.14, g: 0.8 }],
  block: [{ w: 'square', f: 900, to: 700, d: 0.07, g: 0.35 }, { w: 'noise', d: 0.04, g: 0.3, lp: 5000 }],
  parry: [{ w: 'triangle', f: 1200, to: 1200, d: 0.08, g: 0.5 }, { w: 'triangle', f: 1800, to: 1800, d: 0.14, g: 0.5, t: 0.07 }],
  guardBreak: [{ w: 'noise', d: 0.3, g: 0.7, lp: 1800 }, { w: 'sawtooth', f: 220, to: 60, d: 0.3, g: 0.5 }],
  knockdown: [{ w: 'sine', f: 110, to: 40, d: 0.25, g: 0.9 }, { w: 'noise', d: 0.12, g: 0.5, lp: 900 }],
  hazard: [{ w: 'noise', d: 0.35, g: 0.45, lp: 3000 }, { w: 'sawtooth', f: 300, to: 120, d: 0.25, g: 0.2 }],
  phase: [{ w: 'sawtooth', f: 90, to: 50, d: 0.6, g: 0.7 }],
  ko: [{ w: 'sawtooth', f: 400, to: 60, d: 0.6, g: 0.6 }, { w: 'noise', d: 0.2, g: 0.5, lp: 1200 }],
  win: [{ w: 'triangle', f: 520, d: 0.12, g: 0.5 }, { w: 'triangle', f: 660, d: 0.12, g: 0.5, t: 0.12 }, { w: 'triangle', f: 880, d: 0.3, g: 0.5, t: 0.24 }],
};

/** @param {keyof typeof SOUNDS} name */
export function playSfx(name) {
  const s = getSettings();
  if (!s.sound || s.volume <= 0) return;
  const c = ac();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const now = c.currentTime;
  const master = c.createGain();
  master.gain.value = s.volume * 0.6;
  master.connect(c.destination);
  for (const p of /** @type {any[]} */ (SOUNDS[name])) {
    const t0 = now + (p.t || 0);
    const g = c.createGain();
    g.gain.setValueAtTime(p.g, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + p.d);
    let src;
    if (p.w === 'noise') {
      const len = Math.max(1, Math.floor(c.sampleRate * p.d));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;   // audio only: never touches the game state or RNG
      src = c.createBufferSource();
      src.buffer = buf;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = p.lp || 2000;
      src.connect(lp); lp.connect(g);
    } else {
      src = c.createOscillator();
      src.type = p.w;
      src.frequency.setValueAtTime(p.f, t0);
      if (p.to) src.frequency.exponentialRampToValueAtTime(Math.max(1, p.to), t0 + p.d);
      src.connect(g);
    }
    g.connect(master);
    src.start(t0);
    src.stop(t0 + p.d + 0.02);
  }
}

/** Which sound a battle event makes, or null. @param {{type: string}} e @returns {keyof typeof SOUNDS|null} */
export function sfxForEvent(e) {
  switch (e.type) {
    case 'hit': case 'armor': return 'hit';
    case 'block': return 'block';
    case 'parry': return 'parry';
    case 'guardBreak': return 'guardBreak';
    case 'knockdown': case 'wallSplat': return 'knockdown';
    case 'hazard': return 'hazard';
    case 'phase': return 'phase';
    case 'ko': return 'ko';
    default: return null;
  }
}
