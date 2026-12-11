# Meltdown (hangman)

**Status: v1.0 (December 2026).** Playable on desktop and phones, installable, plays offline.

A hangman-style word game where every wrong letter melts the snowman. Six wrong guesses and he's a puddle. No gallows, just a very sad snowman.

**Play:** https://zach-shirley.github.io/hangman/ · also in the [Foundry Arcade](https://foundry-arcade.vercel.app)

![Meltdown](docs/screenshot.png)

## Modes

- **vs bot**: pick a category (animals, food, countries, games, movie night, space and science, sports, everyday things, nature, jobs, or a mixed bag) and the bot picks a word. Keep a win streak going. The bot avoids repeating words until a category runs out.
- **Pass and play**: Player 1 types a secret word or phrase (masked, with a peek toggle) and an optional clue, hands the device over, and Player 2 guesses. Roles swap each round and the score is tracked.
- **Hint** reveals a letter that's in the word but costs a melt.
- **Online rooms with friends** are not built yet. The menu shows the button greyed out.

Controls: type on the keyboard or tap the on-screen letters. Esc opens the menu.

## Run it locally

```
npm install
npm run dev        # http://127.0.0.1:5411
npm test
npm run build      # base "/"
BASE_PATH=/play/hangman/ npm run build   # or: npx vite build --base=/play/hangman/
```

On Git Bash for Windows, set `MSYS_NO_PATHCONV=1` before passing `BASE_PATH`, or the shell rewrites `/play/...` into a Windows path.

## How it works

Vite and TypeScript with no runtime dependencies. `src/engine.ts` is the pure rule set (guessing, misses, hints, secret-word validation). `src/words.ts` holds about 410 words across 10 categories and phrases written for this game. The snowman is one SVG redrawn every frame from a handful of numbers that ease toward the current melt stage, so he visibly sags, loses his hat, arms and carrot, and ends in a puddle. All music and effects are synthesised with Web Audio (`src/audio.ts`); there are no audio files. `build/pwa-plugin.ts` writes a service worker that precaches every built file relative to its own scope, so the same build works at `/` or under a sub-path.

## Verification

- `npm test`: unit tests for hits, misses, repeats, spaces in phrases, hints, secret-word validation, and a check that every word in every category is clean, unique and valid.
- Headless Chromium (Playwright) `scripts/smoke.mjs`: a full vs-bot win, a loss with the word revealed, a hint, pass and play with secret-word validation and role swap, 375×667 and 360×560 touch layouts with no sideways scroll, and an offline reload. No console errors.
- A separate AI agent play-tested the live site in a browser.
- Not tested: real iOS and Android devices, and how the music sounds on phone speakers.

## Known limitations

- Word lists are English only and written by hand, so some will be easier than others.
- Stats and the win streak live in this device's localStorage.

All rights reserved; source is public to read.

## New in this version

Daily word (same word for everyone each day, with a streak) and five new categories: Music, Ocean, Myths and legends, Tech and inventions, Sayings.

## Speed round, Hard mode and stats

Speed round gives 60 seconds of words; Hard mode gives four melts and no hints; Stats shows wins by category. A game in progress is restored after a reload.
