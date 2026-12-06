// Scoring: every word earns the value of its letters, a bonus for length, a growing chain
// bonus the longer the chain runs, and a danger bonus for ending on a tail letter that
// leaves few continuations — risky words pay more, and the player sees the full breakdown.

/** Letter values, in the spirit of classic tile games: common letters 1, rare letters up to 10. */
export const LETTER_VALUES = {
  a: 1, b: 3, c: 3, d: 2, e: 1, f: 4, g: 2, h: 4, i: 1, j: 8, k: 5, l: 1, m: 3,
  n: 1, o: 1, p: 3, q: 10, r: 1, s: 1, t: 1, u: 1, v: 4, w: 4, x: 8, y: 4, z: 10,
};

/** A tail letter offering fewer continuations than this counts as a dangerous tail. */
export const DANGER_TAIL_LIMIT = 12;
/** Flat points for playing a word with a dangerous tail. */
export const DANGER_BONUS = 15;

/** The chain multiplier for a chain of this length: +10% a link, capped at double. */
export function chainMultiplier(chainLength) {
  return Math.min(2, 1 + chainLength * 0.1);
}

/**
 * Score one accepted word. `chainLength` is the chain after this word joins it, and
 * `tailOptions` is how many continuations the word's last letter still offers.
 * Returns the total and the parts, so the game can show the player exactly what they earned.
 */
export function scoreWord(word, chainLength, tailOptions) {
  const letters = [...word].reduce((sum, ch) => sum + (LETTER_VALUES[ch] ?? 0), 0);
  const lengthBonus = word.length >= 6 ? (word.length - 5) * 3 : 0;
  const danger = tailOptions < DANGER_TAIL_LIMIT ? DANGER_BONUS : 0;
  const multiplier = chainMultiplier(chainLength);
  const total = Math.round((letters + lengthBonus + danger) * multiplier);
  return { letters, lengthBonus, danger, multiplier, total };
}

/** A short human label for a scored word, used in the feedback line. */
export function describeScore(word, scored) {
  const parts = [`${scored.total} pts`];
  if (scored.danger > 0) parts.push('danger-tail bonus!');
  if (scored.lengthBonus > 0) parts.push('long-word bonus');
  if (scored.multiplier > 1) parts.push(`chain ×${scored.multiplier.toFixed(1)}`);
  return parts.join(' · ');
}
