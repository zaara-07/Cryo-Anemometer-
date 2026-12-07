import { Game } from './game.js';

/**
 * Application bootstrap for Cryo Anemometer.
 */
function init() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) {
    throw new Error('Could not locate #game-canvas element.');
  }

  const game = new Game(canvas);

  window.addEventListener('resize', () => game.resize());
  window.addEventListener('orientationchange', () => {
    setTimeout(() => game.resize(), 120);
  });
  window.addEventListener('blur', () => game._clearInputs());

  game.startLoop();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
