import { describe, expect, it } from "vitest";
import { faceFor } from "./faces";
import { toPlayers } from "./players";

describe("faces", () => {
  it("gives the same name the same face every time, ignoring case and spaces", () => {
    expect(faceFor("Maria Clara")).toEqual(faceFor("  maria clara "));
  });

  it("gives duplicate names different faces", () => {
    const [a, b] = toPlayers(["Ben", "Ben"]);
    expect(a.face).not.toEqual(b.face);
  });

  it("varies faces across a crowd", () => {
    const faces = toPlayers(Array.from({ length: 30 }, (_, i) => `Racer ${i}`)).map(
      (p) => JSON.stringify(p.face)
    );
    expect(new Set(faces).size).toBeGreaterThan(20);
  });
});
