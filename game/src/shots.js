// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh seeded game, so the frame is what a short game really looks like and the same
// seed always gives the same frame. No scene is faked: the play shot really sold words, the
// end shot really played a game out to the bell.
import { advance, addLetter, currentWord, handLetters, redealHand, startGame, submitWord, MODE_CLASSIC, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import { findWord } from './dictionary.js';

/** Sell the best word the hand can spell, if there is one. */
function sellBestWord(game) {
  const word = findWord(handLetters(game));
  if (!word) return false;
  for (const letter of word) addLetter(game, letter);
  submitWord(game);
  return true;
}

/** Step the clock forward in half-second slices, selling a word at a human pace (about one
 *  word every 4 seconds) whenever one is ready. */
function autopilot(game, seconds) {
  const steps = Math.round(seconds * 2);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen === SCREEN_OVER) break;
    if (i % 8 === 0 && currentWord(game) === '') {
      if (!sellBestWord(game)) redealHand(game);
    }
    advance(game, 0.5);
  }
}

/**
 * Stage the named scene (start, play or end; any other name is start) on the given game and
 * return the screen to draw and the best score to show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    game.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  startGame(game, MODE_CLASSIC, 1);
  if (name === 'play') {
    // Sell two words, then type a third and leave it on the line, mid-round. Some seeds deal
    // a dead hand, so try the next seeds until the scene really shows two sales and a typed
    // word; the search order is fixed, so the frame is still the same every time.
    for (let trySeed = 1; trySeed <= 40; trySeed += 1) {
      startGame(game, MODE_CLASSIC, trySeed);
      sellBestWord(game);
      sellBestWord(game);
      const word = findWord(handLetters(game));
      if (game.wordsSold >= 2 && word) {
        for (const letter of word) addLetter(game, letter);
        game.timeLeft = 23;
        return { screen: SCREEN_PLAY, best: 0 };
      }
    }
    game.timeLeft = 23;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // End: play the whole game out with the autopilot until the bell rings.
  autopilot(game, 60 * 12);
  while (game.screen !== SCREEN_OVER) advance(game, 1);
  return { screen: SCREEN_OVER, best: game.score };
}
