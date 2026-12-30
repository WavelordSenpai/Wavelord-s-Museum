/**
 * Zero-dependency Web Audio synthesizer for the Wave Museum interactive worlds.
 * Lazily unlocks AudioContext on the first user gesture.
 */

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 1.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

export function playLanternChime() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const freqs = [523.25, 783.99, 1046.5];
  freqs.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.992, now + 1.6);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05 / (i + 1), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.025);
    osc.stop(now + 1.9);
  });
}

// --- SPECTER DARK FOREST & HOUSE ---

export function playFootstep(onWood = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  if (onWood) {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(190 + Math.random() * 70, now);
    filter.Q.value = 3.2;
  } else {
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(360 + Math.random() * 140, now);
  }

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(onWood ? 0.095 : 0.065, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (onWood ? 0.14 : 0.11));

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.6, 0.16);

  if (onWood) {
    // Subtle hollow creak resonance on old floorboards
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92 + Math.random() * 20, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.035, now + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

export function playHeartbeat(intensity = 0.5) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const clamped = Math.max(0.1, Math.min(1, intensity));

  const thump = (offset: number, amp: number, freq: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + offset);
    osc.frequency.exponentialRampToValueAtTime(28, now + offset + 0.16);
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.linearRampToValueAtTime(amp * clamped, now + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.24);
  };

  thump(0, 0.24, 62);
  thump(0.21, 0.16, 54);
}

export function playWhisper() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 5.5;
  filter.frequency.setValueAtTime(950, now);
  filter.frequency.exponentialRampToValueAtTime(2400, now + 0.35);
  filter.frequency.exponentialRampToValueAtTime(680, now + 1.05);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.2, 1.2);
}

export function playDoorCreak() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(76, now);
  osc.frequency.linearRampToValueAtTime(104, now + 0.55);
  osc.frequency.exponentialRampToValueAtTime(48, now + 1.45);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 9;
  filter.frequency.setValueAtTime(340, now);
  filter.frequency.linearRampToValueAtTime(520, now + 0.5);
  filter.frequency.exponentialRampToValueAtTime(190, now + 1.45);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.075, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.55);
}

export function playPaperTear() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.8;
  f.frequency.setValueAtTime(1400, now);
  f.frequency.linearRampToValueAtTime(2900, now + 0.14);
  f.frequency.exponentialRampToValueAtTime(620, now + 0.42);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.16, now + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
  src.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  src.start(now, 0.05, 0.48);
}

export function playBlackoutScare(intensity = 0.6) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(52 + intensity * 18, now);
  osc.frequency.exponentialRampToValueAtTime(26, now + 0.55);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 190 + intensity * 260;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.14 * intensity, now + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
  osc.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.65);
}

// --- GUITAR HERO 4-LANE ROCK AUDIO ---

const LANE_ROOTS = [110.0, 130.81, 146.83, 164.81]; // A2, C3, D3, E3

export function playGuitarChord(laneIndex: number, perfect = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const root = LANE_ROOTS[Math.abs(laneIndex) % LANE_ROOTS.length];
  const freqs = [root, root * 1.498, root * 2];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(perfect ? 0.14 : 0.095, now + 0.012);
  master.gain.exponentialRampToValueAtTime(0.0001, now + (perfect ? 0.65 : 0.48));

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(perfect ? 2800 : 2100, now);
  filter.frequency.exponentialRampToValueAtTime(480, now + 0.55);

  filter.connect(master);
  master.connect(ctx.destination);

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * (1 + (idx - 1) * 0.0025), now);
    osc.connect(filter);
    osc.start(now);
    osc.stop(now + 0.72);
  });
}

export function playMissBuzz() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(92, now);
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.06, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playRockDrumBeat(step: number) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const sub = step % 8;

  // Kick on 0, 3, 4
  if (sub === 0 || sub === 3 || sub === 4) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // Snare on 2, 6
  if (sub === 2 || sub === 6) {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1850;
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.095, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 0.4, 0.13);
  }

  // Hi-hat on every eighth note
  {
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(sub % 2 === 0 ? 0.032 : 0.018, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 0.5, 0.06);
  }

  // Subtle pumping rock bassline on quarter beats
  if (sub % 2 === 0) {
    const bassSeq = [55, 55, 65.41, 73.42, 82.41, 73.42, 65.41, 61.74];
    const barIdx = Math.floor(step / 8) % bassSeq.length;
    const osc = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(bassSeq[barIdx], now);
    f.type = 'lowpass';
    f.frequency.value = 260;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }
}

