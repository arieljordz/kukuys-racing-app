// Pure race-planning logic. No React, no DOM.
//
// The winner is drawn uniformly at random when the race starts, and every
// racer's finishing spot is fixed then too. Each racer gets a pre-computed,
// always-forward path sampled on a fine grid:
//
//   - For the first PACK_UNTIL of the race the whole field runs as a bunched
//     pack. Everyone surges and drops back at random, so the order keeps
//     shuffling and anyone can lead, the eventual winner no more than chance.
//   - After that the planned gaps open up. The winner runs like one of the top
//     contenders until a decisive move that ends at a random moment in
//     LOCK_FROM..LOCK_TO, after which they lead for good (in WIRE_TO_WIRE of
//     races they lead from the start instead).
//   - At t = 1 (the timer runs out) everyone is exactly at their planned spot.

const STEPS = 600; // grid samples across the race
const PACK_UNTIL = 0.65; // the field stays bunched until here
const SURGE = 0.035; // how far a racer drifts ahead of / behind the pack
const SURGE_EVERY = 0.18; // race progress between surge changes
const SURGES_FADE = 0.8; // surges keep shuffling the order until here, then settle
const LAUNCH = 0.12; // surges fade in over the start
const SPREAD_EASE = 0.3; // share of the spread phase spent easing in
// The decisive move ends in LOCK_FROM..LOCK_TO, so it starts at 0.75 or later.
const LOCK_FROM = 0.81;
const LOCK_TO = 0.97;
const LOCK_RAMP = 0.06; // how long the winner's decisive move takes
const LEAD_MARGIN = 0.003; // how far ahead the winner stays once locked
const WIRE_TO_WIRE = 0.05;
const CONTENDERS = 3; // before the move, the winner runs like one of the top N others
const RUNNER_UP_GAP = [0.006, 0.03];
const FIELD_GAP = [0.004, 0.035];
const LAST_PLACE_MIN = 0.8; // nobody finishes further back than this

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
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smoothstep = (x) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};

/** Fisher–Yates shuffle returning a new array. */
export function shuffle(items, rng = cryptoRandom) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Finishing distances: winner on the line, the rest behind with random gaps. */
function planFinals(winnerId, others, rng) {
  const finals = { [winnerId]: 1 };
  if (!others.length) return finals;
  const runnerUp = 1 - between(rng, ...RUNNER_UP_GAP);
  finals[others[0].id] = runnerUp;
  const gaps = others.slice(1).map(() => between(rng, ...FIELD_GAP));
  const total = gaps.reduce((a, b) => a + b, 0);
  // Squeeze the gaps so last place still finishes at LAST_PLACE_MIN or better.
  const k = Math.min(1, (runnerUp - LAST_PLACE_MIN) / (total || 1));
  let d = runnerUp;
  others.slice(1).forEach((p, i) => {
    d -= gaps[i] * k;
    finals[p.id] = d;
  });
  return finals;
}

/** Shared pace of the pack: a gentle launch, then steady. 0 → 1 over the race. */
function packPace() {
  const pace = new Float64Array(STEPS + 1);
  let sum = 0;
  for (let k = 1; k <= STEPS; k++) {
    const t = (k - 0.5) / STEPS;
    sum += Math.min(1, 0.5 + t / 0.16);
    pace[k] = sum;
  }
  for (let k = 1; k <= STEPS; k++) pace[k] /= sum;
  return pace;
}

/** Smooth random drift in [-SURGE, SURGE]: random knots, cosine-blended. */
function surges(rng) {
  const knots = Array.from(
    { length: Math.ceil(1 / SURGE_EVERY) + 2 },
    () => between(rng, -SURGE, SURGE)
  );
  const phase = rng() * SURGE_EVERY; // so knots don't line up across racers
  return (t) => {
    const x = (t + phase) / SURGE_EVERY;
    const i = Math.floor(x);
    const u = (1 - Math.cos((x - i) * Math.PI)) / 2;
    return knots[i] + (knots[i + 1] - knots[i]) * u;
  };
}

/** Surge strength over the race: fades in at the start, out after the pack. */
function surgeWeight(t) {
  if (t < SURGES_FADE) return smoothstep(t / LAUNCH);
  return 1 - smoothstep((t - SURGES_FADE) / (1 - SURGES_FADE));
}

/** How much of the planned gap is open at t: 0 in the pack, 1 at the end. */
function spreadShare(t) {
  const u = clamp01((t - PACK_UNTIL) / (1 - PACK_UNTIL));
  const c = SPREAD_EASE;
  return u < c ? (u * u) / (2 * c) / (1 - c / 2) : (u - c / 2) / (1 - c / 2);
}

/** Running maximum, then capped at the finish: never backwards, ends on time. */
function forwardOnly(pos, finish) {
  let best = 0;
  for (let k = 0; k <= STEPS; k++) {
    best = Math.max(best, pos[k]);
    pos[k] = Math.min(best, finish);
  }
  pos[0] = 0;
  pos[STEPS] = finish;
  return pos;
}

