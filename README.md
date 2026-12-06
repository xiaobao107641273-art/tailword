# Tailword

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xiaobao107641273-art/tailword/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/xiaobao107641273-art/tailword/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Every word rides the tail of the last.** Tailword is a word-chain game of nerve and
vocabulary: each word you play must start with the last letter of the word before it, and
the clock for every move keeps shrinking as your chain grows. Run out of time and you lose
a spark; lose all three sparks and the run ends. Long words, rare letters and dangerous
tails — endings that leave very few next words — score more, so the safest word is rarely
the best one. A hint costs 30 points and names a word that fits, chosen so its own tail is
never a dead end.

The dictionary is 5,459 common English words: no obscure dictionary-diving, just the words
everyone knows, played fast. One run takes two to five minutes.

## Run it

The game is plain static files under `game/` — no build step, no network. Serve the folder
with any static server and open it in a desktop browser:

```sh
node serve.ts          # serves game/ on http://localhost:8080
# or: python3 -m http.server --directory game 8080
```

Then open http://localhost:8080. Type a word, press Enter. `?seed=N` replays a fixed deal;
`?shot=start|play|end&seed=N` stages the screenshot scenes.

## How it is put together

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output and
  writes `dossier.json` with the vendored `vendor/makefun-game.ts` library.
- `game/src/game.js` — the rules as a pure state machine (chain, clock, sparks, hints).
- `game/src/dictionary.js` — the word list, indexed by first letter, with hint search.
- `game/src/scoring.js` — letter values, length and danger-tail bonuses, the chain multiplier.
- `game/src/render.js` — the three screens (title, play, game over) as readable DOM.
- `game/src/shots.js` — the deterministic screenshot scenes, played by an autopilot.
- `game/src/main.js` — boot, the real-time clock loop, and the `?shot` staging.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
