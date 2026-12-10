// Sound. Music and applause are local files; every effect (start beeps,
// overtake whoosh, footsteps, finish fanfare) is synthesised with Web Audio,
// so nothing is loaded from other sites.

const WHOOSH_GAP_MS = 1200;
const FINAL_STRETCH_RATE = 1.15;
const APPLAUSE_DELAY_MS = 900;

let ctx = null;
let master = null;
let noise = null;
let muted = false;
let music = null;
let applause = null;
let applauseTimer = 0;
let lastWhoosh = 0;
let stepCount = 0;
let lastStep = 0;
const STEP_GAP_MS = 110; // at most ~9 footsteps a second

function media() {
  if (!music && typeof Audio !== "undefined") {
    music = new Audio("/audio/silly-chicken.mp3");
    music.loop = true;
    music.volume = 0.42;
    music.preload = "auto";
    applause = new Audio("/audio/applause-cheer.mp3");
    applause.preload = "auto";
    music.muted = applause.muted = muted;
  }
}

const play = (el) => el?.play().catch(() => {});

/** One second of white noise, reused for whoosh and footsteps. */
function noiseBuffer() {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noise;
}

const ready = () => !muted && ctx && ctx.state === "running";

/** Gain envelope: quick attack, exponential release. */
function envelope(at, peak, attack, release) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + release);
  g.connect(master);
  return g;
}

function tone(freq, at, { type = "square", peak = 0.1, attack = 0.01, release = 0.15, to } = {}) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + attack + release);
  osc.connect(envelope(at, peak, attack, release));
  osc.start(at);
  osc.stop(at + attack + release + 0.05);
}

function noiseBurst(at, { peak, attack, release, filter, from, to, q = 1 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  if (to) f.frequency.exponentialRampToValueAtTime(to, at + attack + release);
  src.connect(f).connect(envelope(at, peak, attack, release));
  src.start(at, Math.random() * 0.5);
  src.stop(at + attack + release + 0.05);
}

export const sound = {
  /** Call from a user gesture (click) so browsers allow audio. */
  unlock() {
    media();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx?.state === "suspended") ctx.resume();
  },

  setMuted(value) {
    muted = value;
    if (music) music.muted = applause.muted = value;
  },

  /** Race-start lights: three low beeps, then one high. */
  countdown(step) {
    if (!ready()) return;
    const at = ctx.currentTime;
    if (step === "GO") {
      tone(880, at, { peak: 0.13, release: 0.5 });
      tone(1320, at, { type: "triangle", peak: 0.06, release: 0.5 });
    } else {
      tone(440, at, { peak: 0.12, release: 0.22 });
    }
  },

  /** Air rush when the lead changes. */
  whoosh() {
    if (!ready()) return;
    const now = performance.now();
    if (now - lastWhoosh < WHOOSH_GAP_MS) return;
    lastWhoosh = now;
    noiseBurst(ctx.currentTime, {
      peak: 0.16,
      attack: 0.08,
      release: 0.28,
      filter: "bandpass",
      from: 350,
      to: 2600,
      q: 1.4,
    });
  },

  /** Quiet footfall following the leader's pace; `level` fades it (0..1). */
  footstep(level = 1) {
    if (!ready() || level < 0.05) return;
    const now = performance.now();
    if (now - lastStep < STEP_GAP_MS) return;
    lastStep = now;
    stepCount++;
    noiseBurst(ctx.currentTime, {
      peak: 0.05 * Math.min(1, level),
      attack: 0.004,
      release: 0.05,
      filter: "lowpass",
      from: stepCount % 2 ? 900 : 700,
    });
  },

  playMusic() {
    media();
    play(music);
  },

  /** Final seconds: speed the music up a little for tension. */
  speedUpMusic() {
    if (music) music.playbackRate = FINAL_STRETCH_RATE;
  },

  pauseMusic() {
    music?.pause();
  },

  stopMusic() {
    if (!music) return;
    music.pause();
    music.currentTime = 0;
    music.playbackRate = 1;
  },

  /** Short fanfare at the finish, then the applause track. */
  finish() {
    media();
    if (ready()) {
      const at = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5 E5 G5
      notes.forEach((f, i) =>
        tone(f, at + i * 0.11, { peak: 0.1, release: 0.14 })
      );
      // Held C major chord.
      [523.25, 659.25, 783.99, 1046.5].forEach((f) =>
        tone(f, at + 0.36, { type: "triangle", peak: 0.07, attack: 0.02, release: 0.7 })
      );
      tone(1046.5, at + 0.36, { peak: 0.06, release: 0.55 });
    }
    clearTimeout(applauseTimer);
    applauseTimer = setTimeout(() => {
      applause.currentTime = 0;
      play(applause);
    }, APPLAUSE_DELAY_MS);
  },

  stopApplause() {
    clearTimeout(applauseTimer);
    if (!applause) return;
    applause.pause();
    applause.currentTime = 0;
  },
};
