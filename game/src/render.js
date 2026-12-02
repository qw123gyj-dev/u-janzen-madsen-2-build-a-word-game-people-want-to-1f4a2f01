// The renderer: paints the game state into the page's DOM. It only touches the DOM when
// something changed, so the animation loop can call draw() every frame for free.
import { LETTERS, priceOf } from './market.js';
import { MODE_BLITZ, MODE_CLASSIC, MODE_DAILY, MODES, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, dailySeedText } from './game.js';
import { WORD_COUNT } from './dictionary.js';

function $(id) {
  return document.getElementById(id);
}

function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createRenderer() {
  const els = {
    title: $('screen-title'),
    play: $('screen-play'),
    over: $('screen-over'),
    score: $('score'),
    streak: $('streak').querySelector('b'),
    streakBox: $('streak'),
    round: $('round'),
    timer: $('timer'),
    timerValue: $('timer').querySelector('b'),
    modeName: $('mode-name'),
    ticker: $('ticker'),
    hand: $('hand'),
    current: $('current-word'),
    sellBtn: $('sell-btn'),
    clearBtn: $('clear-btn'),
    shuffleBtn: $('shuffle-btn'),
    hintBtn: $('hint-btn'),
    redealBtn: $('redeal-btn'),
    message: $('message'),
    hint: $('hint-line'),
    log: $('sold-log'),
    bestLine: $('best-line'),
    finalScore: $('final-score'),
    finalStats: $('final-stats'),
    finalBest: $('final-best'),
    dailyDate: $('daily-date'),
    wordCount: $('word-count'),
    titleBest: $('title-best'),
  };
  let lastSnapshot = '';

  function snapshot(game, best) {
    return JSON.stringify([
      game.screen, game.mode, game.score, game.streak, game.round, game.timeLeft | 0,
      game.hand.map((t) => t.letter).join(''),
      game.current.map((t) => t.letter).join(''),
      game.message ? game.message.text : '',
      game.hint || '',
      game.log.length, game.log[0] ? game.log[0].word : '',
      game.market.surgeLetter, Object.values(game.market.prices).join(','),
      game.wordsSold, game.bestWord ? game.bestWord.word : '', best,
    ]);
  }

  function showScreen(game) {
    els.title.hidden = game.screen !== SCREEN_TITLE;
    els.play.hidden = game.screen !== SCREEN_PLAY;
    els.over.hidden = game.screen !== SCREEN_OVER;
  }

  function drawTicker(game) {
    const parts = [];
    for (const letter of LETTERS) {
      const price = priceOf(game.market, letter);
      const surging = game.market.surgeLetter === letter;
      parts.push(`<span class="tick${surging ? ' surge' : ''}" title="${letter} sells for ${price}">${letter}<b>${price}</b></span>`);
    }
    els.ticker.innerHTML = parts.join('');
  }

  function drawHand(game) {
    const used = new Set(game.current.map((tile) => tile.id));
    els.hand.innerHTML = game.hand.map((tile) => {
      const price = priceOf(game.market, tile.letter);
      return `<button class="tile${used.has(tile.id) ? ' used' : ''}" data-letter="${tile.letter}" data-id="${tile.id}" ${used.has(tile.id) ? 'disabled' : ''}>${tile.letter}<span class="tile-price">${price}</span></button>`;
    }).join('');
  }

  function drawLog(game) {
    if (game.log.length === 0) {
      els.log.innerHTML = '<li class="log-empty">No words sold yet — type a word from your hand and press Enter.</li>';
      return;
    }
    els.log.innerHTML = game.log.map((entry) => {
      if (!entry.ok) return `<li class="log-bad">✗ ${entry.word.toUpperCase()} — no sale</li>`;
      return `<li class="log-good">✓ ${entry.word.toUpperCase()} <b>+${entry.points}</b><span class="log-def">${entry.definition}</span></li>`;
    }).join('');
  }

  function draw(game, best) {
    const snap = snapshot(game, best);
    if (snap === lastSnapshot) return;
    lastSnapshot = snap;
    showScreen(game);

    if (game.screen === SCREEN_TITLE) {
      els.dailyDate.textContent = dailySeedText();
      els.wordCount.textContent = String(WORD_COUNT);
      els.titleBest.textContent = best > 0 ? `Your best score so far: ${best}` : 'No score yet — your first sale is waiting.';
      return;
    }
    if (game.screen === SCREEN_OVER) {
      els.finalScore.textContent = String(game.score);
      const bestWord = game.bestWord ? `${game.bestWord.word.toUpperCase()} (+${game.bestWord.points})` : '—';
      els.finalStats.innerHTML =
        `<div><span>Words sold</span><b>${game.wordsSold}</b></div>` +
        `<div><span>Best streak</span><b>${game.bestStreak}</b></div>` +
        `<div><span>Best word</span><b>${bestWord}</b></div>` +
        `<div><span>Mode</span><b>${MODES[game.mode].name}</b></div>`;
      const isBest = game.score >= best && game.score > 0;
      els.finalBest.textContent = isBest ? '★ New best score! ★' : `Best score: ${best}`;
      return;
    }

    // Play screen.
    els.modeName.textContent = MODES[game.mode].name;
    els.score.textContent = String(game.score);
    els.streak.textContent = game.streak > 1 ? `🔥 x${game.streak}` : '—';
    els.round.textContent = game.mode === MODE_BLITZ ? 'Blitz' : `${game.round} / ${game.totalRounds}`;
    els.timerValue.textContent = formatTime(game.timeLeft);
    els.timer.classList.toggle('low', game.timeLeft <= 10);
    els.bestLine.textContent = `Best: ${best}`;
    drawTicker(game);
    drawHand(game);
    const word = game.current.map((tile) => tile.letter).join('');
    els.current.textContent = word || 'Type a word…';
    els.current.classList.toggle('empty', word === '');
    els.sellBtn.disabled = word.length < 3;
    if (game.message) {
      els.message.textContent = game.message.text;
      els.message.className = `message ${game.message.kind}`;
    } else {
      els.message.textContent = '';
      els.message.className = 'message';
    }
    els.hint.textContent = game.hint || '';
    drawLog(game);
  }

  return { draw, elements: els };
}

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, MODE_CLASSIC, MODE_BLITZ, MODE_DAILY };
