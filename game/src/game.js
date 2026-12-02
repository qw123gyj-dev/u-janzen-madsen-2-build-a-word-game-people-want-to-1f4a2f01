// The game state: modes, rounds, the hand, the current word, score and streak.
// The market lives beside it; this file owns the rules of a round and nothing about the DOM.
import { createRandom, seedFromString } from './random.js';
import { checkWord, findWord, lookup } from './dictionary.js';
import { createMarket, dealHand, scoreWord, tickMarket } from './market.js';

export const MODE_CLASSIC = 'classic';
export const MODE_BLITZ = 'blitz';
export const MODE_DAILY = 'daily';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const HAND_SIZE = 7;
export const ROUND_SECONDS = 40;
export const CLASSIC_ROUNDS = 10;
export const DAILY_ROUNDS = 8;
export const BLITZ_SECONDS = 90;
export const TICK_SECONDS = 3;

export const MODES = {
  [MODE_CLASSIC]: { name: 'Classic Market', rounds: CLASSIC_ROUNDS, roundSeconds: ROUND_SECONDS, blurb: '10 rounds of 40 seconds. Sell as many words as you can.' },
  [MODE_BLITZ]: { name: 'Blitz Bazaar', rounds: 1, roundSeconds: BLITZ_SECONDS, blurb: '90 seconds, one hand that never stops. Prices tick twice as fast.' },
  [MODE_DAILY]: { name: 'Daily Challenge', rounds: DAILY_ROUNDS, roundSeconds: ROUND_SECONDS, blurb: 'Same hands, same prices for everyone today. One seed, one leaderboard of one.' },
};

