# Letter Bazaar — sell words at the letter market

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qw123gyj-dev/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/qw123gyj-dev/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game that runs in desktop Chrome from static files.
No build step, no network, no account. Open `game/index.html` and play.

## The twist

Every letter has a **live market price** that ticks up and down while you play.
Rare letters (Q, Z, X, J) cost a fortune; common letters (E, A, T) are cheap.
Prices drift every few seconds, and a random **SURGE** doubles one letter's
price for a while. You are paid the sum of your word's letters at the moment
you sell it — so a good player watches the ticker and sells long words while
the price is right. That is the whole game: buy low, spell big.

## Rules

- You are dealt a hand of **7 letter tiles**. Type letters (or click tiles) to build a word.
- Press **Enter** or **Sell Word** to sell it. Words need at least 3 letters, must be in
  the Bazaar dictionary (1,700+ words), and must use only tiles in your hand.
- A word sells for the **sum of its letters' current prices**, plus a 10% length bonus
  per letter past 3, plus **+5 for each rare letter** (J, Q, X, Z, K, V).
- Sell words in a row without a miss to build a **streak**: each streak word pays +25% more,
  up to triple. A bad word breaks the streak, and the game tells you why (too short / not in the
  dictionary / tile not in hand).
- Sold tiles are replaced from the letter bag. Hand spells nothing? **New Hand** deals a
  fresh 7 for 10 points — the streak survives. **Backspace** takes a letter back,
  **Esc** clears the word, **Hint** shows the longest word your hand can spell,
  **Shuffle Hand** reorders your tiles, **End Round** rings the bell early.

## Modes

- **Classic Market** — 10 rounds of 40 seconds. Sell as many words as you can.
- **Blitz Bazaar** — 90 seconds, one endless hand, prices tick twice as fast.
- **Daily Challenge** — 8 rounds of 40 seconds, seeded by the date: the same hands
  and the same prices for everyone who plays today.

The game-over screen shows your score, words sold, best streak and best word.
Your best score is kept in `localStorage`.

## Controls

Keyboard: type letters to build a word, Enter to sell, Backspace to take a letter
back, Esc to clear. Mouse: click tiles to build, click the typed word to take a
letter back, click the buttons.

## Files

- `game/index.html` — the page and all of its styling
- `game/src/main.js` — boot, the game loop, best-score saving
- `game/src/game.js` — modes, rounds, the hand, selling a word
- `game/src/market.js` — letter prices, market ticks, surges, scoring
- `game/src/dictionary.js` — word lookup, checks, and finding words a hand can spell
- `game/src/words.js` — the word list (word, part of speech, short definition)
- `game/src/render.js` — painting the state into the DOM
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — the `?shot=start|play|end` screenshot scenes
- `game/src/random.js` — seeded random numbers (the Daily seed)

## Screenshots

`?shot=start|play|end&seed=1` stages the three scenes the screenshots show:
the how-to-play screen, a round in progress with a word typed and words sold,
and the end of a game. Each scene plays the real rules forward from a seed,
so the same seed always gives the same frame.
