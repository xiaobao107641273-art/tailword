// The dictionary: 5,459 common English words (from a public-domain frequency list), indexed
// by first letter so the game can validate a word, count how many continuations a tail
// letter still offers, and find a hint word — all instantly, with no network.
import { WORDS } from './words.min.js';

const wordSet = new Set(WORDS.split(','));
const wordsByFirstLetter = new Map();

for (const word of wordSet) {
  const letter = word[0];
  if (!wordsByFirstLetter.has(letter)) wordsByFirstLetter.set(letter, []);
  wordsByFirstLetter.get(letter).push(word);
}
for (const list of wordsByFirstLetter.values()) list.sort();

/** True when `word` (already lower-cased) is in the dictionary. */
export function isWord(word) {
  return wordSet.has(word);
}

/** Every unused dictionary word that starts with `letter` and is at least `minLength` long. */
export function continuations(letter, used, minLength) {
  const list = wordsByFirstLetter.get(letter) ?? [];
  return list.filter((word) => word.length >= minLength && !used.has(word));
}

/** How many continuations a tail letter still offers: the danger meter for a word's tail. */
export function continuationCount(letter, used, minLength) {
  return continuations(letter, used, minLength).length;
}

/**
 * A hint: a random continuation, preferring one whose own tail is not a dead end, so a hint
 * never spends the player's points to strand them.
 */
export function findHint(letter, used, minLength, rng) {
  const options = continuations(letter, used, minLength);
  if (options.length === 0) return null;
  const safe = options.filter((word) => continuationCount(word[word.length - 1], used, minLength) >= 4);
  const pool = safe.length > 0 ? safe : options;
  return pool[Math.floor(rng() * pool.length)];
}
