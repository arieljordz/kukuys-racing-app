// Pure race-planning logic. No React, no DOM.
//
// The winner is drawn uniformly at random when the race starts. Each racer then
// gets a pre-computed, always-forward path whose speed varies over time, so the
// race has surges and overtakes but ends exactly at the planned result when the
// timer runs out (t = 1).

const SEGMENTS = 10; // speed control points across the race
const MIN_SPEED = 0.45;
const MAX_SPEED = 1.55;

/** Uniform random number in [0, 1) using the crypto API when available. */
export function cryptoRandom() {
  if (globalThis.crypto?.getRandomValues) {
    const buf = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buf);
    return buf[0] / 2 ** 32;
  }
  return Math.random();
}

/** Small seeded PRNG (mulberry32), handy for deterministic tests. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rng, min, max) => min + rng() * (max - min);

/** Fisher–Yates shuffle returning a new array. */
export function shuffle(items, rng = cryptoRandom) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Builds one racer's path: speeds at SEGMENTS + 1 knots, linearly interpolated,
 * integrated into a piecewise-quadratic distance curve scaled to `finish`.
 */
function buildTrack(finish, rng) {
  const speeds = Array.from({ length: SEGMENTS + 1 }, () =>
    between(rng, MIN_SPEED, MAX_SPEED)
  );
  speeds[0] *= 0.6; // gentle launch off the line
  const dt = 1 / SEGMENTS;
  const cum = [0];
  for (let i = 0; i < SEGMENTS; i++) {
    cum.push(cum[i] + ((speeds[i] + speeds[i + 1]) / 2) * dt);
  }
  const scale = finish / cum[SEGMENTS];
  return { speeds, cum, scale, finish };
}

function trackPosition(track, t) {
  if (t <= 0) return 0;
  if (t >= 1) return track.finish;
  const dt = 1 / SEGMENTS;
  const i = Math.min(Math.floor(t / dt), SEGMENTS - 1);
  const u = t - i * dt;
  const s0 = track.speeds[i];
  const s1 = track.speeds[i + 1];
  const d = track.cum[i] + s0 * u + ((s1 - s0) / (2 * dt)) * u * u;
  return d * track.scale;
}

/**
 * Plans a race.
 * @param {Array<{id: string}>} players
 * @param {() => number} rng uniform [0,1) generator
 * @returns {{ winnerId, finishOrder: string[], finals: Record<string, number>, tracks }}
 */
export function createRacePlan(players, rng = cryptoRandom) {
  if (!players.length) throw new Error("Cannot plan a race with no players");

  const winnerIndex = Math.floor(rng() * players.length);
  const winner = players[winnerIndex];
  const others = shuffle(
    players.filter((_, i) => i !== winnerIndex),
    rng
  );

  // Close finish: runner-up just behind, the rest spread out behind them.
  const finals = { [winner.id]: 1 };
  let d = 1;
  others.forEach((p, i) => {
    d -= i === 0 ? between(rng, 0.006, 0.03) : between(rng, 0.004, 0.035);
    finals[p.id] = Math.max(d, 0.55);
  });

  const tracks = {};
  for (const p of players) tracks[p.id] = buildTrack(finals[p.id], rng);

  return {
    winnerId: winner.id,
    finishOrder: [winner.id, ...others.map((p) => p.id)],
    finals,
    tracks,
  };
}

/** Distance (0..1 of the track) of a racer at race progress t (0..1). */
export function positionAt(plan, id, t) {
  return trackPosition(plan.tracks[id], t);
}

/** Racer ids ordered by distance at progress t (leader first). */
export function standingsAt(plan, t) {
  if (t >= 1) return [...plan.finishOrder];
  return Object.keys(plan.tracks)
    .map((id) => [id, positionAt(plan, id, t)])
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}
