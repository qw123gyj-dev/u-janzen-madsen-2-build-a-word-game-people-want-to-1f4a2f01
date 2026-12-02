// The dictionary: parses the word list into a lookup set, checks words, and finds a word
// a hand of letters can spell (used by the screenshot autopilot and by the hint button).
import { WORD_LINES } from './words.js';

const entries = WORD_LINES.map((line) => {
  const [word, pos, definition] = line.split('|');
  return { word, pos, definition };
});

const BY_WORD = new Map(entries.map((entry) => [entry.word, entry]));

/** All words, in list order. */
export const ALL_WORDS = entries.map((entry) => entry.word);

/** How many words the dictionary holds. */
export const WORD_COUNT = entries.length;

/** The definition of a word, or null when it is not in the dictionary. */
export function lookup(word) {
  const entry = BY_WORD.get(word);
  return entry ? { pos: entry.pos, definition: entry.definition } : null;
}

/** True when the word is in the dictionary. */
export function isWord(word) {
  return BY_WORD.has(word);
}

/**
 * Why a typed word cannot be sold: 'too-short' (under 3 letters), 'not-a-word' (not in the
 * dictionary) or 'not-in-hand' (it needs a letter the hand does not hold). Null means it is fine.
 */
export function checkWord(word, handLetters) {
  if (word.length < 3) return 'too-short';
  if (!isWord(word)) return 'not-a-word';
  const counts = {};
  for (const raw of handLetters) {
    const letter = raw.toLowerCase();
    counts[letter] = (counts[letter] || 0) + 1;
  }
  for (const letter of word) {
    if (!counts[letter]) return 'not-in-hand';
    counts[letter] -= 1;
  }
  return null;
}

/** The plain-language reason for a check failure, shown as feedback after a bad word. */
export function reasonText(reason) {
  if (reason === 'too-short') return 'Too short — words need at least 3 letters.';
  if (reason === 'not-a-word') return 'Not in the Bazaar dictionary — try another word.';
  if (reason === 'not-in-hand') return 'Your hand has no tile for one of those letters.';
  return '';
}

/** The best (longest, then earliest) dictionary word the given letters can spell. */
export function findWord(letters) {
  const counts = {};
  for (const raw of letters) {
    const letter = raw.toLowerCase();
    counts[letter] = (counts[letter] || 0) + 1;
  }
  let best = null;
  for (const word of ALL_WORDS) {
    if (word.length < 3) continue;
    if (best !== null && word.length <= best.length) continue;
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) {
        ok = false;
        break;
      }
    }
    if (ok) best = word;
  }
  return best;
}

/** A short list of dictionary words the letters can spell, longest first. */
export function findWords(letters, limit) {
  const counts = {};
  for (const raw of letters) {
    const letter = raw.toLowerCase();
    counts[letter] = (counts[letter] || 0) + 1;
  }
  const found = [];
  for (const word of ALL_WORDS) {
    if (word.length < 3) continue;
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) {
        ok = false;
        break;
      }
    }
    if (ok) found.push(word);
  }
  found.sort((a, b) => b.length - a.length);
  return found.slice(0, limit || 8);
}
