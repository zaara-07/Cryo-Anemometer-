import { AudioManager } from './audio.js';
import { LEVEL_DEFINITIONS, createLevel } from './levels.js';
import { CryoLabBackdrop, ParticleSystem } from './obstacles.js';
import { PhysicsEngine, clamp, lerp } from './physics.js';
import { Player } from './player.js';
import { StoryTutorialController, UIManager } from './ui.js';

export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 540;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.audio = new AudioManager();
    this.physics = new PhysicsEngine();
    this.particles = new ParticleSystem();
    this.labBackdrop = new CryoLabBackdrop(LOGICAL_WIDTH, LOGICAL_HEIGHT);

    this.state = 'start'; // 'start' | 'story' | 'playing' | 'paused' | 'levelComplete' | 'victory' | 'gameOver'
    this.hasSeenIntro = false;
    this.levelIndex = 0;
    this.level = createLevel(0);
    this.player = new Player(this.level.spawn.x, this.level.spawn.y);

    this.camera = { x: 0, y: 0 };
    this.shakeTimer = 0;
    this.levelTime = 0;
    this.peakWind = 0;
    this.totalCoresCollected = 0;
    this.sectorsCleared = 0;

    this.settings = {
      snowMode: 'high', // 'high' | 'low' | 'off'
      shakeEnabled: true,
    };

    this.snowflakes = Array.from({ length: 90 }, () => ({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * LOGICAL_HEIGHT,
      r: 1 + Math.random() * 2.4,
      speedY: 18 + Math.random() * 38,
      speedX: -14 + Math.random() * 28,
      glow: Math.random() < 0.25,
    }));

    this.input = {
      left: false,
      right: false,
      jump: false,
      dash: false,
      jumpPressed: false,
      dashPressed: false,
    };

    this.ui = new UIManager({
      onStart: () => (this.hasSeenIntro ? this.startLevel(0) : this.openStoryIntro()),
      onOpenStory: () => this.openStoryIntro(),
      onSelectLevel: (idx) => this.startLevel(idx),
      onMenuNavigate: () => this.audio.playClick(),
      onResume: () => this.resumeGame(),
      onRestartLevel: () => this.restartCurrentLevel(),
      onNextLevel: () => this.advanceLevel(),
      onRetryGame: () => this.startNewGame(),
      onMainMenu: () => this.returnToMenu(),
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => this.toggleMute(),
      onVolumeChange: (val) => this.audio.setVolume(val),
      onToggleSnow: () => this.cycleSnowMode(),
      onToggleShake: () => this.toggleShake(),
      onTouchInput: (key, isDown, triggerKey) => {
        this.audio.unlock();
        this.input[key] = isDown;
        if (isDown && triggerKey) {
          this.input[triggerKey] = true;
        }
      },
    });

    this.storyTutorial = new StoryTutorialController({
      audio: this.audio,
      onComplete: () => {
        this.hasSeenIntro = true;
        this.startLevel(0);
      },
    });

    this.ui.populateLevels(LEVEL_DEFINITIONS);
    this.ui.setMuted(this.audio.muted);
    this.ui.setSettingsUI({
      volume: this.audio.volume,
      snowMode: this.settings.snowMode,
      shakeEnabled: this.settings.shakeEnabled,
    });
    this.ui.showScreen('start');

    this._lastTime = 0;
    this._rafId = null;
    this._bindKeyboard();
    this.resize();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (this.state === 'story') {
        if (e.code === 'Escape') {
          this.storyTutorial.finish();
          return;
        }
        this.storyTutorial.handleKeyDown(e.code);
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        this.input.jump = true;
        this.input.jumpPressed = true;
      }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK' || e.code === 'KeyX') {
        this.input.dash = true;
        this.input.dashPressed = true;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.state === 'playing' || this.state === 'paused') {
          this.togglePause();
        } else if (this.state === 'start' && this.ui.activeMenuSubscreen && e.code === 'Escape') {
          this.ui.closeSubscreen();
        }
      } else if (e.code === 'KeyR' && this.state === 'playing') {
        this.restartCurrentLevel();
      } else if (e.code === 'KeyM') {
        this.toggleMute();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (this.state === 'story') {
        this.storyTutorial.handleKeyUp(e.code);
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.input.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.input.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') this.input.jump = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK' || e.code === 'KeyX') {
        this.input.dash = false;
      }
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    this.ui.updateTouchVisibility(this.state === 'playing');
  }

  startLoop() {
    this._lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;
      this.update(dt);
      this.render();
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  openStoryIntro() {
    this.audio.playClick();
    this.state = 'story';
    this.audio.updateWindIntensity(0, false);
    this.ui.showScreen('story');
    this.storyTutorial.start();
  }

  startNewGame() {
    this.startLevel(0);
  }

  startLevel(index = 0) {
    this.storyTutorial.stop();
    this.audio.playClick();
    this.levelIndex = index;
    this.totalCoresCollected = 0;
    this.sectorsCleared = 0;
    this.loadLevel(index, true);
    this.state = 'playing';
    this.ui.showScreen('playing');
  }

  loadLevel(index, fullResetLives = false) {
    this.levelIndex = index;
    this.level = createLevel(index);
    if (fullResetLives) {
      this.player.fullReset(this.level.spawn.x, this.level.spawn.y);
    } else {
      this.player.spawnX = this.level.spawn.x;
      this.player.spawnY = this.level.spawn.y;
      this.player.resetPosition(this.level.spawn.x, this.level.spawn.y);
    }
    this.particles.clear();
    this.levelTime = 0;
    this.peakWind = 0;
    this.camera.x = 0;
    this.camera.y = 0;
    this._syncHUD();
  }

  restartCurrentLevel() {
    this.audio.playClick();
    this.loadLevel(this.levelIndex, true);
    this.state = 'playing';
    this.ui.showScreen('playing');
  }

  advanceLevel() {
    this.audio.playClick();
    if (this.levelIndex + 1 < LEVEL_DEFINITIONS.length) {
      this.loadLevel(this.levelIndex + 1, false);
      this.state = 'playing';
      this.ui.showScreen('playing');
    } else {
      this.state = 'victory';
      this.ui.showScreen('victory', {
        sectorsCleared: this.sectorsCleared,
        totalSectors: LEVEL_DEFINITIONS.length,
        totalCoresCollected: this.totalCoresCollected,
      });
    }
  }

  returnToMenu() {
    this.audio.playClick();
    this.state = 'start';
    this.audio.updateWindIntensity(0, false);
    this.ui.showScreen('start');
  }

  togglePause() {
    this.audio.playClick();
    if (this.state === 'playing') {
      this.state = 'paused';
      this.audio.updateWindIntensity(0, false);
      this.ui.showScreen('paused', { sectorName: this.level.name });
    } else if (this.state === 'paused') {
      this.resumeGame();
    }
  }

  resumeGame() {
    this.audio.playClick();
    this.state = 'playing';
    this.ui.showScreen('playing');
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this.ui.setMuted(muted);
    if (!muted) this.audio.playClick();
  }

  cycleSnowMode() {
    this.audio.playClick();
    const order = ['high', 'low', 'off'];
    const next = order[(order.indexOf(this.settings.snowMode) + 1) % order.length];
    this.settings.snowMode = next;
    this.ui.setSettingsUI({
      volume: this.audio.volume,
      snowMode: this.settings.snowMode,
      shakeEnabled: this.settings.shakeEnabled,
    });
  }

  toggleShake() {
    this.audio.playClick();
    this.settings.shakeEnabled = !this.settings.shakeEnabled;
    this.ui.setSettingsUI({
      volume: this.audio.volume,
      snowMode: this.settings.snowMode,
      shakeEnabled: this.settings.shakeEnabled,
    });
  }

  _handleDamage(respawnOnHit = false) {
    const damaged = this.player.takeDamage(this.particles, this.audio);
    if (!damaged) return;

    if (this.settings.shakeEnabled) {
      this.shakeTimer = 0.22;
    }

    if (this.player.lives <= 0) {
      this.state = 'gameOver';
      this.audio.updateWindIntensity(0, false);
      this.ui.showScreen('gameOver', {
        sectorsCleared: this.sectorsCleared,
        totalSectors: LEVEL_DEFINITIONS.length,
        totalCoresCollected: this.totalCoresCollected,
      });
    } else if (respawnOnHit) {
      this.player.resetPosition(this.level.spawn.x, this.level.spawn.y);
      this.player.invulnTimer = 1.1;
    }
  }

  update(dt) {
    this._updateSnow(dt);

    if (this.state === 'start' || this.state === 'story') {
      this.labBackdrop.update(dt);
    }

    if (this.state === 'story') {
      this.storyTutorial.update(dt);
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.state !== 'playing') {
      this.input.jumpPressed = false;
      this.input.dashPressed = false;
      return;
    }

    this.levelTime += dt;
    this.level.update(dt);
    this.player.update(dt, this.input, this.physics, this.level, this.particles, this.audio);
    this.particles.update(dt);

    // Clear one-frame edge triggers
    this.input.jumpPressed = false;
    this.input.dashPressed = false;

    this.peakWind = Math.max(this.peakWind, this.player.localWindSpeed);
    this.audio.updateWindIntensity(clamp(this.player.localWindSpeed / 22, 0, 1), true);

    // Collect cryo-cores
    for (const core of this.level.cores) {
      if (core.hitsBody(this.player)) {
        core.collected = true;
        this.totalCoresCollected += 1;
        this.audio.playCollect();
        this.particles.emit(core.x, core.y, 16, {
          color: '#5eead4',
          speedMin: 50,
          speedMax: 160,
          gravity: 80,
        });
      }
    }

    // Check hazards
    for (const spike of this.level.spikes) {
      if (spike.hitsBody(this.player)) {
        this._handleDamage(false);
        this.player.vy = -320;
        break;
      }
    }

    if (this.state === 'playing') {
      for (const anem of this.level.anemometers) {
        if (anem.hitsBody(this.player)) {
          this._handleDamage(false);
          const pushDir = this.player.x + this.player.w * 0.5 < anem.x ? -1 : 1;
          this.player.vx = pushDir * 240;
          this.player.vy = -260;
          break;
        }
      }
    }

    if (this.state === 'playing') {
      for (const emp of this.level.emps) {
        if (emp.hitsBody(this.player)) {
          this._handleDamage(false);
          const pushDir = this.player.x + this.player.w * 0.5 < emp.x ? -1 : 1;
          this.player.vx = pushDir * 220;
          this.player.vy = -220;
          break;
        }
      }
    }

    // Fall into abyss
    if (this.state === 'playing' && this.player.y > this.level.height + 55) {
      this._handleDamage(true);
    }

    // Check beacon completion
    if (
      this.state === 'playing' &&
      this.level.isBeaconUnlocked &&
      this.level.goal.hitsBody(this.player)
    ) {
      this.sectorsCleared = Math.max(this.sectorsCleared, this.levelIndex + 1);
      this.audio.playLevelComplete();
      this.audio.updateWindIntensity(0, false);

      if (this.levelIndex + 1 >= LEVEL_DEFINITIONS.length) {
        this.state = 'victory';
        this.ui.showScreen('victory', {
          sectorsCleared: this.sectorsCleared,
          totalSectors: LEVEL_DEFINITIONS.length,
          totalCoresCollected: this.totalCoresCollected,
        });
      } else {
        this.state = 'levelComplete';
        this.ui.showScreen('levelComplete', {
          sectorName: this.level.name,
          cores: this.level.collectedCores,
          totalCores: this.level.totalCores,
          time: this.levelTime,
          peakWind: this.peakWind,
        });
      }
    }

    // Smooth camera tracking
    const targetCamX = clamp(
      this.player.x + this.player.w * 0.5 - LOGICAL_WIDTH * 0.38,
      0,
      Math.max(0, this.level.width - LOGICAL_WIDTH)
    );
    const targetCamY = clamp(
      this.player.y + this.player.h * 0.5 - LOGICAL_HEIGHT * 0.55,
      0,
      Math.max(0, this.level.height - LOGICAL_HEIGHT)
    );
    this.camera.x = lerp(this.camera.x, targetCamX, clamp(8 * dt, 0, 1));
    this.camera.y = lerp(this.camera.y, targetCamY, clamp(8 * dt, 0, 1));

    this._syncHUD();
  }

  _updateSnow(dt) {
    const windShift = (this.level?.ambientWind?.x || 20) * 0.5;
    for (const flake of this.snowflakes) {
      flake.x += (flake.speedX + windShift) * dt;
      flake.y += flake.speedY * dt;
      if (flake.y > LOGICAL_HEIGHT) {
        flake.y = -4;
        flake.x = Math.random() * LOGICAL_WIDTH;
      }
      if (flake.x < 0) flake.x += LOGICAL_WIDTH;
      if (flake.x > LOGICAL_WIDTH) flake.x -= LOGICAL_WIDTH;
    }
  }

  _syncHUD() {
    this.ui.updateHUD({
      levelIndex: this.levelIndex,
      totalLevels: LEVEL_DEFINITIONS.length,
      cores: this.level.collectedCores,
      totalCores: this.level.totalCores,
      windSpeed: this.player.localWindSpeed,
      lives: this.player.lives,
      dashCharge: this.player.dashCharge,
    });
  }

  render() {
    const ctx = this.ctx;
    const scaleX = this.canvas.width / LOGICAL_WIDTH;
    const scaleY = this.canvas.height / LOGICAL_HEIGHT;

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    if (this.state === 'start' || this.state === 'story') {
      this.labBackdrop.draw(ctx);
      this._drawSnow(ctx);
      ctx.restore();
      return;
    }

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    sky.addColorStop(0, '#040d1a');
    sky.addColorStop(0.55, '#0b2239');
    sky.addColorStop(1, '#102f4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Parallax mountain ridge
    this._drawMountains(ctx);

    // Ambient snowfall
    this._drawSnow(ctx);

    // World space transform with optional impact shake
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 : 0;

    ctx.save();
    ctx.translate(-this.camera.x + shakeX, -this.camera.y + shakeY);

    this.level.draw(ctx);
    this.player.draw(ctx);
    this.particles.draw(ctx);

    ctx.restore();

    // Subtle sector label in bottom-left of canvas
    if (this.state === 'playing') {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.fillText(this.level.name, 14, LOGICAL_HEIGHT - 12);
    }

    ctx.restore();
  }

  _drawSnow(ctx) {
    if (this.settings.snowMode === 'off') return;
    const limit = this.settings.snowMode === 'low' ? 36 : this.snowflakes.length;

    for (let i = 0; i < limit; i++) {
      const flake = this.snowflakes[i];
      ctx.fillStyle = flake.glow ? 'rgba(94, 234, 212, 0.65)' : 'rgba(224, 242, 254, 0.55)';
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawMountains(ctx) {
    const offset = -(this.camera.x * 0.18) % 320;
    ctx.fillStyle = '#071728';
    ctx.beginPath();
    ctx.moveTo(0, LOGICAL_HEIGHT);
    for (let x = offset - 320; x <= LOGICAL_WIDTH + 320; x += 160) {
      ctx.lineTo(x + 80, 290);
      ctx.lineTo(x + 160, 410);
    }
    ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
}
