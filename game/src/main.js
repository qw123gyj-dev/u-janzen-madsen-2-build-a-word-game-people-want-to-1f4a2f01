// Boot and the one loop: the clock advances in small steps, the renderer paints what changed.
// Screens: title, play, game over. Best score lives in localStorage.
//
// ?seed=N fixes the hands and prices. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { advance, createGame, endRound, redealHand, showHint, shuffleHand, startGame, MODE_BLITZ, MODE_CLASSIC, MODE_DAILY, SCREEN_OVER, SCREEN_PLAY } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'letter-bazaar-best';
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame();
const renderer = createRenderer();
const els = renderer.elements;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let best = readBest();
  let last = performance.now();

  function endGame() {
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
  }

  createInput(game, els, {
    onSell: () => {
      if (game.screen === SCREEN_OVER) endGame();
    },
    onShuffle: () => shuffleHand(game),
    onHint: () => showHint(game),
    onRedeal: () => redealHand(game),
  });

  function startMode(mode) {
    startGame(game, mode, seed);
  }

  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => startMode(button.dataset.mode));
  });
  $('play-again-btn').addEventListener('click', () => startGame(game, game.mode, undefined));
  $('title-btn').addEventListener('click', () => {
    game.screen = 'title';
  });

  // Leaving the tab pauses the clock rather than letting the round run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last = performance.now();
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (game.screen === SCREEN_PLAY) {
      advance(game, dt);
      if (game.screen === SCREEN_OVER) endGame();
    }
    renderer.draw(game, best);
  }

  // Keep the "end round early" button honest: it only works while playing.
  $('end-round-btn').addEventListener('click', () => {
    if (game.screen === SCREEN_PLAY) {
      endRound(game);
      if (game.screen === SCREEN_OVER) endGame();
    }
  });

  requestAnimationFrame(frame);
}

function $(id) {
  return document.getElementById(id);
}

if (shot) runShot(shot);
else runGame();
