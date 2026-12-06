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
      up: false,
      down: false,
      jump: false,
      dash: false,
      jumpPressed: false,
      dashPressed: false,
    };

    this.equipmentInput = {
      rotorLeft: false,
      rotorRight: false,
      valveOpen: false,
      valveClose: false,
    };

    this.nearestEquipment = null;
    this.hoveredEquipment = null;
    this.selectedEquipment = null;
    this.engagedEquipment = null;
    this.dragTarget = null;
    this.dragLastWorld = null;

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
      onEquipmentHold: (key, isDown) => {
        this.audio.unlock();
        this.equipmentInput[key] = isDown;
      },
      onEquipmentInteract: () => {
        this.audio.unlock();
        this.interactWithEquipment(false);
      },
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
    this._bindPointer();
    this.resize();
  }

  _clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const lx = ((clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_WIDTH;
    const ly = ((clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_HEIGHT;
    return {
      x: lx + this.camera.x,
      y: ly + this.camera.y,
    };
  }

  _findInteractableAt(wx, wy) {
    const items = this.level?.interactables || [];
    for (let i = items.length - 1; i >= 0; i--) {
      if (items[i].containsPoint(wx, wy)) return items[i];
    }
    return null;
  }

  _bindPointer() {
    this.canvas.addEventListener('pointermove', (e) => {
      if (this.state !== 'playing') {
        this.canvas.style.cursor = 'default';
        this.hoveredEquipment = null;
        return;
      }

      const world = this._clientToWorld(e.clientX, e.clientY);
      this.hoveredEquipment = this._findInteractableAt(world.x, world.y);
      this.canvas.style.cursor = this.hoveredEquipment || this.dragTarget ? 'pointer' : 'default';

      if (this.dragTarget && this.dragLastWorld) {
        const dx = world.x - this.dragLastWorld.x;
        const dy = world.y - this.dragLastWorld.y;
        if (this.dragTarget.kind === 'rotor') {
          this.dragTarget.rotateBy(dx * 0.014);
        } else if (this.dragTarget.kind === 'valve') {
          this.dragTarget.adjust(-dy * 0.014);
        }
        this.dragLastWorld = world;
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return;
      this.audio.unlock();
      const world = this._clientToWorld(e.clientX, e.clientY);
      const hit = this._findInteractableAt(world.x, world.y);
      if (!hit) {
        this.engagedEquipment = null;
        return;
      }

      this.selectedEquipment = hit;
      if (hit.kind === 'switch') {
        hit.toggle();
        this.audio.playCollect();
        this.particles.emit(hit.x + hit.w * 0.5, hit.y + 12, 10, {
          color: hit.active ? '#5eead4' : '#fb7185',
          speedMin: 40,
          speedMax: 120,
        });
      } else if (hit.kind === 'rotor') {
        const clickSide = world.x < hit.x ? -0.25 : 0.25;
        hit.rotateBy(clickSide);
        this.audio.playClick();
        this.dragTarget = hit;
        this.dragLastWorld = world;
      } else if (hit.kind === 'valve') {
        hit.toggle();
        this.audio.playClick();
        this.dragTarget = hit;
        this.dragLastWorld = world;
      }
    });

    const endDrag = () => {
      this.dragTarget = null;
      this.dragLastWorld = null;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    this.canvas.addEventListener('wheel', (e) => {
      if (this.state !== 'playing' || !this.hoveredEquipment) return;
      e.preventDefault();
      this.audio.unlock();
      const delta = e.deltaY < 0 ? 0.16 : -0.16;
      if (this.hoveredEquipment.kind === 'rotor') {
        this.hoveredEquipment.rotateBy(delta);
        this.selectedEquipment = this.hoveredEquipment;
      } else if (this.hoveredEquipment.kind === 'valve') {
        this.hoveredEquipment.adjust(delta);
        this.selectedEquipment = this.hoveredEquipment;
      }
    }, { passive: false });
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
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.input.up = true;
        if (!this.engagedEquipment) {
          this.input.jump = true;
          this.input.jumpPressed = true;
        }
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.input.down = true;
      }
      if (e.code === 'Space') {
        const interacted = this.interactWithEquipment(true);
        if (!interacted) {
          this.input.jump = true;
          this.input.jumpPressed = true;
        }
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
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        this.input.up = false;
        this.input.jump = false;
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.input.down = false;
      }
      if (e.code === 'Space') {
        this.input.jump = false;
      }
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
    this.nearestEquipment = null;
    this.hoveredEquipment = null;
    this.selectedEquipment = this.level.interactables[0] || null;
    this.engagedEquipment = null;
    this.dragTarget = null;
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

  _clearInputs() {
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.jump = false;
    this.input.dash = false;
    this.equipmentInput.rotorLeft = false;
    this.equipmentInput.rotorRight = false;
    this.equipmentInput.valveOpen = false;
    this.equipmentInput.valveClose = false;
    this.dragTarget = null;
  }

  returnToMenu() {
    this.audio.playClick();
    this._clearInputs();
    this.engagedEquipment = null;
    this.state = 'start';
    this.audio.updateWindIntensity(0, false);
    this.ui.showScreen('start');
  }

  togglePause() {
    this.audio.playClick();
    if (this.state === 'playing') {
      this._clearInputs();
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

  interactWithEquipment(allowPassThroughJump = false) {
    if (this.state !== 'playing') return false;

    if (this.engagedEquipment) {
      this.engagedEquipment = null;
      this.audio.playClick();
      return true;
    }

    const target = this.nearestEquipment || (!allowPassThroughJump ? this.selectedEquipment : null);
    if (!target) return false;

    this.selectedEquipment = target;
    if (target.kind === 'switch') {
      target.toggle();
      this.audio.playCollect();
      this.particles.emit(target.x + target.w * 0.5, target.y + 12, 10, {
        color: target.active ? '#5eead4' : '#fb7185',
        speedMin: 40,
        speedMax: 120,
      });
      return true;
    }

    if (target.kind === 'rotor' || target.kind === 'valve') {
      this.engagedEquipment = target;
      this.audio.playClick();
      return true;
    }
    return false;
  }

  _updateEquipmentInteraction(dt) {
    let closest = null;
    let bestDist = 92;
    for (const item of this.level.interactables) {
      const d = item.distanceToBody(this.player);
      if (d < bestDist) {
        bestDist = d;
        closest = item;
      }
    }
    this.nearestEquipment = closest;
    if (closest && !this.engagedEquipment) {
      this.selectedEquipment = closest;
    }

    if (this.engagedEquipment && this.engagedEquipment.distanceToBody(this.player) > 125) {
      this.engagedEquipment = null;
    }

    const rotorTarget =
      this.engagedEquipment?.kind === 'rotor'
        ? this.engagedEquipment
        : this.selectedEquipment?.kind === 'rotor'
          ? this.selectedEquipment
          : this.level.rotors[0] || null;

    const valveTarget =
      this.engagedEquipment?.kind === 'valve'
        ? this.engagedEquipment
        : this.selectedEquipment?.kind === 'valve'
          ? this.selectedEquipment
          : this.level.valves[0] || null;

    // Clickable button hold controls
    if (rotorTarget) {
      if (this.equipmentInput.rotorLeft) rotorTarget.rotateBy(-1.45 * dt);
      if (this.equipmentInput.rotorRight) rotorTarget.rotateBy(1.45 * dt);
    }
    if (valveTarget) {
      if (this.equipmentInput.valveOpen) valveTarget.adjust(1.15 * dt);
      if (this.equipmentInput.valveClose) valveTarget.adjust(-1.15 * dt);
    }

    // Keyboard controls when engaged or closing nearby valve with S/Down
    if (this.engagedEquipment) {
      if (this.engagedEquipment.kind === 'rotor') {
        if (this.input.left) this.engagedEquipment.rotateBy(-1.45 * dt);
        if (this.input.right) this.engagedEquipment.rotateBy(1.45 * dt);
      } else if (this.engagedEquipment.kind === 'valve') {
        if (this.input.up) this.engagedEquipment.adjust(1.15 * dt);
        if (this.input.down) this.engagedEquipment.adjust(-1.15 * dt);
      }
    } else if (valveTarget && this.input.down) {
      valveTarget.adjust(-1.15 * dt);
    }

    const displayTarget = this.engagedEquipment || this.nearestEquipment || this.selectedEquipment;
    this.ui.updateEquipmentTarget(
      displayTarget ? displayTarget.getStatusText() : 'NONE',
      Boolean(this.engagedEquipment)
    );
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
    this._updateEquipmentInteraction(dt);
    this.level.update(dt);

    const playerInput = this.engagedEquipment
      ? { left: false, right: false, jump: false, dash: false, jumpPressed: false, dashPressed: false }
      : this.input;
    this.player.update(dt, playerInput, this.physics, this.level, this.particles, this.audio);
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

  _getActiveTower() {
    const ref = this.engagedEquipment || this.nearestEquipment || this.selectedEquipment;
    if (ref) {
      if (ref.kind === 'rotor') {
        const idx = this.level.rotors.indexOf(ref);
        const match = this.level.towers.find((t) => t.rotorIndex === idx);
        if (match) return match;
      } else if (ref.kind === 'valve') {
        const idx = this.level.valves.indexOf(ref);
        const match = this.level.towers.find((t) => t.valveIndex === idx);
        if (match) return match;
      }
    }
    return this.level.towers[0] || null;
  }

  _syncHUD() {
    const tower = this._getActiveTower();
    const windPercent = tower ? Math.round(tower.displayPercent) : this.level.averageWindPercent;
    const windColor = tower ? tower.getIndicatorState().color : '#38bdf8';

    this.ui.updateHUD({
      levelIndex: this.levelIndex,
      totalLevels: LEVEL_DEFINITIONS.length,
      cores: this.level.collectedCores,
      totalCores: this.level.totalCores,
      balancedTowers: this.level.balancedTowers,
      totalTowers: this.level.totalTowers,
      windPercent,
      windColor,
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

    this.level.draw(ctx, {
      nearest: this.nearestEquipment,
      hovered: this.hoveredEquipment,
      engaged: this.engagedEquipment,
    });
    this.player.draw(ctx);
    this.particles.draw(ctx);

    // Contextual in-world interaction prompt
    const promptItem = this.engagedEquipment || this.nearestEquipment;
    if (promptItem && this.state === 'playing') {
      const px = promptItem.x + (promptItem.w ? promptItem.w * 0.5 : 0);
      const py = promptItem.y - (promptItem.radius ? promptItem.radius + 28 : 26);
      let msg = '[SPACE] INTERACT';
      if (this.engagedEquipment) {
        msg = promptItem.kind === 'rotor'
          ? '[A/D] ROTATE • [SPACE] EXIT'
          : '[W/S] VALVE • [SPACE] EXIT';
      } else if (promptItem.kind === 'switch') {
        msg = '[SPACE / CLICK] TOGGLE SWITCH';
      } else if (promptItem.kind === 'rotor') {
        msg = '[SPACE] ENGAGE ROTOR';
      } else if (promptItem.kind === 'valve') {
        msg = '[SPACE] CONTROL VALVE';
      }

      ctx.save();
      ctx.font = '700 10px monospace';
      const tw = ctx.measureText(msg).width + 14;
      ctx.fillStyle = 'rgba(4, 15, 28, 0.88)';
      ctx.strokeStyle = this.engagedEquipment ? '#fbbf24' : '#5eead4';
      ctx.lineWidth = 1.2;
      ctx.fillRect(px - tw * 0.5, py - 12, tw, 18);
      ctx.strokeRect(px - tw * 0.5, py - 12, tw, 18);
      ctx.fillStyle = this.engagedEquipment ? '#fbbf24' : '#e0f2fe';
      ctx.textAlign = 'center';
      ctx.fillText(msg, px, py);
      ctx.restore();
    }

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
