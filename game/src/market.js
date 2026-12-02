// The letter market: every letter has a price that ticks up and down, and a word sells for
// the sum of its letters' prices. Rare letters start dear; common letters start cheap.
// A random surge doubles one letter's price for a while — sell long words while it lasts.
import { pick } from './random.js';

// Base price of each letter, by how rare it is in English.
const BASE_PRICE = {
  A: 2, B: 5, C: 4, D: 3, E: 1, F: 5, G: 4, H: 3, I: 2, J: 9, K: 6, L: 3, M: 4,
  N: 2, O: 2, P: 4, Q: 11, R: 2, S: 2, T: 2, U: 3, V: 7, W: 5, X: 10, Y: 4, Z: 11,
};

export const LETTERS = Object.keys(BASE_PRICE);
export const RARE_LETTERS = new Set(['J', 'Q', 'X', 'Z', 'K', 'V']);

/** A fresh market: prices start at base, with no surge running. */
export function createMarket(random) {
  const prices = {};
  for (const letter of LETTERS) prices[letter] = BASE_PRICE[letter];
  return { prices, surgeLetter: null, surgeLeft: 0, random };
}

/** The price a letter sells for right now (doubled while it is surging). */
export function priceOf(market, letter) {
  const price = market.prices[letter];
  return market.surgeLetter === letter ? price * 2 : price;
}

/**
 * One market tick: every price wanders by -1, 0 or +1 inside its band, and a surge may start
 * or end. Returns the letter that started surging, or null.
 */
export function tickMarket(market) {
  for (const letter of LETTERS) {
    const base = BASE_PRICE[letter];
    const drift = Math.floor(market.random() * 3) - 1;
    market.prices[letter] = Math.max(1, Math.min(base + 4, market.prices[letter] + drift));
  }
  if (market.surgeLetter) {
    market.surgeLeft -= 1;
    if (market.surgeLeft <= 0) market.surgeLetter = null;
    return null;
  }
  if (market.random() < 0.3) {
    market.surgeLetter = pick(market.random, LETTERS);
    market.surgeLeft = 4;
    return market.surgeLetter;
  }
  return null;
}

/**
 * What a word sells for: the sum of its letters' prices, a length bonus of 10% per letter
 * past 3, a streak multiplier of +25% per word in the streak, and +5 for each rare letter.
 */
export function scoreWord(market, word, streak) {
  const letters = word.toUpperCase().split('');
  let sum = 0;
  let rare = 0;
  for (const letter of letters) {
    sum += priceOf(market, letter);
    if (RARE_LETTERS.has(letter)) rare += 1;
  }
  const lengthBonus = 1 + 0.1 * Math.max(0, letters.length - 3);
  // The streak multiplier grows 25% per word in the streak, capped at 3x (a streak of 9+).
  const streakMultiplier = 1 + 0.25 * Math.min(Math.max(0, streak - 1), 8);
  const points = Math.round(sum * lengthBonus * streakMultiplier) + rare * 5;
  return { points, sum, rare, lengthBonus, streakMultiplier };
}

/** The letter bag a hand is dealt from: common letters appear more often. */
const BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export function dealHand(random, size) {
  const hand = [];
  for (let i = 0; i < size; i += 1) {
    hand.push({ letter: BAG[Math.floor(random() * BAG.length)], id: i });
  }
  return hand;
}
