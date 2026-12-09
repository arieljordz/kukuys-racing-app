// Turning saved names into racers.

export const AVATARS = [
  "abat",
  "armel",
  "bossku",
  "etet",
  "gabbi",
  "jau",
  "jing",
  "jwl",
  "karl",
  "kokz",
  "palos",
  "yowe",
];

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

export function initialsOf(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] || "?").slice(0, 2).toUpperCase();
}

export function avatarFor(name) {
  const key = name.toLowerCase().replace(/\s/g, "");
  return AVATARS.includes(key) ? `/avatars/${key}.png` : null;
}

export function toPlayers(names) {
  return names.map((name, i) => ({
    id: `p${i}`,
    name,
    color: PALETTE[i % PALETTE.length],
    avatar: avatarFor(name),
    initials: initialsOf(name),
  }));
}
