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

// ---- run-out past the finish line -----------------------------------------
//
// When the timer ends the winner is on the line. Everyone then keeps running
// for a short run-out and slows to a stop. All racers share one easing curve,
// and their end points keep the finish order, so nobody overtakes after the
// winner has crossed.

/** Ease-out used by the run-out: starts at full speed, ends at rest. */
export const runoutEase = (u) => {
  const c = Math.min(1, Math.max(0, u));
  return 1 - (1 - c) * (1 - c);
};

/** A racer's speed at the end of the race, in track lengths per second. */
function finalSpeed(plan, id, durationSec) {
  const track = plan.tracks[id];
  return (track.speeds[SEGMENTS] * track.scale) / durationSec;
}

/**
 * Plans where every racer comes to rest after the winner crosses.
 * Distances are in track lengths (the finish line is at 1).
 *
 * @param {object} plan from createRacePlan
 * @param {object} opts
 * @param {number} opts.durationSec race length, to turn speeds into per-second
 * @param {number} opts.runoutSec how long the run-out lasts
 * @param {number} opts.minOverrun how far past the line the winner must stop
 * @param {number} opts.maxOverrun the furthest the winner may go (room left)
 * @param {number} [opts.gap] smallest distance kept between consecutive racers
 * @returns {Record<string, number>} resting distance per racer id
 */
export function planRunout(
  plan,
  { durationSec, runoutSec, minOverrun, maxOverrun, gap = 0.004 }
) {
  // Ease-out starting at speed v covers v * T / 2 before stopping.
  const raw = (id) => (finalSpeed(plan, id, durationSec) * runoutSec) / 2;
  const winnerRaw = raw(plan.winnerId);
  const winnerExtra = Math.max(0, Math.min(Math.max(winnerRaw, minOverrun), maxOverrun));
  // Everyone is stretched by the same factor as the winner so the field moves alike.
  const k = winnerRaw > 0 ? winnerExtra / winnerRaw : 0;

  const ends = {};
  let prev = Infinity;
  for (const id of plan.finishOrder) {
    const from = plan.finals[id];
    const want = id === plan.winnerId ? from + winnerExtra : from + raw(id) * k;
    const end = Math.max(from, Math.min(want, prev - gap));
    ends[id] = end;
    prev = end;
  }
  return ends;
}

/** Distance of a racer at run-out progress u (0 = crossing, 1 = at rest). */
export function runoutPositionAt(plan, ends, id, u) {
  const from = plan.finals[id];
  return from + (ends[id] - from) * runoutEase(u);
}

/** Racer ids ordered by distance at progress t (leader first). */
export function standingsAt(plan, t) {
  if (t >= 1) return [...plan.finishOrder];
  return Object.keys(plan.tracks)
    .map((id) => [id, positionAt(plan, id, t)])
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}