export function playCrowdCheer() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(750, now);
  f.frequency.linearRampToValueAtTime(1250, now + 0.35);
  f.Q.value = 0.6;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.075, now + 0.14);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
  src.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  src.start(now, 0, 1.0);
}

// --- 2D SURF GAME ---

export function playSurfWhoosh(intensity = 0.6) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(300 + intensity * 420, now);
  filter.Q.value = 0.85;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.065 * intensity, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.4, 0.45);
}

export function playCollectPearl() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [659.25, 987.77, 1318.51];
  notes.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + idx * 0.045);
    g.gain.setValueAtTime(0.0001, now + idx * 0.045);
    g.gain.linearRampToValueAtTime(0.075, now + idx * 0.045 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + idx * 0.045);
    osc.stop(now + idx * 0.045 + 0.3);
  });
}

export function playWipeoutHit() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.18, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);
}

export function playSurfFinish() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + idx * 0.09);
    g.gain.setValueAtTime(0.0001, now + idx * 0.09);
    g.gain.linearRampToValueAtTime(0.09, now + idx * 0.09 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.9);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + idx * 0.09);
    osc.stop(now + idx * 0.09 + 0.95);
  });
}

// --- WING 2 & BOBA CORNFLAKES WORLD AUDIO ---

export function playSlurpBubble() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const base = 240 + Math.random() * 220;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(base, now);
  osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.075);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.08, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

export function playPawSlap() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(1600, now);
  f.Q.value = 1.1;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.28, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
  src.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  src.start(now, 0.02, 0.15);

  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
  og.gain.setValueAtTime(0.18, now);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

// D minor / Hijaz-inspired handpan scale
const HANDPAN_FREQS = [146.83, 220.0, 261.63, 293.66, 329.63, 349.23, 440.0, 523.25];

export function playHandpanNote(idx: number) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const f = HANDPAN_FREQS[Math.abs(idx) % HANDPAN_FREQS.length];
  [1, 2.0, 3.01].forEach((mult, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(f * mult, now);
    const amp = i === 0 ? 0.14 : i === 1 ? 0.045 : 0.018;
    const dur = i === 0 ? 2.1 : i === 1 ? 1.1 : 0.55;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(amp, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  });
}

export function playChiselStrike() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1800;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.14, now + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  src.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  src.start(now, Math.random() * 0.4, 0.1);

  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(880 + Math.random() * 280, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
  og.gain.setValueAtTime(0.045, now);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playStarLock(combo = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const f = 523.25 * Math.pow(1.06, Math.min(12, combo));
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f, now);
  osc.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.25);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.08, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.7);
}

export function playWaterRipple() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const base = 360 + Math.random() * 340;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(base, now);
  osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.2);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.055, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.9);
}

export function playChimeSoft(pitch = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const scale = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
  const f = scale[Math.abs(pitch) % scale.length];
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(f, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.055, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.45);
}

export function playSqueakPop(pitch = 1) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320 * pitch, now);
  osc.frequency.exponentialRampToValueAtTime(680 * pitch, now + 0.06);
  osc.frequency.exponentialRampToValueAtTime(280 * pitch, now + 0.14);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.09, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playBanishZap() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.18);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.09, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playKiCharge(level = 0.5) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(95 + level * 180, now);
  osc.frequency.linearRampToValueAtTime(120 + level * 220, now + 0.14);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 420 + level * 1200;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.075, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playKiBlast() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(64, now + 0.85);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(2400, now);
  f.frequency.exponentialRampToValueAtTime(220, now + 0.85);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.22, now + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
  osc.connect(f);
  f.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.95);
}

export function playCorrectRiddle() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [440, 554.37, 659.25].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.07);
    g.gain.setValueAtTime(0.0001, now + i * 0.07);
    g.gain.linearRampToValueAtTime(0.085, now + i * 0.07 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.45);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + i * 0.07);
    osc.stop(now + i * 0.07 + 0.48);
  });
}

export function playWrongBuzz() {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.22);
  g.gain.setValueAtTime(0.055, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.26);
}
