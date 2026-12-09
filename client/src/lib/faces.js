// Face traits for the side-profile smileys, picked from a player's name so
// the same name always gets the same face.

export const HAIR_STYLES = ["bald", "buzz", "spiky", "curly", "swoop", "ponytail"];
export const HAIR_COLORS = ["#3b2a20", "#1d1b3a", "#8a4b20", "#c2452d", "#5a5a6e", "#f4f1e8"];
export const HEADWEAR = ["none", "none", "cap", "headband", "none"];
export const EXTRAS = ["none", "none", "glasses", "sunglasses", "freckles", "none"];

/** FNV-1a 32-bit hash. */
export function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Traits for a name. `occurrence` (0 for the first player with this name,
 * 1 for the second, …) gives duplicate names different faces.
 */
export function faceFor(name, occurrence = 0) {
  const key = name.trim().toLowerCase();
  const h = hash(occurrence ? `${key}#${occurrence}` : key);
  return {
    hair: HAIR_STYLES[h % HAIR_STYLES.length],
    hairColor: HAIR_COLORS[(h >>> 4) % HAIR_COLORS.length],
    headwear: HEADWEAR[(h >>> 8) % HEADWEAR.length],
    extra: EXTRAS[(h >>> 12) % EXTRAS.length],
  };
}
