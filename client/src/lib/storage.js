// localStorage helpers. Keys stay compatible with the previous version.

const KEYS = { names: "playerNames", timer: "raceTimer", muted: "muted" };

export const MIN_DURATION = 5;
export const MAX_DURATION = 120;
export const DEFAULT_DURATION = 30;

export const clampDuration = (n) =>
  Math.min(MAX_DURATION, Math.max(MIN_DURATION, Math.round(n)));

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage full or blocked (private mode): keep working in memory.
  }
}

export function loadNames() {
  try {
    const parsed = JSON.parse(read(KEYS.names));
    return Array.isArray(parsed)
      ? parsed.filter((n) => typeof n === "string" && n.trim())
      : [];
  } catch {
    return [];
  }
}

export const saveNames = (names) => write(KEYS.names, JSON.stringify(names));

export function loadDuration() {
  const n = Number(read(KEYS.timer));
  return Number.isFinite(n) && n > 0 ? clampDuration(n) : DEFAULT_DURATION;
}

export const saveDuration = (sec) => write(KEYS.timer, String(sec));

export const loadMuted = () => read(KEYS.muted) === "true";

export const saveMuted = (muted) => write(KEYS.muted, String(muted));
