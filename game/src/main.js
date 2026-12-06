// Boot and the one loop: the title screen leads into a run, the run's clock ticks in real
// time, and every accepted or rejected word re-renders the play screen with its feedback.
//
// ?seed=N fixes the starter words and hints, so a game can be shared or replayed.
// ?shot=start|play|end (with &seed=N) stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createGame, submitWord, tick, useHint } from './game.js';
import { renderOver, renderPlay, renderTitle, updateTimer } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'tailword-best';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const root = document.getElementById('app');
const status = document.getElementById('status');
const rng = createRandom(seed);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function announce(message) {
  if (status) status.textContent = message;
}

function runShot(name) {
  const state = stageShot(name, rng);
  let screen;
  if (name === 'play') screen = renderPlay(root, state, { onSubmit: () => {}, onHint: () => {} });
  else if (name === 'end') renderOver(root, state, { best: state.score, isBest: false, onRestart: () => {} });
  else renderTitle(root, { best: 0, onStart: () => {} });
  if (screen?.bar) updateTimer(root, state);
  let painted = 0;
  function paint() {
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let state = null;
  let raf = 0;
  let last = 0;

  function showTitle() {
    cancelAnimationFrame(raf);
    renderTitle(root, { best, onStart: startRun });
    announce('Tailword. Press Start the chain to play.');
  }

  function startRun() {
    state = createGame(rng);
    drawPlay();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    announce('The chain is live. Type a word that starts with the tail letter.');
  }

  function drawPlay(restoreText = '') {
    const view = renderPlay(root, state, { onSubmit: handleSubmit, onHint: handleHint });
    if (restoreText) view.input.value = restoreText;
    updateTimer(root, state);
  }

  function handleSubmit(text) {
    const result = submitWord(state, text);
    if (result.ok) {
      drawPlay();
      announce(state.feedback.text);
    } else {
      drawPlay(text);
      announce(state.feedback.text);
    }
  }

  function handleHint() {
    const hint = useHint(state);
    drawPlay(hint ?? '');
    announce(state.feedback.text);
  }

  function endRun() {
    cancelAnimationFrame(raf);
    const isBest = state.score > best;
    if (isBest) {
      best = state.score;
      saveBest(best);
    }
    renderOver(root, state, { best, isBest, onRestart: startRun });
    announce(`Game over. Score ${state.score}. Longest chain ${state.longestChain} words.`);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (!state || state.phase !== 'playing') return;
    const event = tick(state, dt);
    if (event === 'over') endRun();
    else if (event === 'spark') {
      drawPlay();
      announce(state.feedback.text);
    } else updateTimer(root, state);
  }

  // A hidden tab pauses the clock: no spark is ever lost to a window nobody was watching.
  document.addEventListener('visibilitychange', () => {
    last = performance.now();
  });

  showTitle();
}

if (shot) runShot(shot);
else runGame();
