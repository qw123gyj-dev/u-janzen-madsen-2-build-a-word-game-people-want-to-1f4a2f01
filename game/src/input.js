// Keyboard and mouse input. Typing a letter adds it from the hand, Enter sells the word,
// Backspace takes a letter back, Escape clears it. Clicking a tile adds it; clicking a
// letter of the typed word takes that letter back. Buttons are wired by main.js.
import { addLetter, clearWord, removeLastLetter, submitWord } from './game.js';

export function createInput(game, elements, callbacks) {
  function typeLetter(letter) {
    addLetter(game, letter);
  }

  function sell() {
    if (game.screen !== 'play') return;
    const result = submitWord(game);
    if (callbacks.onSell) callbacks.onSell(result);
  }

  window.addEventListener('keydown', (event) => {
    if (game.screen !== 'play') return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (/^[a-zA-Z]$/.test(event.key)) {
      typeLetter(event.key);
      event.preventDefault();
    } else if (event.key === 'Enter') {
      sell();
      event.preventDefault();
    } else if (event.key === 'Backspace') {
      removeLastLetter(game);
      event.preventDefault();
    } else if (event.key === 'Escape') {
      clearWord(game);
      event.preventDefault();
    }
  });

  // The hand is rebuilt on every change, so clicks are caught by delegation on its container.
  elements.hand.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile || tile.disabled) return;
    typeLetter(tile.dataset.letter);
  });

  // Click a letter of the typed word to take just that letter back.
  elements.current.addEventListener('click', () => {
    removeLastLetter(game);
  });

  elements.sellBtn.addEventListener('click', sell);
  elements.clearBtn.addEventListener('click', () => clearWord(game));
  elements.shuffleBtn.addEventListener('click', () => callbacks.onShuffle && callbacks.onShuffle());
  elements.hintBtn.addEventListener('click', () => callbacks.onHint && callbacks.onHint());
  elements.redealBtn.addEventListener('click', () => callbacks.onRedeal && callbacks.onRedeal());

  return { sell };
}
