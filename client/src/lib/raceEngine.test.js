import { describe, expect, it } from "vitest";
import {
  createRacePlan,
  planRunout,
  positionAt,
  runoutPositionAt,
  seededRandom,
  shuffle,
  standingsAt,
} from "./raceEngine";

const makePlayers = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}` }));

describe("createRacePlan", () => {
  it("draws winners uniformly at random", () => {
    const players = makePlayers(12);
    const rng = seededRandom(42);
    const counts = Object.fromEntries(players.map((p) => [p.id, 0]));
    const runs = 24000;
    for (let i = 0; i < runs; i++) counts[createRacePlan(players, rng).winnerId]++;

    const expected = runs / players.length;
    // Chi-square with 11 degrees of freedom; 31.26 is the p = 0.001 critical value.
    const chi = Object.values(counts).reduce(
      (sum, c) => sum + (c - expected) ** 2 / expected,
      0
    );
    expect(chi).toBeLessThan(31.26);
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
