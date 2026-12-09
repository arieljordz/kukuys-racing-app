// Sound effects. Music and applause are local files; beeps and quacks are
// synthesised with Web Audio so nothing is loaded from other sites.

const QUACK_GAP_MS = 650;

let ctx = null;
let muted = false;
let music = null;
let applause = null;
let lastQuack = 0;

function media() {
  if (!music && typeof Audio !== "undefined") {
    music = new Audio("/audio/silly-chicken.mp3");
    music.loop = true;
    music.volume = 0.45;
    music.preload = "auto";
    applause = new Audio("/audio/applause-cheer.mp3");
    applause.preload = "auto";
    music.muted = applause.muted = muted;
  }
}

const play = (el) => el?.play().catch(() => {});

function tone({ from, to = from, duration, type = "square", gain = 0.12, filter }) {
  if (muted || !ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + duration);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  let node = osc;
  if (filter) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = filter;
    osc.connect(lp);
    node = lp;
  }
  node.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sound = {
  /** Call from a user gesture (click) so browsers allow audio. */
  unlock() {
    media();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx?.state === "suspended") ctx.resume();
  },

  setMuted(value) {
    muted = value;
    if (music) music.muted = applause.muted = value;
  },

  countdown(step) {
    if (step === "GO") tone({ from: 880, to: 1320, duration: 0.35, gain: 0.14 });
    else tone({ from: 520, duration: 0.15, gain: 0.12 });
  },

  quack() {
    const now = performance.now();
    if (now - lastQuack < QUACK_GAP_MS) return;
    lastQuack = now;
    tone({ from: 620, to: 330, duration: 0.14, type: "sawtooth", gain: 0.09, filter: 1400 });
  },

  playMusic() {
    media();
    play(music);
  },

  pauseMusic() {
    music?.pause();
  },

  stopMusic() {
    if (!music) return;
    music.pause();
    music.currentTime = 0;
  },

  applause() {
    media();
    applause.currentTime = 0;
    play(applause);
  },

  stopApplause() {
    if (!applause) return;
    applause.pause();
    applause.currentTime = 0;
  },
};