/** The winner's index, uniformly at random. The first draw of every plan. */
export const pickWinnerIndex = (count, rng = cryptoRandom) =>
  Math.floor(rng() * count);

/**
 * Plans a race.
 * @param {Array<{id: string}>} players
 * @param {() => number} rng uniform [0,1) generator
 * @returns {{ winnerId, finishOrder: string[], finals: Record<string, number>, tracks, lockAt: number }}
 */
export function createRacePlan(players, rng = cryptoRandom) {
  if (!players.length) throw new Error("Cannot plan a race with no players");

  const winnerIndex = pickWinnerIndex(players.length, rng);
  const winner = players[winnerIndex];
  const others = shuffle(
    players.filter((_, i) => i !== winnerIndex),
    rng
  );
  const finals = planFinals(winner.id, others, rng);
  const pace = (packPace.cached ??= packPace());

  // `behind(t)`: how far the racer has dropped back from the pack by t.
  const raw = (behind) => {
    const drift = surges(rng);
    const pos = new Float64Array(STEPS + 1);
    for (let k = 0; k <= STEPS; k++) {
      const t = k / STEPS;
      pos[k] = pace[k] + surgeWeight(t) * drift(t) - behind(t);
    }
    return pos;
  };

  const tracks = {};
  const front = new Float64Array(STEPS + 1); // furthest of the others at each step
  for (const p of others) {
    const gap = 1 - finals[p.id];
    const pos = forwardOnly(raw((t) => spreadShare(t) * gap), finals[p.id]);
    tracks[p.id] = pos;
    for (let k = 0; k <= STEPS; k++) if (pos[k] > front[k]) front[k] = pos[k];
  }

  // Until their decisive move the winner runs like one of the top contenders
  // (dropping back as one of them would), so the lead stays open. From the
  // move on they are pulled clear of whoever is in front and close on the line.
  const wireToWire = rng() < WIRE_TO_WIRE;
  const lockAt = wireToWire ? 0 : between(rng, LOCK_FROM, LOCK_TO);
  const moveFrom = lockAt - LOCK_RAMP;
  const decoy = others.length
    ? 1 - finals[others[Math.floor(rng() * Math.min(CONTENDERS, others.length))].id]
    : 0;
  const own = raw((t) =>
    wireToWire ? 0 : spreadShare(t) * decoy * (1 - smoothstep((t - moveFrom) / (1 - moveFrom)))
  );
  for (let k = 1; k <= STEPS; k++) {
    const t = k / STEPS;
    const pull = wireToWire ? 1 : smoothstep((t - moveFrom) / LOCK_RAMP);
    if (pull <= 0) continue;
    const margin = LEAD_MARGIN * smoothstep(t / LAUNCH);
    own[k] += Math.max(0, front[k] + margin - own[k]) * pull;
  }
  tracks[winner.id] = forwardOnly(own, 1);

  return {
    winnerId: winner.id,
    finishOrder: [winner.id, ...others.map((p) => p.id)],
    finals,
    tracks,
    lockAt,
  };
}

/** Distance (0..1 of the track) of a racer at race progress t (0..1). */
export function positionAt(plan, id, t) {
  const pos = plan.tracks[id];
  if (t <= 0) return 0;
  if (t >= 1) return pos[STEPS];
  const x = t * STEPS;
  const k = Math.floor(x);
  return pos[k] + (pos[k + 1] - pos[k]) * (x - k);
}

/** Where the pack's shared pace is at progress t (0..1 of the track). */
export function packPositionAt(t) {
  const pace = (packPace.cached ??= packPace());
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const x = t * STEPS;
  const k = Math.floor(x);
  return pace[k] + (pace[k + 1] - pace[k]) * (x - k);
}

/** The pack's pace at the end of the race, in track lengths per unit of t. */
export function packFinalSpeed() {
  const pace = (packPace.cached ??= packPace());
  return (pace[STEPS] - pace[STEPS - 1]) * STEPS;
}

const SPEED_WINDOW = 3; // grid steps either side, to smooth speed readings

/**
 * A racer's speed at progress t relative to the pack's normal pace there:
 * 1 is running with the pack, 1.5 is half as fast again, 0 is standing still.
 */
export function speedRatioAt(plan, id, t) {
  const pos = plan.tracks[id];
  const pace = (packPace.cached ??= packPace());
  const k = Math.round(clamp01(t) * STEPS);
  const a = Math.max(0, k - SPEED_WINDOW);
  const b = Math.min(STEPS, k + SPEED_WINDOW);
  const packMoved = pace[b] - pace[a];
  return packMoved > 0 ? (pos[b] - pos[a]) / packMoved : 0;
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

/**
 * A racer's speed over the last stretch of the race, in track lengths per
 * second. Averaged over a short window so a brief stall doesn't read as zero.
 */
function finalSpeed(plan, id, durationSec) {
  const pos = plan.tracks[id];
  const window = Math.round(STEPS * 0.05);
  const perT = (pos[STEPS] - pos[STEPS - window]) / (window / STEPS);
  return perT / durationSec;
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
