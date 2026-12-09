// Turning saved names into racers.

import { faceFor } from "./faces";

export const PALETTE = [
  "#ff4d6d",
  "#ffb703",
  "#06d6a0",
  "#3a86ff",
  "#8338ec",
  "#fb5607",
  "#ff006e",
  "#2ec4b6",
  "#118ab2",
  "#e76f51",
];

export const MAX_RECOMMENDED_PLAYERS = 50;

export function parseNames(text) {
  return text
    .split("\n")
    .map((n) => n.trim())
    .filter(Boolean);
}

export function toPlayers(names) {
  const seen = new Map();
  return names.map((name, i) => {
    const key = name.trim().toLowerCase();
    const occurrence = seen.get(key) ?? 0;
    seen.set(key, occurrence + 1);
    return {
      id: `p${i}`,
      name,
      color: PALETTE[i % PALETTE.length],
      face: faceFor(name, occurrence),
    };
  });
}
