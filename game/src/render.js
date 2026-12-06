// Rendering: three screens (title, play, game over) drawn as DOM, so every word, score and
// rule stays crisp text the player — and the screenshots — can read at a glance.
import { HINT_COST, SPARKS, minWordLength, tailLetter, tailOptions, timeForMove } from './game.js';
import { describeScore } from './scoring.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** The current word with its tail letter lit up: the letter the next word must start with. */
function wordTiles(word, { big = false } = {}) {
  const wrap = el('div', big ? 'word-tiles big' : 'word-tiles');
  [...word].forEach((ch, index) => {
    const tile = el('span', index === word.length - 1 ? 'tile tail' : 'tile', ch.toUpperCase());
    wrap.append(tile);
  });
  return wrap;
}

function sparksRow(state) {
  const row = el('div', 'sparks');
  row.append(el('span', 'hud-label', 'Sparks'));
  for (let i = 0; i < SPARKS; i += 1) row.append(el('span', i < state.sparks ? 'spark on' : 'spark off'));
  return row;
}

function rulesPanel() {
  const panel = el('section', 'panel rules');
  panel.append(el('h2', '', 'How to play'));
  const list = el('ol', 'rules-list');
  [
    'Every word must start with the last letter of the word before it. APPLE ends in E, so ENGINE, EAGLE, ECHO… all ride its tail.',
    'Beat the clock on every move — it shrinks as your chain grows. Run out of time and you lose a spark; lose all 3 sparks and the run ends.',
    'Long words, rare letters (Q, Z, J…) and dangerous tails — endings that leave few next words — score more. No repeats; common words only.',
    'Stuck? A hint costs 30 points and names a word that fits — its own tail is never a dead end.',
  ].forEach((text) => list.append(el('li', '', text)));
  panel.append(list);
  panel.append(el('p', 'controls', 'Controls: type a word, press Enter. Mouse works too — every button is clickable.'));
  return panel;
}

/** The title screen: the pitch, the rules, the best score and the start button. */
export function renderTitle(root, { best, onStart }) {
  root.replaceChildren();
  const screen = el('main', 'screen title-screen');
  screen.append(el('p', 'kicker', 'A word-chain game of nerve and vocabulary'));
  screen.append(el('h1', 'logo', 'TAILWORD'));
  screen.append(el('p', 'tagline', 'Every word rides the tail of the last. How long can you keep the chain alive?'));
  screen.append(wordTiles('apple', { big: true }));
  screen.append(el('p', 'example', 'APPLE ends in E → ENGINE ends in E → EAGLE ends in E → …each word hands its tail to the next.'));
  screen.append(rulesPanel());
  const start = el('button', 'btn primary', 'Start the chain');
  start.type = 'button';
  start.addEventListener('click', onStart);
  screen.append(start);
  if (best > 0) screen.append(el('p', 'best', `Best score so far: ${best}`));
  root.append(screen);
}

