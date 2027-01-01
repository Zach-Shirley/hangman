# Meltdown (hangman)

**Status: v1.0 (December 2026).** Playable on desktop and phones, installable, plays offline.

A hangman-style word game where every wrong letter melts the snowman. Six wrong guesses and he's a puddle. No gallows, just a very sad snowman.

**Play:** https://zach-shirley.github.io/hangman/ · also in the [Foundry Arcade](https://foundry-arcade.vercel.app)

![Meltdown](docs/screenshot.png)

## Modes

- **Play (winter run)**: one snowman, ten words to save. Each time you choose one of three words: easy, medium or hard, each from its own category and paying 1, 4 or 7 snowflakes. Melts carry over (he has 8), some freeze back overnight, and the nights get milder until the sun melts him a little each day. Spend snowflakes to refreeze a melt (2) or see a letter (3). **Say it**: type the whole word early for up to 5 extra snowflakes; a wrong one costs 2 melts. After ten words the run is won and can carry on for a best score.
- **One word**: pick a category (animals, food, countries, games, movie night, space and science, sports, everyday things, nature, jobs, or a mixed bag) and the bot picks a word. Keep a win streak going. The bot avoids repeating words until a category runs out.
- **Pass and play**: Player 1 types a secret word or phrase (masked, with a peek toggle) and an optional clue, hands the device over, and Player 2 guesses. Roles swap each round and the score is tracked.
- **Hint** (One word and pass and play) reveals a letter that's in the word but costs a melt.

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

Vite and TypeScript with no runtime dependencies. `src/engine.ts` is the pure rule set (guessing, misses, hints, secret-word validation) and `src/run.ts` the winter run. `src/words.ts` holds about 410 words across 10 categories and phrases written for this game. The snowman is one SVG redrawn every frame from a handful of numbers that ease toward the current melt stage, so he visibly sags, loses his hat, arms and carrot, and ends in a puddle. All music and effects are synthesised with Web Audio (`src/audio.ts`); there are no audio files. `build/pwa-plugin.ts` writes a service worker that precaches every built file relative to its own scope, so the same build works at `/` or under a sub-path.

## Verification
- Winter run balance, simulated players, 300 runs each (they are not people): a weak one saves about 2 words, a middling one 8, a strong one 17. Always picking easy, medium or hard gives a strong player about the same middle result, with hard swinging most. Each word's difficulty in `src/run.ts` was measured with the same players.

- `npm test`: unit tests for hits, misses, repeats, spaces in phrases, hints, secret-word validation, and a check that every word in every category is clean, unique and valid.
- Headless Chromium: the run played to the win card, past it and to a puddle at 1366x768, 360x640 and 844x390, with a reload in the middle.
- Older, before the winter run: headless Chromium (Playwright) `scripts/smoke.mjs`: a full vs-bot win, a loss with the word revealed, a hint, pass and play with secret-word validation and role swap, 375×667 and 360×560 touch layouts with no sideways scroll, and an offline reload. No console errors.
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