/** Today's date as YYYYMMDD, the Daily Challenge seed. */
export function dailySeedText(date) {
  const d = date || new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}${month}${day}`;
}

export function createGame() {
  return {
    screen: SCREEN_TITLE,
    mode: MODE_CLASSIC,
    seed: 1,
    random: createRandom(1),
    market: createMarket(createRandom(1)),
    hand: [],
    current: [],
    round: 0,
    totalRounds: CLASSIC_ROUNDS,
    timeLeft: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    wordsSold: 0,
    bestWord: null,
    log: [],
    message: null,
    tickIn: TICK_SECONDS,
    hint: null,
    over: false,
  };
}

/** Start a fresh game in the given mode. Daily uses the date as its seed. */
export function startGame(game, mode, seed) {
  game.mode = mode;
  game.seed = mode === MODE_DAILY ? seedFromString(dailySeedText()) : (seed ?? Math.floor(Math.random() * 4294967296));
  game.random = createRandom(game.seed);
  game.market = createMarket(game.random);
  game.totalRounds = MODES[mode].rounds;
  game.round = 1;
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.wordsSold = 0;
  game.bestWord = null;
  game.log = [];
  game.hint = null;
  game.over = false;
  game.screen = SCREEN_PLAY;
  dealNewHand(game);
  game.timeLeft = MODES[mode].roundSeconds;
  game.tickIn = TICK_SECONDS;
  setMessage(game, `Round 1 of ${game.totalRounds} — sell words before the bell!`, 'info');
}

function dealNewHand(game) {
  game.hand = dealHand(game.random, HAND_SIZE);
  game.current = [];
}

/** The letters currently in the hand, as a string. */
export function handLetters(game) {
  return game.hand.map((tile) => tile.letter).join('');
}

/** The word the player has typed so far. */
export function currentWord(game) {
  return game.current.map((tile) => tile.letter).join('').toLowerCase();
}

/** Add a letter to the current word if the hand still holds an unused tile of it. */
export function addLetter(game, letter) {
  const upper = letter.toUpperCase();
  const used = new Set(game.current.map((tile) => tile.id));
  const tile = game.hand.find((candidate) => candidate.letter === upper && !used.has(candidate.id));
  if (!tile) return false;
  game.current.push(tile);
  game.message = null;
  return true;
}

/** Take the last letter back off the current word. */
export function removeLastLetter(game) {
  game.current.pop();
  game.message = null;
}

/** Clear the current word. */
export function clearWord(game) {
  game.current = [];
  game.message = null;
}

/** Shuffle the hand's tiles (the letters stay the same, only their order changes). */
export function shuffleHand(game) {
  const tiles = game.hand.slice();
  for (let i = tiles.length - 1; i > 0; i -= 1) {
    const j = Math.floor(game.random() * (i + 1));
    const tmp = tiles[i];
    tiles[i] = tiles[j];
    tiles[j] = tmp;
  }
  game.hand = tiles;
}

/**
 * Deal a whole fresh hand for 10 points: the escape hatch when a hand spells nothing.
 * The streak survives a redeal — only a bad word breaks it.
 */
export function redealHand(game) {
  game.score = Math.max(0, game.score - 10);
  dealNewHand(game);
  setMessage(game, 'Fresh hand dealt (−10 points).', 'info');
}

/** Show one hint: the longest word the hand can spell. Costs nothing, but tells the truth. */
export function showHint(game) {
  const word = findWord(handLetters(game));
  game.hint = word ? `Hint: your hand can spell ${word.toUpperCase()}` : 'Hint: no word in the dictionary fits this hand — shuffle or wait for the next round.';
}

/**
 * Sell the current word. On success the tiles are replaced, the streak grows and the score
 * rises; on failure the streak breaks and the reason is shown. Returns the result.
 */
export function submitWord(game) {
  const word = currentWord(game);
  const reason = checkWord(word, handLetters(game));
  if (reason) {
    game.streak = 0;
    game.log.unshift({ word, points: 0, ok: false, reason });
    setMessage(game, reasonMessage(reason, word), 'bad');
    game.current = [];
    return { ok: false, reason, word };
  }
  const scored = scoreWord(game.market, word, game.streak + 1);
  game.score += scored.points;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.wordsSold += 1;
  if (!game.bestWord || scored.points > game.bestWord.points) {
    game.bestWord = { word, points: scored.points };
  }
  const entry = lookup(word);
  game.log.unshift({ word, points: scored.points, ok: true, definition: entry ? entry.definition : '' });
  if (game.log.length > 12) game.log.length = 12;
  setMessage(game, `Sold ${word.toUpperCase()} for ${scored.points} — ${entry ? entry.definition : ''}`, 'good');
  const used = new Set(game.current.map((tile) => tile.id));
  const kept = game.hand.filter((tile) => !used.has(tile.id));
  const fresh = dealHand(game.random, HAND_SIZE - kept.length);
  game.hand = kept.concat(fresh);
  // Fresh tiles arrive with ids starting at 0, so renumber the whole hand: ids must be unique,
  // or the same tile could be picked twice when the player types a letter.
  game.hand.forEach((tile, index) => {
    tile.id = index;
  });
  game.current = [];
  game.hint = null;
  return { ok: true, word, points: scored.points, streak: game.streak };
}

function reasonMessage(reason, word) {
  if (reason === 'too-short') return `"${word.toUpperCase()}" is too short — words need at least 3 letters.`;
  if (reason === 'not-a-word') return `"${word.toUpperCase()}" is not in the Bazaar dictionary.`;
  return `"${word.toUpperCase()}" needs a tile your hand does not hold.`;
}

/** Advance the clock by dt seconds: market ticks, the round timer runs down. */
export function advance(game, dt) {
  if (game.screen !== SCREEN_PLAY) return;
  game.tickIn -= dt;
  const tickEvery = game.mode === MODE_BLITZ ? TICK_SECONDS / 2 : TICK_SECONDS;
  while (game.tickIn <= 0) {
    game.tickIn += tickEvery;
    const surged = tickMarket(game.market);
    if (surged) setMessage(game, `MARKET SURGE! ${surged} is worth double for a while — sell it now!`, 'surge');
  }
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) endRound(game);
}

/** The round bell: a new hand and fresh prices, or the game is over. */
export function endRound(game) {
  if (game.round >= game.totalRounds) {
    game.screen = SCREEN_OVER;
    game.over = true;
    game.timeLeft = 0;
    return;
  }
  game.round += 1;
  dealNewHand(game);
  game.timeLeft = MODES[game.mode].roundSeconds;
  game.tickIn = TICK_SECONDS;
  setMessage(game, `Round ${game.round} of ${game.totalRounds} — fresh hand, fresh prices!`, 'info');
}

function setMessage(game, text, kind) {
  game.message = { text, kind };
}
