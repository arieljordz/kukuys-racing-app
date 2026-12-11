import { describe, expect, it } from "vitest";
import {
  createRacePlan,
  pickWinnerIndex,
  planRunout,
  positionAt,
  runoutPositionAt,
  seededRandom,
  shuffle,
  speedRatioAt,
  standingsAt,
} from "./raceEngine";

const makePlayers = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}` }));

describe("createRacePlan", () => {
  it("draws winners uniformly at random", () => {
    const n = 12;
    const rng = seededRandom(42);
    const counts = Array(n).fill(0);
    const runs = 24000;
    for (let i = 0; i < runs; i++) counts[pickWinnerIndex(n, rng)]++;

    const expected = runs / n;
    // Chi-square with 11 degrees of freedom; 31.26 is the p = 0.001 critical value.
    const chi = counts.reduce((sum, c) => sum + (c - expected) ** 2 / expected, 0);
    expect(chi).toBeLessThan(31.26);
  });

  it("uses that draw to pick the plan's winner", () => {
    const players = makePlayers(9);
    for (let seed = 1; seed <= 30; seed++) {
      const index = pickWinnerIndex(players.length, seededRandom(seed));
      expect(createRacePlan(players, seededRandom(seed)).winnerId).toBe(players[index].id);
    }
  });

  it("puts the winner exactly on the line at the end and everyone else behind", () => {
    const players = makePlayers(20);
    for (let seed = 1; seed <= 50; seed++) {
      const plan = createRacePlan(players, seededRandom(seed));
      expect(positionAt(plan, plan.winnerId, 1)).toBe(1);
      for (const p of players) {
        expect(positionAt(plan, p.id, 0)).toBe(0);
        if (p.id !== plan.winnerId) expect(positionAt(plan, p.id, 1)).toBeLessThan(1);
      }
    }
  });

  it("reaches every racer's planned final position continuously", () => {
    const plan = createRacePlan(makePlayers(8), seededRandom(7));
    for (const id of Object.keys(plan.tracks)) {
      expect(positionAt(plan, id, 0.999999)).toBeCloseTo(plan.finals[id], 4);
      expect(positionAt(plan, id, 1)).toBe(plan.finals[id]);
    }
  });

  it("never moves a racer backwards", () => {
    const plan = createRacePlan(makePlayers(15), seededRandom(99));
    for (const id of Object.keys(plan.tracks)) {
      let prev = 0;
      for (let t = 0; t <= 1; t += 0.001) {
        const p = positionAt(plan, id, t);
        expect(p).toBeGreaterThanOrEqual(prev - 1e-12);
        prev = p;
      }
    }
  });

  it("final standings match the finish order", () => {
    const plan = createRacePlan(makePlayers(10), seededRandom(3));
    expect(standingsAt(plan, 1)).toEqual(plan.finishOrder);
    expect(standingsAt(plan, 0.9999)).toEqual(plan.finishOrder);
    expect(plan.finishOrder[0]).toBe(plan.winnerId);
  });

  it("handles a single player and a crowd of 50", () => {
    const solo = createRacePlan(makePlayers(1), seededRandom(1));
    expect(solo.winnerId).toBe("p0");
    const crowd = createRacePlan(makePlayers(50), seededRandom(1));
    expect(crowd.finishOrder).toHaveLength(50);
    expect(new Set(crowd.finishOrder).size).toBe(50);
  });

  it("rejects an empty race", () => {
    expect(() => createRacePlan([])).toThrow();
  });
});

describe("race pacing", () => {
  // One shared batch of seeded races for the statistical checks.
  const players = makePlayers(10);
  const rng = seededRandom(2024);
  const plans = Array.from({ length: 1200 }, () => createRacePlan(players, rng));
  const leads = (plan, t) => standingsAt(plan, t)[0] === plan.winnerId;
  const share = (pred) => plans.filter(pred).length / plans.length;

  it("lets the winner lead early only about as often as chance", () => {
    // Chance is 1 in 10, plus the ~5% of wire-to-wire wins.
    for (const t of [0.15, 0.3, 0.5]) {
      const p = share((plan) => leads(plan, t));
      expect(p).toBeGreaterThan(0.08);
      expect(p).toBeLessThan(0.2);
    }
  });

  it("has a wire-to-wire winner in about 5% of races", () => {
    const wire = plans.filter((plan) => plan.lockAt === 0);
    expect(wire.length / plans.length).toBeGreaterThan(0.03);
    expect(wire.length / plans.length).toBeLessThan(0.07);
    for (const plan of wire) {
      for (let t = 0.06; t < 1; t += 0.02) expect(leads(plan, t)).toBe(true);
    }
  });

  it("otherwise has the winner take the lead for good between 75% and 97%", () => {
    for (const plan of plans.filter((p) => p.lockAt > 0)) {
      expect(plan.lockAt).toBeGreaterThanOrEqual(0.81);
      expect(plan.lockAt).toBeLessThanOrEqual(0.97);
      for (let t = plan.lockAt; t < 1; t += 0.005) expect(leads(plan, t)).toBe(true);
    }
    // ...and is usually not already in front before the move starts.
    expect(share((plan) => plan.lockAt > 0 && leads(plan, plan.lockAt - 0.07))).toBeLessThan(0.35);
  });

  it("keeps the whole field within 10% of the track until 65% of the race", () => {
    for (const plan of plans.slice(0, 300)) {
      for (let t = 0; t <= 0.65; t += 0.01) {
        const pos = players.map((p) => positionAt(plan, p.id, t));
        expect(Math.max(...pos) - Math.min(...pos)).toBeLessThanOrEqual(0.1);
      }
    }
  });

  it("reads speed relative to the pack: about 1 on average, never negative", () => {
    let sum = 0;
    let count = 0;
    for (const plan of plans.slice(0, 200)) {
      for (const p of players) {
        for (let t = 0.2; t <= 0.6; t += 0.02) {
          const r = speedRatioAt(plan, p.id, t);
          expect(r).toBeGreaterThanOrEqual(0);
          sum += r;
          count++;
        }
      }
    }
    expect(sum / count).toBeGreaterThan(0.95);
    expect(sum / count).toBeLessThan(1.05);
  });

  it("shows the winner's decisive move as a burst of speed", () => {
    const moves = plans.filter((p) => p.lockAt > 0).slice(0, 200);
    const fast = moves.filter((plan) => {
      let best = 0;
      for (let t = plan.lockAt - 0.06; t <= plan.lockAt; t += 0.005) {
        best = Math.max(best, speedRatioAt(plan, plan.winnerId, t));
      }
      return best > 1.2;
    });
    expect(fast.length / moves.length).toBeGreaterThan(0.5);
  });

  it("never finishes anyone behind 80% of the track, even in a crowd", () => {
    for (let seed = 1; seed <= 40; seed++) {
      const plan = createRacePlan(makePlayers(50), seededRandom(seed));
      for (const id of plan.finishOrder) expect(plan.finals[id]).toBeGreaterThanOrEqual(0.8 - 1e-12);
    }
  });
});

describe("planRunout", () => {
  const opts = { durationSec: 30, runoutSec: 1.3, minOverrun: 0.1, maxOverrun: 0.15 };

  it("carries the winner past the line, within the room left", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const plan = createRacePlan(makePlayers(12), seededRandom(seed));
      for (const durationSec of [5, 30, 120]) {
        const ends = planRunout(plan, { ...opts, durationSec });
        expect(ends[plan.winnerId]).toBeGreaterThanOrEqual(1 + opts.minOverrun - 1e-12);
        expect(ends[plan.winnerId]).toBeLessThanOrEqual(1 + opts.maxOverrun + 1e-12);
      }
    }
  });

  it("keeps the finish order the whole way and never moves anyone back", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const plan = createRacePlan(makePlayers(20), seededRandom(seed));
      for (const durationSec of [5, 30, 120]) {
        const ends = planRunout(plan, { ...opts, durationSec });
        for (let u = 0; u <= 1.0001; u += 0.05) {
          const pos = plan.finishOrder.map((id) => runoutPositionAt(plan, ends, id, u));
          for (let i = 1; i < pos.length; i++) {
            expect(pos[i]).toBeLessThanOrEqual(pos[i - 1]);
          }
          plan.finishOrder.forEach((id, i) =>
            expect(pos[i]).toBeGreaterThanOrEqual(plan.finals[id])
          );
        }
      }
    }
  });

  it("starts where the race ended and stops at the planned end", () => {
    const plan = createRacePlan(makePlayers(6), seededRandom(11));
    const ends = planRunout(plan, opts);
    for (const id of plan.finishOrder) {
      expect(runoutPositionAt(plan, ends, id, 0)).toBe(plan.finals[id]);
      expect(runoutPositionAt(plan, ends, id, 1)).toBeCloseTo(ends[id], 12);
      expect(runoutPositionAt(plan, ends, id, 2)).toBeCloseTo(ends[id], 12);
    }
  });

  it("stays on the line when there is no room past it", () => {
    const plan = createRacePlan(makePlayers(4), seededRandom(2));
    const ends = planRunout(plan, { ...opts, maxOverrun: 0 });
    expect(ends[plan.winnerId]).toBe(1);
  });
});

describe("shuffle", () => {
  it("keeps every item", () => {
    const items = [1, 2, 3, 4, 5, 6];
    expect(shuffle(items, seededRandom(5)).sort()).toEqual(items);
  });
});
