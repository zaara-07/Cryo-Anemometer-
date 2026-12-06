/**
 * DOM HUD, overlay screens, and responsive mobile touch control bindings.
 */

export class UIManager {
  constructor(handlers) {
    this.handlers = handlers;

    this.hud = document.getElementById('hud');
    this.hudLevel = document.getElementById('hud-level');
    this.hudCores = document.getElementById('hud-cores');
    this.hudWind = document.getElementById('hud-wind');
    this.hudLives = document.getElementById('hud-lives');
    this.hudDashBar = document.getElementById('hud-dash-bar');

    this.screenStart = document.getElementById('screen-start');
    this.screenPause = document.getElementById('screen-pause');
    this.screenComplete = document.getElementById('screen-level-complete');
    this.screenEnd = document.getElementById('screen-end');

    this.pauseSectorName = document.getElementById('pause-sector-name');
    this.completeTitle = document.getElementById('complete-title');
    this.completeCores = document.getElementById('complete-cores');
    this.completeTime = document.getElementById('complete-time');
    this.completeWind = document.getElementById('complete-wind');

    this.endBadge = document.getElementById('end-badge');
    this.endTitle = document.getElementById('end-title');
    this.endMessage = document.getElementById('end-message');
    this.endSectors = document.getElementById('end-sectors');
    this.endCores = document.getElementById('end-cores');

    this.btnMute = document.getElementById('btn-mute');
    this.btnStartMute = document.getElementById('btn-start-mute');
    this.touchControls = document.getElementById('touch-controls');

    this._bindButtons();
    this._bindTouchControls();
    this.updateTouchVisibility();
  }

  _bindButtons() {
    document.getElementById('btn-start').addEventListener('click', () => this.handlers.onStart());
    document.getElementById('btn-resume').addEventListener('click', () => this.handlers.onResume());
    document.getElementById('btn-restart-level').addEventListener('click', () => this.handlers.onRestartLevel());
    document.getElementById('btn-quit-menu').addEventListener('click', () => this.handlers.onMainMenu());
    document.getElementById('btn-next-level').addEventListener('click', () => this.handlers.onNextLevel());
    document.getElementById('btn-replay-level').addEventListener('click', () => this.handlers.onRestartLevel());
    document.getElementById('btn-retry-game').addEventListener('click', () => this.handlers.onRetryGame());
    document.getElementById('btn-end-menu').addEventListener('click', () => this.handlers.onMainMenu());

    document.getElementById('btn-pause').addEventListener('click', () => this.handlers.onTogglePause());
    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());
    this.btnStartMute.addEventListener('click', () => this.handlers.onToggleMute());
  }

  _bindTouchControls() {
    const map = [
      { id: 'touch-left', key: 'left' },
      { id: 'touch-right', key: 'right' },
      { id: 'touch-jump', key: 'jump', trigger: 'jumpPressed' },
      { id: 'touch-dash', key: 'dash', trigger: 'dashPressed' },
    ];

    for (const item of map) {
      const el = document.getElementById(item.id);
      if (!el) continue;

      const press = (e) => {
        e.preventDefault();
        el.classList.add('active');
        this.handlers.onTouchInput(item.key, true, item.trigger);
      };

      const release = (e) => {
        e.preventDefault();
        el.classList.remove('active');
        this.handlers.onTouchInput(item.key, false);
      };

      el.addEventListener('pointerdown', press);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('pointerleave', release);
    }
  }

  updateTouchVisibility(isPlaying = false) {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;
    this.touchControls.classList.toggle('hidden', !(isPlaying && isCoarse));
  }

  setMuted(muted) {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnStartMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
  }

  showScreen(state, data = {}) {
    this.screenStart.classList.add('hidden');
    this.screenPause.classList.add('hidden');
    this.screenComplete.classList.add('hidden');
    this.screenEnd.classList.add('hidden');

    const playingOrPaused = state !== 'start';
    this.hud.classList.toggle('hidden', !playingOrPaused);
    this.updateTouchVisibility(state === 'playing');

    if (state === 'start') {
      this.screenStart.classList.remove('hidden');
    } else if (state === 'paused') {
      this.pauseSectorName.textContent = data.sectorName || '';
      this.screenPause.classList.remove('hidden');
    } else if (state === 'levelComplete') {
      this.completeTitle.textContent = data.sectorName || 'Sector Complete';
      this.completeCores.textContent = `${data.cores} / ${data.totalCores}`;
      this.completeTime.textContent = `${data.time.toFixed(1)}s`;
      this.completeWind.textContent = `${data.peakWind.toFixed(1)} m/s`;
      this.screenComplete.classList.remove('hidden');
    } else if (state === 'victory' || state === 'gameOver') {
      const won = state === 'victory';
      this.endBadge.textContent = won ? 'CALIBRATION COMPLETE' : 'SIGNAL LOST';
      this.endTitle.textContent = won ? 'All Cryo Stations Calibrated!' : 'Probe Integrity Failed';
      this.endMessage.textContent = won
        ? 'The glacial wind network is online and transmitting atmospheric telemetry.'
        : 'Sub-zero turbulence overwhelmed the MK-IV hull. Re-deploy to continue calibration.';
      this.endSectors.textContent = `${data.sectorsCleared} / ${data.totalSectors}`;
      this.endCores.textContent = String(data.totalCoresCollected);
      this.screenEnd.classList.remove('hidden');
    }
  }

  updateHUD({ levelIndex, totalLevels, cores, totalCores, windSpeed, lives, dashCharge }) {
    const padNum = String(levelIndex + 1).padStart(2, '0');
    const padTot = String(totalLevels).padStart(2, '0');
    this.hudLevel.textContent = `${padNum} / ${padTot}`;
    this.hudCores.textContent = `${cores} / ${totalCores}`;
    this.hudWind.textContent = `${windSpeed.toFixed(1)} m/s`;
    this.hudLives.textContent = String(lives);
    this.hudDashBar.style.width = `${Math.round(dashCharge * 100)}%`;
  }
}