/** The play screen: HUD, the word on the table, the chain so far, the clock and the input. */
export function renderPlay(root, state, { onSubmit, onHint }) {
  root.replaceChildren();
  const screen = el('main', 'screen play-screen');

  const hud = el('header', 'hud');
  const scoreBox = el('div', 'hud-box');
  scoreBox.append(el('span', 'hud-label', 'Score'), el('strong', 'hud-value', String(state.score)));
  const chainBox = el('div', 'hud-box');
  chainBox.append(el('span', 'hud-label', 'Chain'), el('strong', 'hud-value', String(state.chain.length)));
  hud.append(scoreBox, chainBox, sparksRow(state));
  screen.append(hud);

  const timer = el('div', 'timer');
  const bar = el('div', 'timer-bar');
  bar.id = 'timer-bar';
  timer.append(bar);
  screen.append(timer);

  screen.append(el('p', 'prompt', `Play a word starting with ${tailLetter(state).toUpperCase()} — at least ${minWordLength(state.chain.length - 1)} letters`));
  screen.append(wordTiles(state.currentWord, { big: true }));

  const options = tailOptions(state);
  const danger = el('p', options < 12 ? 'danger hot' : 'danger', options < 12
    ? `Danger tail: only ${options} words can follow this one — words played onto it earned a danger bonus.`
    : `${options} words can ride this tail.`);
  screen.append(danger);

  const feedback = el('p', `feedback ${state.feedback.kind}`, feedbackText(state));
  feedback.id = 'feedback';
  screen.append(feedback);

  const form = el('form', 'play-form');
  form.id = 'play-form';
  const input = el('input', 'word-input');
  input.id = 'word-input';
  input.setAttribute('type', 'text');
  input.setAttribute('autocomplete', 'off');
  input.setAttribute('autocapitalize', 'none');
  input.setAttribute('spellcheck', 'false');
  input.setAttribute('placeholder', `starts with ${tailLetter(state).toUpperCase()}…`);
  input.setAttribute('aria-label', 'Your word');
  const play = el('button', 'btn primary', 'Play word');
  play.type = 'submit';
  form.append(input, play);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit(input.value);
  });
  screen.append(form);

  const hint = el('button', 'btn ghost', `Hint (−${HINT_COST} pts) · ${state.hintsLeft} left`);
  hint.type = 'button';
  hint.disabled = state.hintsLeft <= 0;
  hint.addEventListener('click', onHint);
  screen.append(hint);

  const trail = el('section', 'trail');
  trail.append(el('h2', 'trail-title', 'The chain so far'));
  const chips = el('div', 'chips');
  state.chain.forEach((word, index) => {
    chips.append(el('span', index === state.chain.length - 1 ? 'chip current' : 'chip', word.toUpperCase()));
    if (index < state.chain.length - 1) chips.append(el('span', 'chip-arrow', '→'));
  });
  trail.append(chips);
  screen.append(trail);

  root.append(screen);
  input.focus();
  return { input, bar };
}

/** The feedback line's text: a scored word shows its full points breakdown. */
export function feedbackText(state) {
  const f = state.feedback;
  if (f.kind === 'good' && f.scored) return `${f.text} +${describeScore(f.word, f.scored)}`;
  return f.text;
}

/** Just the moving parts of the play screen, refreshed on the clock's frame. */
export function updateTimer(root, state) {
  const bar = root.querySelector('#timer-bar');
  if (!bar) return;
  const total = timeForMove(state.chain.length - 1);
  const frac = Math.max(0, Math.min(1, state.timeLeft / total));
  bar.style.width = `${frac * 100}%`;
  bar.classList.toggle('low', frac < 0.3);
}

/** The game-over screen: the result, the best word of the run, and the way back in. */
export function renderOver(root, state, { best, isBest, onRestart }) {
  root.replaceChildren();
  const screen = el('main', 'screen over-screen');
  screen.append(el('p', 'kicker', 'The chain breaks'));
  screen.append(el('h1', 'logo small', 'GAME OVER'));
  const stats = el('section', 'panel stats');
  const line = (label, value) => {
    const row = el('p', 'stat-row');
    row.append(el('span', 'hud-label', label), el('strong', '', value));
    return row;
  };
  stats.append(line('Final score', String(state.score)));
  stats.append(line('Longest chain', `${state.longestChain} words`));
  stats.append(line('Words played', String(state.wordsPlayed)));
  if (state.bestWord) stats.append(line('Best word', `${state.bestWord.word.toUpperCase()} — ${state.bestWord.total} pts`));
  stats.append(line('Best score ever', String(best)));
  screen.append(stats);
  if (isBest) screen.append(el('p', 'feedback good', 'A new best score!'));
  screen.append(el('p', 'tagline', 'Every chain ends. The next one starts with a single word.'));
  const again = el('button', 'btn primary', 'Play again');
  again.type = 'button';
  again.addEventListener('click', onRestart);
  screen.append(again);
  root.append(screen);
}
