// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a seeded game with a simple autopilot (it plays a hint-quality continuation, never a
// dead end when one exists), so every frame is a game that could really happen, and the
// same seed always stages the same frame.
import { createGame, submitWord, tick, tailLetter } from './game.js';
import { findHint } from './dictionary.js';
import { minWordLength } from './game.js';

function autopilotWord(state) {
  return findHint(tailLetter(state), state.used, minWordLength(state.chain.length - 1), state.rng);
}

function playMoves(state, moves) {
  for (let i = 0; i < moves; i += 1) {
    const word = autopilotWord(state);
    if (!word) break;
    submitWord(state, word);
  }
}

/**
 * Build the state a named scene shows:
 * - start: a fresh game, untouched (the title screen is drawn over it).
 * - play: a chain of seven words in full flow, the clock partly run down.
 * - end: a long chain that ran out of sparks — the game-over state.
 * Any other name stages start.
 */
export function stageShot(name, rng) {
  const state = createGame(rng);
  if (name === 'play') {
    playMoves(state, 6);
    state.timeLeft = state.timeLeft * 0.55;
    return state;
  }
  if (name === 'end') {
    playMoves(state, 11);
    // Burn the remaining sparks the honest way: let the clock run out, three times.
    for (let i = 0; i < 3 && state.phase === 'playing'; i += 1) tick(state, state.timeLeft + 1);
    return state;
  }
  return state;
}
