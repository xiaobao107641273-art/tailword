// Tailword's rules, as a pure state machine with no DOM in it: the browser shell ticks the
// clock and renders, the screenshot scenes drive the same machine with an autopilot, and a
// Node test can play whole games against it.
//
// The game in one breath: every word must start with the last letter of the word before it.
// Beat the shrinking clock to keep the chain alive; run out of time and you lose a spark.
// Three sparks gone, game over. Long words, rare letters and dangerous tails pay more.
import { continuationCount, findHint, isWord } from './dictionary.js';
import { pickRandom } from './random.js';
import { scoreWord } from './scoring.js';

export const SPARKS = 3;
export const HINTS = 3;
export const HINT_COST = 30;
export const WRONG_WORD_TIME_PENALTY = 2;

/** Friendly starter words: common, and ending on letters with plenty of continuations. */
export const START_WORDS = [
  'apple', 'banana', 'orange', 'garden', 'planet', 'summer', 'window', 'bridge',
  'market', 'silver', 'forest', 'yellow', 'picture', 'morning', 'kitchen', 'rainbow',
];

/** Seconds allowed for a move at this chain length: 20 at first, shrinking to a tense 8. */
export function timeForMove(chainLength) {
  return Math.max(8, 20 - chainLength * 0.6);
}

/** The shortest word accepted at this chain length: the bar rises as the chain grows. */
export function minWordLength(chainLength) {
  if (chainLength >= 16) return 5;
  if (chainLength >= 8) return 4;
  return 3;
}

/** A fresh game: one starter word on the table, a full clock, all sparks and hints. */
export function createGame(rng) {
  const startWord = pickRandom(rng, START_WORDS);
  return {
    rng,
    phase: 'playing', // 'playing' | 'over'
    currentWord: startWord,
    chain: [startWord],
    used: new Set([startWord]),
    score: 0,
    sparks: SPARKS,
    hintsLeft: HINTS,
    timeLeft: timeForMove(0),
    wordsPlayed: 0, // accepted words across the whole run, all chains together
    longestChain: 1, // the longest single chain of the run, in words
    bestWord: null, // { word, total } — the highest-scoring word of the run
    feedback: { kind: 'start', text: `Start from “${startWord}” — play a word beginning with ${startWord[startWord.length - 1].toUpperCase()}.` },
  };
}

/** The letter the next word must start with. */
export function tailLetter(state) {
  return state.currentWord[state.currentWord.length - 1];
}

/** Continuations the current tail still offers (drives the on-screen danger meter). */
export function tailOptions(state) {
  return continuationCount(tailLetter(state), state.used, minWordLength(state.chain.length - 1));
}

function dealFreshStart(state, why) {
  state.longestChain = Math.max(state.longestChain, state.chain.length);
  const word = pickRandom(state.rng, START_WORDS.filter((w) => !state.used.has(w)));
  state.currentWord = word;
  state.chain = [word];
  state.used.add(word);
  state.timeLeft = timeForMove(0);
  state.feedback = { kind: 'spark', text: `${why} A fresh start: “${word}” — play a word beginning with ${word[word.length - 1].toUpperCase()}.` };
}

/**
 * Try to play `rawWord`. Returns { ok } and updates state.feedback either way; a word that
 * breaks a rule costs time but never a spark, so experimenting is cheap and fair.
 */
export function submitWord(state, rawWord) {
  if (state.phase !== 'playing') return { ok: false, reason: 'over' };
  const word = String(rawWord).trim().toLowerCase();
  const needed = tailLetter(state);
  const reject = (reason, text) => {
    state.timeLeft = Math.max(0.1, state.timeLeft - WRONG_WORD_TIME_PENALTY);
    state.feedback = { kind: 'error', text };
    return { ok: false, reason };
  };
  if (!/^[a-z]+$/.test(word)) return reject('letters', 'Letters only — no spaces, digits or punctuation.');
  if (word[0] !== needed) return reject('start', `It must start with ${needed.toUpperCase()} — the tail of “${state.currentWord}”.`);
  if (word.length < minWordLength(state.chain.length - 1)) return reject('short', `Too short: from here, words need at least ${minWordLength(state.chain.length - 1)} letters.`);
  if (state.used.has(word)) return reject('repeat', `“${word}” is already in this chain — no repeats.`);
  if (!isWord(word)) return reject('unknown', `“${word}” is not in the dictionary of common words.`);

  state.used.add(word);
  state.chain.push(word);
  state.currentWord = word;
  state.wordsPlayed += 1;
  state.longestChain = Math.max(state.longestChain, state.chain.length);
  const scored = scoreWord(word, state.chain.length - 1, tailOptions(state));
  state.score += scored.total;
  if (!state.bestWord || scored.total > state.bestWord.total) state.bestWord = { word, total: scored.total };
  state.timeLeft = timeForMove(state.chain.length - 1);
  state.feedback = { kind: 'good', text: `“${word}” rides the tail!`, scored, word };
  return { ok: true, scored };
}

/** Spend points on a hint: a real continuation, chosen so its own tail is not a dead end. */
export function useHint(state) {
  if (state.phase !== 'playing' || state.hintsLeft <= 0) return null;
  const hint = findHint(tailLetter(state), state.used, minWordLength(state.chain.length - 1), state.rng);
  if (!hint) return null;
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.feedback = { kind: 'hint', text: `Hint (−${HINT_COST} pts): “${hint}” fits the tail.` };
  return hint;
}

/**
 * Advance the clock by `seconds`. When it runs out the player loses a spark and a fresh
 * starter word is dealt; losing the last spark ends the game. Returns what happened.
 */
export function tick(state, seconds) {
  if (state.phase !== 'playing') return 'idle';
  state.timeLeft -= seconds;
  if (state.timeLeft > 0) return 'ticking';
  state.sparks -= 1;
  if (state.sparks <= 0) {
    state.longestChain = Math.max(state.longestChain, state.chain.length);
    state.phase = 'over';
    state.timeLeft = 0;
    state.feedback = { kind: 'over', text: `Out of sparks! Your longest chain reached ${state.longestChain} words.` };
    return 'over';
  }
  dealFreshStart(state, `Time! The chain broke at ${state.chain.length} word${state.chain.length === 1 ? '' : 's'} — one spark lost.`);
  return 'spark';
}
