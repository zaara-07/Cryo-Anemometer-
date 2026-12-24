const LOGICAL_WIDTH = 960;
const LOGICAL_HEIGHT = 540;

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.audio = new AudioManager();
    this.physics = new PhysicsEngine();
    this.particles = new ParticleSystem();
    this.labBackdrop = new CryoLabBackdrop(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.facilityBackdrop = new CryoFacilityBackdrop(LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.progress = new ProgressStore(LEVEL_DEFINITIONS.length);

    this.state = 'start'; // 'start' | 'story' | 'levelIntro' | 'playing' | 'paused' | 'levelComplete' | 'victory' | 'gameOver'
    this.hasSeenIntro = this.progress.completedCount > 0 || this.progress.data.unlockedCount > 1;
    this.levelIndex = 0;
    this.level = createLevel(0);
    this.player = new Player(this.level.spawn?.x ?? 80, this.level.spawn?.y ?? 400);

    this.camera = { x: 0, y: 0 };
    this.shakeTimer = 0;
    this.ruleTransitionTimer = 0;
    this.ruleTransitionDuration = 2.4;
    this.ruleFeedbackTimer = 0;
    this.ruleFeedbackText = '';
    this.levelTime = 0;
    this.peakWind = 0;
    this.obstacleHits = 0;
    this.incorrectAdjustments = 0;
    this._stabilitySampleSum = 0;
    this._stabilitySampleCount = 0;
    this._adjustWrongTimer = 0;
    this._adjustPenaltyCooldown = 0;
    this.totalCoresCollected = 0;
    this.sectorsCleared = this.progress.completedCount;
    this._outcomeResolved = false;

    this.settings = this._loadSettings();

    this.snowflakes = Array.from({ length: 90 }, () => ({
      x: Math.random() * LOGICAL_WIDTH,
      y: Math.random() * LOGICAL_HEIGHT,
      r: 1 + Math.random() * 2.4,
      speedY: 18 + Math.random() * 38,
      speedX: -14 + Math.random() * 28,
      glow: Math.random() < 0.25,
    }));

    // Pre-allocated ambient wind stream motes (single-batch draw, zero allocations per frame)
    this.windMotes = Array.from({ length: 24 }, () => ({
      x: Math.random() * LOGICAL_WIDTH,
      y: 35 + Math.random() * (LOGICAL_HEIGHT - 70),
      len: 14 + Math.random() * 22,
      speedScale: 0.7 + Math.random() * 0.65,
    }));
    this.levelTransition = { timer: 0, duration: 0.55, label: '' };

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
    this.hoveredGridCell = null;
    this.gridSuccessPending = false;
    this.dragTarget = null;
    this.dragLastWorld = null;

    this.ui = new UIManager({
      onStart: () => this.startLevel(0),
      onOpenStory: () => this.openStoryIntro(),
      onSelectLevel: (idx) => this.startLevel(idx),
      onOpenLevels: () => {
        this.ui.populateLevels(LEVEL_DEFINITIONS, this.progress);
      },
      onMenuNavigate: () => this.audio.playClick(),
      onResume: () => this.resumeGame(),
      onStartLoadedLevel: () => this.startLoadedLevel(),
      onRestartLevel: () => this.restartCurrentLevel(),
      onNextLevel: () => this.advanceLevel(),
      onRetryGame: () => this.startNewGame(),
      onMainMenu: () => this.returnToMenu(),
      onTogglePause: () => this.togglePause(),
      onOpenInGameSettings: () => this.openInGameSettings(),
      onSettingsClose: () => this.handleSettingsClose(),
      onToggleMute: () => this.toggleMute(),
      onToggleMusicMute: () => this.toggleMusicMute(),
      onToggleSfxMute: () => this.toggleSfxMute(),
      onVolumeChange: (val) => this.audio.setVolume(val),
      onMusicVolumeChange: (val) => this.audio.setMusicVolume(val),
      onSfxVolumeChange: (val) => this.audio.setSfxVolume(val),
      onToggleSnow: () => this.cycleSnowMode(),
      onToggleShake: () => this.toggleShake(),
      onResetProgress: () => this.resetAllProgress(),
      onEquipmentHold: (key, isDown) => {
        this.audio.unlock();
        this.equipmentInput[key] = isDown;
      },
      onEquipmentInteract: () => {
        this.audio.unlock();
        this.interactWithEquipment(false);
      },
      onRuleAcknowledge: () => {
        this.audio.playClick();
        this.ruleTransitionTimer = 0;
        this.ui.hideRuleChangeBanner();
      },
      onTouchInput: (key, isDown, triggerKey) => {
        this.audio.unlock();
        if (isDown && this.state === 'playing' && this.level?.isTutorialGrid) {
          if (key === 'left') this._handleGridMove(-1, 0);
          else if (key === 'right') this._handleGridMove(1, 0);
          else if (key === 'jump') this._handleGridMove(0, -1);
          else if (key === 'dash') this._handleGridMove(0, 1);
          return;
        }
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

    this.ui.populateLevels(LEVEL_DEFINITIONS, this.progress);
    this.ui.setMuted(this.audio.muted);
    this._syncSettingsUI();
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
      if (this.level?.isTutorialGrid) {
        const cell = this.level.getCellAtWorld(world.x, world.y);
        this.hoveredGridCell = cell;
        const isAdj = cell && Math.abs(cell.r - this.level.playerRow) + Math.abs(cell.c - this.level.playerCol) === 1;
        this.canvas.style.cursor = isAdj ? 'pointer' : 'default';
        return;
      }

      this.hoveredEquipment = this._findInteractableAt(world.x, world.y);
      this.canvas.style.cursor = this.hoveredEquipment || this.dragTarget ? 'pointer' : 'default';

      if (this.dragTarget && this.dragLastWorld) {
        const dx = world.x - this.dragLastWorld.x;
        const dy = world.y - this.dragLastWorld.y;
        const prevMetric = this._measureEquipmentMetric(this.dragTarget);
        if (this.dragTarget.kind === 'rotor') {
          if (Math.abs(dx) > 0.5 && this.dragTarget.rotateBy(dx * 0.014)) {
            this.audio.playRotorRotate();
          }
        } else if (this.dragTarget.kind === 'valve') {
          if (Math.abs(dy) > 0.5 && this.dragTarget.adjust(-dy * 0.014)) {
            this.audio.playValve(this.dragTarget.targetOpen);
          }
        }
        this._trackAdjustmentQuality(this.dragTarget, prevMetric, 0.016);
        this.dragLastWorld = world;
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing') return;
      this.audio.unlock();
      if (this.ruleTransitionTimer > 0) {
        this.ruleTransitionTimer = 0;
        this.ui.hideRuleChangeBanner();
        return;
      }

      const world = this._clientToWorld(e.clientX, e.clientY);
      if (this.level?.isTutorialGrid) {
        if (this.gridSuccessPending) return;
        const cell = this.level.getCellAtWorld(world.x, world.y);
        if (cell) {
          this._processGridMoveResult(this.level.tryMoveTo(cell.r, cell.c));
        }
        return;
      }

      for (const core of this.level.cores) {
        if (core.containsPoint(world.x, world.y)) {
          const dist = Math.hypot(
            core.x - (this.player.x + this.player.w * 0.5),
            core.y - (this.player.y + this.player.h * 0.5)
          );
          if (dist <= 185) {
            this._handleTileTouch(core);
            return;
          }
        }
      }

      const hit = this._findInteractableAt(world.x, world.y);
      if (!hit) {
        this.engagedEquipment = null;
        return;
      }

      this.selectedEquipment = hit;
      if (hit.kind === 'powerCore') {
        this._activateCentralCore(hit);
      } else if (hit.kind === 'switch') {
        this._toggleSwitch(hit);
      } else if (hit.kind === 'rotor' || hit.kind === 'valve') {
        if (hit.isShutdown()) {
          this._notifyControlShutdown(hit);
        } else if (hit.kind === 'rotor') {
          const clickSide = world.x < hit.x ? -0.25 : 0.25;
          if (hit.rotateBy(clickSide)) this.audio.playRotorRotate();
          this.dragTarget = hit;
          this.dragLastWorld = world;
        } else {
          if (hit.toggle()) this.audio.playValve(hit.targetOpen);
          this.dragTarget = hit;
          this.dragLastWorld = world;
        }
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
      const ctrl = this.hoveredEquipment;
      const delta = e.deltaY < 0 ? 0.16 : -0.16;
      const prevMetric = this._measureEquipmentMetric(ctrl);
      if (ctrl.kind === 'rotor') {
        if (ctrl.isShutdown()) {
          this._notifyControlShutdown(ctrl);
        } else if (ctrl.rotateBy(delta)) {
          this.audio.playRotorRotate();
          this._trackAdjustmentQuality(ctrl, prevMetric, 0.08);
          this.selectedEquipment = ctrl;
        }
      } else if (ctrl.kind === 'valve') {
        if (ctrl.isShutdown()) {
          this._notifyControlShutdown(ctrl);
        } else if (ctrl.adjust(delta)) {
          this.audio.playValve(ctrl.targetOpen);
          this._trackAdjustmentQuality(ctrl, prevMetric, 0.08);
          this.selectedEquipment = ctrl;
        }
      }
    }, { passive: false });
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (this.state === 'levelComplete' && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
        e.preventDefault();
        this.advanceLevel();
        return;
      }

      if (this.state === 'levelIntro') {
        if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
          e.preventDefault();
          this.startLoadedLevel();
          return;
        }
        if (e.code === 'Escape') {
          e.preventDefault();
          this.returnToMenu();
          return;
        }
        return;
      }

      if (this.state === 'story') {
        if (e.code === 'Escape') {
          this.storyTutorial.finish();
          return;
        }
        this.storyTutorial.handleKeyDown(e.code);
        return;
      }

      if (this.state === 'playing' && this.level?.isTutorialGrid) {
        if (this.ruleTransitionTimer > 0 && (e.code === 'Space' || e.code === 'Enter')) {
          this.ruleTransitionTimer = 0;
          this.ui.hideRuleChangeBanner();
          return;
        }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this._handleGridMove(-1, 0); return; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { this._handleGridMove(1, 0); return; }
        if (e.code === 'ArrowUp' || e.code === 'KeyW') { this._handleGridMove(0, -1); return; }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') { this._handleGridMove(0, 1); return; }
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
        if (this.state === 'playing' && this.ruleTransitionTimer > 0) {
          this.ruleTransitionTimer = 0;
          this.ui.hideRuleChangeBanner();
          return;
        }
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
        if (this.ui.activeMenuSubscreen && e.code === 'Escape') {
          this.ui.closeSubscreen();
        } else if (this.state === 'playing' || this.state === 'paused') {
          this.togglePause();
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
    if (index < 0 || index >= LEVEL_DEFINITIONS.length || !this.progress.isUnlocked(index)) {
      this.audio.playError();
      return false;
    }
    this.storyTutorial.stop();
    this.audio.playClick();
    this.levelIndex = index;
    this.totalCoresCollected = 0;
    this.sectorsCleared = this.progress.completedCount;
    this._outcomeResolved = false;
    this.loadLevel(index, true);
    this.state = 'playing';
    this.ui.showScreen('playing', this._playingScreenData());
    this.resize();
    this._triggerLevelTransition(this.level.name);
    return true;
  }

  _triggerLevelTransition(label = '') {
    this.levelTransition.timer = this.levelTransition.duration;
    this.levelTransition.label = label;
  }

  _playingScreenData() {
    return {
      isTutorialGrid: Boolean(this.level.isTutorialGrid),
      isTrainingRoom: Boolean(this.level.isTrainingRoom),
      hideRuleAndCores: Boolean(this.level.isTowerOnlyLevel),
      hasEnergyLimit: Boolean(this.level.hasEnergyBar || this.level.hasEnergyLimit),
      hasEmp: Boolean(this.level.emps && this.level.emps.length > 0),
    };
  }

  loadLevel(index, fullResetLives = false) {
    this.levelIndex = index;
    this.level = createLevel(index);
    if (!this.level.isTutorialGrid) {
      if (fullResetLives) {
        this.player.fullReset(this.level.spawn.x, this.level.spawn.y);
      } else {
        this.player.spawnX = this.level.spawn.x;
        this.player.spawnY = this.level.spawn.y;
        this.player.resetPosition(this.level.spawn.x, this.level.spawn.y);
      }
    }
    this.particles.clear();
    this.nearestEquipment = null;
    this.hoveredEquipment = null;
    this.hoveredGridCell = null;
    this.gridSuccessPending = false;
    this.selectedEquipment = this.level.interactables[0] || null;
    this.engagedEquipment = null;
    this.lastUsedSwitch = null;
    this.dragTarget = null;
    this._adjustWrongTimer = 0;
    this._adjustPenaltyCooldown = 0;
    this.ruleTransitionTimer = 0;
    this.ruleFeedbackTimer = 0;
    this.ruleFeedbackText = '';
    this.levelTime = 0;
    this.peakWind = 0;
    this.obstacleHits = 0;
    this.incorrectAdjustments = 0;
    this._stabilitySampleSum = 0;
    this._stabilitySampleCount = 0;
    this._outcomeResolved = false;
    this.camera.x = 0;
    this.camera.y = 0;
    this.ui.hideRuleChangeBanner();
    if (!this.level.isTowerOnlyLevel) {
      this._applyRuleChange(this.level.activeRule.id, this.level.stage, false);
    }
    if (this.level.startHint) {
      this.ruleFeedbackText = this.level.startHint;
      this.ruleFeedbackTimer = 7.0;
    }
    this._syncHUD();
  }

  _applyRuleChange(ruleId, stage, withGracePause = true) {
    const rule = this.level.applyRule(ruleId, stage, withGracePause);
    this.ui.updateRule(stage, this.level.totalStages, rule);

    if (withGracePause) {
      this.ruleTransitionTimer = this.ruleTransitionDuration;
      this._clearInputs();
      this.audio.playLevelComplete();
      this.ui.showRuleChangeBanner(stage, rule, 1);
      for (const core of this.level.cores) {
        if (!core.collected && core.isValid) {
          this.particles.emit(core.x, core.y, 10, {
            color: '#facc15',
            speedMin: 30,
            speedMax: 95,
            gravity: 0,
          });
        }
      }
    }
  }

  _handleTileTouch(core) {
    if (core.collected) return;
    if (core.isValid) {
      core.collected = true;
      this.totalCoresCollected += 1;
      this.audio.playCollect();
      this.particles.emit(core.x, core.y, 16, {
        color: '#5eead4',
        speedMin: 50,
        speedMax: 160,
        gravity: 80,
      });
    } else if (core.wrongFlashTimer <= 0) {
      core.wrongFlashTimer = 0.6;
      this.audio.playError();
      this.ruleFeedbackTimer = 1.6;
      this.ruleFeedbackText = `Tile ${core.value} skipped — ${this.level.activeRule.title}!`;
      this.particles.emit(core.x, core.y, 8, {
        color: '#ef4444',
        speedMin: 35,
        speedMax: 100,
        gravity: 40,
      });
    }
  }

  _handleGridMove(dc, dr) {
    if (this.state !== 'playing' || !this.level?.isTutorialGrid) return;
    if (this.ruleTransitionTimer > 0 || this.gridSuccessPending) return;
    this._processGridMoveResult(this.level.tryMove(dc, dr));
  }

  _processGridMoveResult(res) {
    if (!res) return;
    if (res.moved) {
      const center = this.level.getCellCenter(this.level.playerRow, this.level.playerCol);
      this.audio.playClick();
      this.particles.emit(center.x, center.y, 10, {
        color: '#5eead4',
        speedMin: 35,
        speedMax: 110,
        gravity: 30,
      });

      if (res.ruleChanged) {
        this._applyRuleChange(res.ruleChanged.ruleId, res.ruleChanged.stage, true);
      }

      if (res.reachedExit) {
        this.gridSuccessPending = true;
        this.totalCoresCollected += 3;
        this.audio.playLevelComplete();
        this.particles.emit(center.x, center.y, 32, {
          color: '#22c55e',
          speedMin: 70,
          speedMax: 230,
          lifeMin: 0.4,
          lifeMax: 1.0,
          gravity: 40,
        });
      }
      this._syncHUD();
    } else if (res.invalid) {
      this.audio.playError();
    }
  }

  _computePerformanceMetrics() {
    const towers = this.level.towers || [];
    const parTimes = [55, 85, 115, 140, 170];
    const parTimeSeconds = parTimes[this.levelIndex] || 100;

    if (towers.length === 0) {
      return {
        rotorAlignmentAvg: 1,
        valveEfficiencyAvg: 1,
        windStabilityRatio: 1,
        parTimeSeconds,
      };
    }

    let alignSum = 0;
    let valveEffSum = 0;
    for (let i = 0; i < towers.length; i++) {
      const t = towers[i];
      alignSum += clamp(t.alignment || 0, 0, 1);

      const valve = t.valveIndex !== null ? this.level.valves[t.valveIndex] : null;
      const open = valve ? valve.openness : 1;
      // Optimal feed openness around 0.65..0.90 without triggering over-pressure Red danger
      const feedScore = t.isBalanced ? 1.0 : clamp(1 - Math.abs(open - 0.76) * 0.9, 0.2, 1);
      valveEffSum += clamp((t.pathEfficiency ?? 1) * feedScore, 0, 1);
    }

    const rotorAlignmentAvg = clamp(alignSum / towers.length, 0, 1);
    const valveEfficiencyAvg = clamp(valveEffSum / towers.length, 0, 1);
    const sampledStability = this._stabilitySampleCount > 0
      ? this._stabilitySampleSum / this._stabilitySampleCount
      : 0;
    const currentBalancedRatio = towers.length > 0 ? this.level.balancedTowers / towers.length : 1;
    const windStabilityRatio = clamp(currentBalancedRatio * 0.6 + sampledStability * 0.4, 0, 1);

    return {
      rotorAlignmentAvg,
      valveEfficiencyAvg,
      windStabilityRatio,
      parTimeSeconds,
    };
  }

  _computeScoreSummary() {
    const perf = this._computePerformanceMetrics();
    return calculateLevelScore({
      isTrainingRoom: Boolean(this.level.isTrainingRoom),
      isTutorialGrid: Boolean(this.level.isTutorialGrid),
      requiresCoreActivation: Boolean(this.level.requiresCoreActivation),
      hasEnergyLimit: Boolean(this.level.hasEnergyLimit),
      energyPercent: this.level.energyPercent,
      rotorAlignmentAvg: perf.rotorAlignmentAvg,
      valveEfficiencyAvg: perf.valveEfficiencyAvg,
      windStabilityRatio: perf.windStabilityRatio,
      obstacleHits: this.obstacleHits,
      incorrectAdjustments: this.incorrectAdjustments,
      parTimeSeconds: perf.parTimeSeconds,
      moves: this.level.moves || 0,
      wrongMoves: this.level.wrongMoves || 0,
      collectedCores: this.level.collectedCores,
      balancedTowers: this.level.balancedTowers,
      lives: this.player.lives,
      timeSeconds: this.levelTime,
    });
  }

  _completeCurrentLevel() {
    if (this.state !== 'playing' || this._outcomeResolved) return false;
    this._outcomeResolved = true;
    this.engagedEquipment = null;
    this._clearInputs();
    this.audio.updateWindIntensity(0, false);

    const { score, stars, starReason, breakdown } = this._computeScoreSummary();

    this.progress.recordCompletion(this.levelIndex, score, stars, this.levelTime);
    this.sectorsCleared = Math.max(
      this.sectorsCleared,
      this.progress.completedCount,
      this.levelIndex + 1
    );
    this.ui.populateLevels(LEVEL_DEFINITIONS, this.progress);

    if (this.levelIndex + 1 >= LEVEL_DEFINITIONS.length) {
      this.state = 'victory';
      this.audio.playVictoryFanfare();
      this.ui.showScreen('victory', {
        score,
        stars,
        starReason,
        breakdown,
        time: this.levelTime,
        unlimitedTime: Boolean(this.level.unlimitedTime),
        sectorsCleared: this.sectorsCleared,
        totalSectors: LEVEL_DEFINITIONS.length,
        totalCoresCollected: this.totalCoresCollected,
      });
    } else {
      this.state = 'levelComplete';
      const nextIndex = this.levelIndex + 1;
      const unlockedNextLevelNum = this.progress.isUnlocked(nextIndex) ? nextIndex + 1 : null;
      this.ui.showScreen('levelComplete', {
        levelNumber: this.levelIndex + 1,
        sectorName: this.level.name,
        unlockedNextLevelNum,
        score,
        stars,
        starReason,
        breakdown,
        cores: this.level.isTowerOnlyLevel ? this.level.balancedTowers : this.level.collectedCores,
        totalCores: this.level.isTowerOnlyLevel ? this.level.totalTowers : this.level.totalCores,
        time: this.levelTime,
        unlimitedTime: Boolean(this.level.unlimitedTime),
        peakWind: this.level.isTutorialGrid ? 100 : this.level.averageWindPercent,
      });
    }
    return true;
  }

  _failCurrentLevel({
    reason = 'Sub-zero turbulence overwhelmed the MK-IV probe.',
    badge = 'SYSTEM CRITICAL',
    energyDepleted = false,
  } = {}) {
    if (this.state !== 'playing' || this._outcomeResolved) return false;
    this._outcomeResolved = true;
    this.engagedEquipment = null;
    this._clearInputs();
    this.state = 'gameOver';
    this.audio.updateWindIntensity(0, false);

    const { score } = this._computeScoreSummary();
    this.ui.showScreen('gameOver', {
      score,
      failureReason: reason,
      failureBadge: badge,
      energyDepleted,
      sectorsCleared: this.sectorsCleared,
      totalSectors: LEVEL_DEFINITIONS.length,
      totalCoresCollected: this.totalCoresCollected,
    });
    return true;
  }

  restartCurrentLevel() {
    this.audio.playClick();
    this.loadLevel(this.levelIndex, true);
    this.state = 'playing';
    this.ui.showScreen('playing', this._playingScreenData());
    this.resize();
    this._triggerLevelTransition(this.level.name);
  }

  advanceLevel() {
    if (this.state !== 'levelComplete') return false;
    const nextIndex = this.levelIndex + 1;
    if (nextIndex < LEVEL_DEFINITIONS.length) {
      if (!this.progress.isUnlocked(nextIndex)) {
        this.progress.recordCompletion(this.levelIndex, 0, 1, this.levelTime);
      }
      this.audio.playClick();
      this._outcomeResolved = false;
      this.loadLevel(nextIndex, true);
      const def = LEVEL_DEFINITIONS[nextIndex];
      const energyText = def.isTrainingRoom
        ? '100% (No Drain)'
        : def.timeLimitSeconds
          ? `100% (${def.timeLimitSeconds}s Limit)`
          : def.hasEnergyLimit
            ? `100% (${def.energyMaxSeconds}s Limit)`
            : '100% (Rechargeable)';
      this.state = 'levelIntro';
      this.ui.showScreen('levelIntro', {
        levelNumber: nextIndex + 1,
        totalLevels: LEVEL_DEFINITIONS.length,
        title: def.name,
        environmentLabel: def.environmentLabel || this.level.environmentLabel,
        description: def.description || '',
        objectiveText: def.objectiveText || 'Stabilize all wind towers.',
        difficulty: def.difficulty || 'Normal',
        energyText,
        hideRuleAndCores: Boolean(this.level.isTowerOnlyLevel),
        hasEnergyLimit: Boolean(this.level.hasEnergyBar || this.level.hasEnergyLimit),
        hasEmp: Boolean(this.level.emps && this.level.emps.length > 0),
      });
      this.resize();
      return true;
    } else {
      this.audio.playClick();
      this.state = 'victory';
      this.ui.showScreen('victory', {
        time: this.levelTime,
        unlimitedTime: Boolean(this.level && this.level.unlimitedTime),
        sectorsCleared: this.sectorsCleared,
        totalSectors: LEVEL_DEFINITIONS.length,
        totalCoresCollected: this.totalCoresCollected,
      });
      return true;
    }
  }

  startLoadedLevel() {
    if (this.state !== 'levelIntro') return false;
    this.audio.playClick();
    this._clearInputs();
    this.state = 'playing';
    this.ui.showScreen('playing', this._playingScreenData());
    this.resize();
    this._triggerLevelTransition(this.level.name);
    return true;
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
    this._settingsReturnState = null;
    this.audio.playClick();
    this._clearInputs();
    this.engagedEquipment = null;
    this.ruleTransitionTimer = 0;
    this.ui.hideRuleChangeBanner();
    this.ui.populateLevels(LEVEL_DEFINITIONS, this.progress);
    this.state = 'start';
    this.audio.updateWindIntensity(0, false);
    this.ui.showScreen('start');
    this.resize();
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

  openInGameSettings() {
    this.audio.playClick();
    if (this.state === 'playing' || this.state === 'paused') {
      this._settingsReturnState = this.state;
      if (this.state === 'playing') {
        this._clearInputs();
        this.state = 'paused';
        this.audio.updateWindIntensity(0, false);
      }
      this.ui.openSubscreen('settings', { keepHudVisible: true });
    }
  }

  handleSettingsClose() {
    if (!this._settingsReturnState) return false;
    const prev = this._settingsReturnState;
    this._settingsReturnState = null;
    if (prev === 'playing') {
      this.resumeGame();
    } else {
      this.state = 'paused';
      this.ui.showScreen('paused', { sectorName: this.level.name });
    }
    return true;
  }

  resumeGame() {
    this.audio.playClick();
    this.state = 'playing';
    this.ui.showScreen('playing', this._playingScreenData());
  }

  _syncSettingsUI() {
    this.ui.setSettingsUI({
      volume: this.audio.volume,
      musicVolume: this.audio.musicVolume,
      sfxVolume: this.audio.sfxVolume,
      musicMuted: this.audio.musicMuted,
      sfxMuted: this.audio.sfxMuted,
      snowMode: this.settings.snowMode,
      shakeEnabled: this.settings.shakeEnabled,
    });
  }

  toggleMute() {
    const muted = this.audio.toggleMute();
    this.ui.setMuted(muted);
    if (!muted) this.audio.playClick();
  }

  toggleMusicMute() {
    this.audio.unlock();
    this.audio.toggleMusicMute();
    this.audio.playClick();
    this._syncSettingsUI();
  }

  toggleSfxMute() {
    this.audio.unlock();
    const sfxMuted = this.audio.toggleSfxMute();
    if (!sfxMuted) this.audio.playClick();
    this._syncSettingsUI();
  }

  _loadSettings() {
    try {
      const raw = localStorage.getItem('cryo_anemometer_settings_v1');
      if (!raw) return { snowMode: 'high', shakeEnabled: true };
      const parsed = JSON.parse(raw);
      const validSnow = ['high', 'low', 'off'].includes(parsed.snowMode) ? parsed.snowMode : 'high';
      return {
        snowMode: validSnow,
        shakeEnabled: parsed.shakeEnabled !== undefined ? Boolean(parsed.shakeEnabled) : true,
      };
    } catch {
      return { snowMode: 'high', shakeEnabled: true };
    }
  }

  _saveSettings() {
    try {
      localStorage.setItem('cryo_anemometer_settings_v1', JSON.stringify(this.settings));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  resetAllProgress() {
    this.audio.playClick();
    this.progress.resetAll();
    this.sectorsCleared = 0;
    this.totalCoresCollected = 0;
    this.hasSeenIntro = false;
    this.ui.populateLevels(LEVEL_DEFINITIONS, this.progress);
  }

  cycleSnowMode() {
    this.audio.playClick();
    const order = ['high', 'low', 'off'];
    const next = order[(order.indexOf(this.settings.snowMode) + 1) % order.length];
    this.settings.snowMode = next;
    this._saveSettings();
    this._syncSettingsUI();
  }

  toggleShake() {
    this.audio.playClick();
    this.settings.shakeEnabled = !this.settings.shakeEnabled;
    this._saveSettings();
    this._syncSettingsUI();
  }

  _handleDamage(respawnOnHit = false, failureReason = null) {
    if (this.state !== 'playing' || this._outcomeResolved) return false;
    const damaged = this.player.takeDamage(this.particles, this.audio);
    if (!damaged) return false;

    if (this.settings.shakeEnabled) {
      this.shakeTimer = 0.22;
    }

    if (this.player.lives <= 0) {
      this._failCurrentLevel({
        reason:
          failureReason ||
          (respawnOnHit
            ? 'Sub-zero abyss fall breached probe containment.'
            : 'Cryogenic obstacle impact breached probe hull integrity.'),
        badge: 'HULL BREACH',
        energyDepleted: false,
      });
    } else if (respawnOnHit) {
      this.player.resetPosition(this.level.spawn.x, this.level.spawn.y);
      this.player.invulnTimer = 1.1;
    }
    return true;
  }

  _activateCentralCore(core) {
    if (this.state !== 'playing' || this._outcomeResolved) return false;
    if (!this.level.areTowersBalanced) {
      this.audio.playLocked();
      this.ruleFeedbackTimer = 2.0;
      this.ruleFeedbackText = `BALANCE ALL ${this.level.totalTowers} TOWERS BEFORE ACTIVATING CORE (${this.level.balancedTowers}/${this.level.totalTowers})`;
      return false;
    }
    if (this.level.coreSequenceActive) return true;

    core.activate();
    this.level.coreSequenceActive = true;
    this.level.coreSequenceTimer = 0;
    this.engagedEquipment = null;
    this._clearInputs();
    this.audio.playCoreActivation();
    this.audio.updateWindIntensity(0, false);

    const cx = core.x + core.w * 0.5;
    const cy = core.y + 44;
    this.particles.emit(cx, cy, 42, {
      color: '#fde047',
      speedMin: 80,
      speedMax: 260,
      lifeMin: 0.5,
      lifeMax: 1.4,
      gravity: 20,
    });
    for (const t of this.level.towers) {
      this.particles.emit(t.x + t.w * 0.5, t.y + 20, 18, {
        color: '#5eead4',
        speedMin: 60,
        speedMax: 190,
        gravity: 30,
      });
    }
    return true;
  }

  _notifyControlShutdown(ctrl) {
    this.audio.playLocked();
    if (this._adjustPenaltyCooldown <= 0) {
      this._adjustPenaltyCooldown = 1.6;
      this.incorrectAdjustments += 1;
      this.level.consumeEnergy(1.5, 'SHUTDOWN CONTROL');
    }
    this.ruleFeedbackTimer = 1.6;
    this.ruleFeedbackText = `${ctrl.label} SYSTEM SHUTDOWN (${ctrl.shutdownTimer.toFixed(1)}s) — OTHER CONTROLS ONLINE`;
    this.particles.emit(ctrl.x, ctrl.y, 8, {
      color: '#fb7185',
      speedMin: 40,
      speedMax: 110,
    });
  }

  _measureEquipmentMetric(ctrl) {
    if (!ctrl || !this.level) return 0;
    if (ctrl.kind === 'rotor') {
      const diff = ((ctrl.targetAngle - ctrl.windDirection + 540) % 360) - 180;
      return Math.max(0, Math.cos((diff * Math.PI) / 180));
    }
    if (ctrl.kind === 'valve') {
      const idx = this.level.valves.indexOf(ctrl);
      const isBleed = this.level.windPathways.some((wp) => wp.bleedValveIndices.includes(idx));
      if (isBleed) return 1 - ctrl.targetOpen;
      // Sweet spot around ~0.76 for optimal tower calibration
      return 1 - Math.abs(ctrl.targetOpen - 0.76);
    }
    return 1;
  }

  _trackAdjustmentQuality(ctrl, prevMetric, dt) {
    if (!ctrl || !this.level || this.level.isTrainingRoom) return;
    const nextMetric = this._measureEquipmentMetric(ctrl);
    // Only count sustained movement clearly away from optimal target while already poorly aligned
    if (nextMetric < prevMetric - 0.002 && nextMetric < 0.55) {
      this._adjustWrongTimer += dt;
      if (this._adjustWrongTimer >= 0.55 && this._adjustPenaltyCooldown <= 0) {
        this._adjustWrongTimer = 0;
        this._adjustPenaltyCooldown = 1.8;
        this.incorrectAdjustments += 1;
        this.level.consumeEnergy(2, 'INCORRECT ADJUSTMENT');
      }
    } else if (nextMetric > prevMetric) {
      this._adjustWrongTimer = Math.max(0, this._adjustWrongTimer - dt * 2);
    }
  }

  _toggleSwitch(sw) {
    if (!sw.toggle()) {
      this.audio.playLocked();
      if (this._adjustPenaltyCooldown <= 0) {
        this._adjustPenaltyCooldown = 1.6;
        this.incorrectAdjustments += 1;
        this.level.consumeEnergy(1.5, 'LOCKED SWITCH');
      }
      this.ruleFeedbackTimer = 1.8;
      this.ruleFeedbackText = `${sw.label} LOCKED BY EMP (${sw.lockoutTimer.toFixed(1)}s)`;
      this.particles.emit(sw.x + sw.w * 0.5, sw.y + 12, 8, {
        color: '#fb7185',
        speedMin: 40,
        speedMax: 110,
      });
      return false;
    }

    this.lastUsedSwitch = sw;
    this.audio.playCollect();
    this.particles.emit(sw.x + sw.w * 0.5, sw.y + 12, 10, {
      color: sw.active ? '#5eead4' : '#fb7185',
      speedMin: 40,
      speedMax: 120,
    });
    return true;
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
    if (target.kind === 'powerCore') {
      this._activateCentralCore(target);
      return true;
    }
    if (target.kind === 'switch') {
      this._toggleSwitch(target);
      return true;
    }

    if (target.kind === 'rotor' || target.kind === 'valve') {
      if (target.isShutdown()) {
        this._notifyControlShutdown(target);
        return false;
      }
      this.engagedEquipment = target;
      this.audio.playClick();
      return true;
    }
    return false;
  }

  _findClosestEquipment(items = []) {
    let best = null;
    let bestDist = Infinity;
    for (const item of items) {
      const d = item.distanceToBody(this.player);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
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
          : this._findClosestEquipment(this.level.rotors);

    const valveTarget =
      this.engagedEquipment?.kind === 'valve'
        ? this.engagedEquipment
        : this.selectedEquipment?.kind === 'valve'
          ? this.selectedEquipment
          : this._findClosestEquipment(this.level.valves);

    // Clickable button hold controls
    if (rotorTarget) {
      const wantsRotor = this.equipmentInput.rotorLeft || this.equipmentInput.rotorRight;
      if (wantsRotor && rotorTarget.isShutdown()) {
        if (this.ruleFeedbackTimer <= 0.1) this._notifyControlShutdown(rotorTarget);
      } else {
        const prevM = this._measureEquipmentMetric(rotorTarget);
        let moved = false;
        if (this.equipmentInput.rotorLeft && rotorTarget.rotateBy(-1.45 * dt)) moved = true;
        if (this.equipmentInput.rotorRight && rotorTarget.rotateBy(1.45 * dt)) moved = true;
        if (moved) {
          this.audio.playRotorRotate();
          this._trackAdjustmentQuality(rotorTarget, prevM, dt);
        }
      }
    }
    if (valveTarget) {
      const wantsValve = this.equipmentInput.valveOpen || this.equipmentInput.valveClose;
      if (wantsValve && valveTarget.isShutdown()) {
        if (this.ruleFeedbackTimer <= 0.1) this._notifyControlShutdown(valveTarget);
      } else {
        const prevM = this._measureEquipmentMetric(valveTarget);
        let moved = false;
        if (this.equipmentInput.valveOpen && valveTarget.adjust(1.15 * dt)) moved = true;
        if (this.equipmentInput.valveClose && valveTarget.adjust(-1.15 * dt)) moved = true;
        if (moved) {
          this.audio.playValve(valveTarget.targetOpen);
          this._trackAdjustmentQuality(valveTarget, prevM, dt);
        }
      }
    }

    // Keyboard controls when engaged or closing nearby valve with S/Down
    if (this.engagedEquipment) {
      if (this.engagedEquipment.isShutdown()) {
        const tryingKey =
          (this.engagedEquipment.kind === 'rotor' && (this.input.left || this.input.right)) ||
          (this.engagedEquipment.kind === 'valve' && (this.input.up || this.input.down));
        if (tryingKey && this.ruleFeedbackTimer <= 0.1) {
          this._notifyControlShutdown(this.engagedEquipment);
        }
      } else {
        const prevM = this._measureEquipmentMetric(this.engagedEquipment);
        let moved = false;
        if (this.engagedEquipment.kind === 'rotor') {
          if (this.input.left && this.engagedEquipment.rotateBy(-1.45 * dt)) moved = true;
          if (this.input.right && this.engagedEquipment.rotateBy(1.45 * dt)) moved = true;
          if (moved) this.audio.playRotorRotate();
        } else if (this.engagedEquipment.kind === 'valve') {
          if (this.input.up && this.engagedEquipment.adjust(1.15 * dt)) moved = true;
          if (this.input.down && this.engagedEquipment.adjust(-1.15 * dt)) moved = true;
          if (moved) this.audio.playValve(this.engagedEquipment.targetOpen);
        }
        if (moved) this._trackAdjustmentQuality(this.engagedEquipment, prevM, dt);
      }
    } else if (valveTarget && this.input.down) {
      if (valveTarget.isShutdown()) {
        if (this.ruleFeedbackTimer <= 0.1) this._notifyControlShutdown(valveTarget);
      } else {
        const prevM = this._measureEquipmentMetric(valveTarget);
        if (valveTarget.adjust(-1.15 * dt)) {
          this.audio.playValve(valveTarget.targetOpen);
          this._trackAdjustmentQuality(valveTarget, prevM, dt);
        }
      }
    }

    const displayTarget = this.engagedEquipment || this.nearestEquipment || this.selectedEquipment;
    this.ui.updateEquipmentTarget(
      displayTarget ? displayTarget.getStatusText() : 'NONE',
      Boolean(this.engagedEquipment)
    );
  }

  update(dt) {
    this._updateSnow(dt);
    this._updateWindMotes(dt);
    if (this.levelTransition.timer > 0) {
      this.levelTransition.timer = Math.max(0, this.levelTransition.timer - dt);
    }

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

    if (this.ruleFeedbackTimer > 0) {
      this.ruleFeedbackTimer = Math.max(0, this.ruleFeedbackTimer - dt);
    }
    if (this._adjustPenaltyCooldown > 0) {
      this._adjustPenaltyCooldown = Math.max(0, this._adjustPenaltyCooldown - dt);
    }

    if (this.ruleTransitionTimer > 0) {
      this.ruleTransitionTimer = Math.max(0, this.ruleTransitionTimer - dt);
      this.ui.updateRuleBannerProgress(this.ruleTransitionTimer / this.ruleTransitionDuration);
      if (this.level.isTutorialGrid) {
        this.level.update(dt);
      } else {
        for (const cp of this.level.checkpoints) cp.update(dt);
        for (const core of this.level.cores) core.update(dt);
      }
      this.particles.update(dt);
      if (this.ruleTransitionTimer <= 0) {
        this.ui.hideRuleChangeBanner();
      }
      this.input.jumpPressed = false;
      this.input.dashPressed = false;
      return;
    }

    if (this.level.isTutorialGrid) {
      this.levelTime += dt;
      this.facilityBackdrop.update(dt);
      this.level.update(dt);
      this.particles.update(dt);
      this._syncHUD();

      if (this.gridSuccessPending && this.level.successTimer <= 0) {
        this.gridSuccessPending = false;
        this._completeCurrentLevel();
      }
      return;
    }

    if (this.level.coreSequenceActive) {
      this.facilityBackdrop.update(dt);
      this.level.update(dt);
      this.particles.update(dt);
      if (this.level.centralCore) {
        const targetCamX = clamp(
          this.level.centralCore.x + this.level.centralCore.w * 0.5 - LOGICAL_WIDTH * 0.5,
          0,
          Math.max(0, this.level.width - LOGICAL_WIDTH)
        );
        this.camera.x = lerp(this.camera.x, targetCamX, clamp(5 * dt, 0, 1));
        this.camera.y = lerp(this.camera.y, 0, clamp(5 * dt, 0, 1));
      }
      this._syncHUD();
      if (this.level.isObjectiveComplete && this._completeCurrentLevel()) {
        this.audio.playLevelComplete();
      }
      return;
    }

    this.levelTime += dt;
    this.facilityBackdrop.update(dt);
    this._updateEquipmentInteraction(dt);
    this.level.update(dt);

    if (this.level.towers.length > 0) {
      this._stabilitySampleSum += this.level.balancedTowers / this.level.towers.length;
      this._stabilitySampleCount += 1;
    }

    // Handle EMP pre-pulse warnings, discharges, and temporary lockout of the most recently used switch
    for (const emp of this.level.emps) {
      if (emp.justWarned) {
        this.audio.playEmpWarning();
        if (this.ruleFeedbackTimer <= 0.4) {
          this.ruleFeedbackTimer = 1.1;
          this.ruleFeedbackText = 'EMP WARNING: PULSE CHARGING!';
        }
      }
      if (emp.justDischarged) {
        this.audio.playEmpDischarge();
        this.particles.emit(emp.x, emp.y, emp.shutdownDuration > 0 ? 24 : 16, {
          color: '#f472b6',
          speedMin: 70,
          speedMax: 210,
          gravity: 0,
        });

        let feedbackParts = [];
        if (this.lastUsedSwitch) {
          const lockDur = emp.shutdownDuration > 0 ? 4.5 : 4.0;
          this.lastUsedSwitch.lockOut(lockDur);
          this.particles.emit(this.lastUsedSwitch.x + this.lastUsedSwitch.w * 0.5, this.lastUsedSwitch.y + 14, 14, {
            color: '#fb7185',
            speedMin: 50,
            speedMax: 150,
          });
          feedbackParts.push(`${this.lastUsedSwitch.label} LOCKED ${lockDur.toFixed(1)}s`);
        }

        if (emp.shutdownDuration > 0) {
          const shutdownLabels = [];
          for (const ctrl of [...this.level.rotors, ...this.level.valves]) {
            if (Math.hypot(ctrl.x - emp.x, ctrl.y - emp.y) <= emp.shutdownRadius) {
              ctrl.triggerShutdown(emp.shutdownDuration);
              if (this.engagedEquipment === ctrl) {
                this.engagedEquipment = null;
              }
              shutdownLabels.push(ctrl.label);
              this.particles.emit(ctrl.x, ctrl.y, 10, {
                color: '#fb7185',
                speedMin: 40,
                speedMax: 130,
              });
            }
          }
          if (shutdownLabels.length > 0) {
            feedbackParts.push(`SHUTDOWN: ${shutdownLabels.join(', ')}`);
          }
        }

        if (feedbackParts.length > 0) {
          this.level.consumeEnergy(3.5, 'EMP SURGE');
          this.ruleFeedbackTimer = 2.4;
          this.ruleFeedbackText = `EMP SURGE — ${feedbackParts.join(' • ')}`;
        }
      }
    }

    const playerInput = this.engagedEquipment
      ? { left: false, right: false, jump: false, dash: false, jumpPressed: false, dashPressed: false }
      : this.input;
    this.player.update(dt, playerInput, this.physics, this.level, this.particles, this.audio);
    for (const plat of this.level.platforms) {
      if (plat.justShattered || plat.justCracked) {
        this.audio.playIceCrack(plat.justShattered);
      }
    }
    this.particles.update(dt);

    const playerCenterX = this.player.x + this.player.w * 0.5;
    for (const cp of this.level.checkpoints) {
      if (!cp.triggered && playerCenterX >= cp.x) {
        cp.triggered = true;
        this._applyRuleChange(cp.ruleId, cp.stage, true);
        break;
      }
    }

    // Clear one-frame edge triggers
    this.input.jumpPressed = false;
    this.input.dashPressed = false;

    this.peakWind = Math.max(this.peakWind, this.player.localWindSpeed);
    this.audio.updateWindIntensity(clamp(this.player.localWindSpeed / 22, 0, 1), true);

    // Collect valid numbered cryo-tiles
    for (const core of this.level.cores) {
      if (core.hitsBody(this.player)) {
        this._handleTileTouch(core);
      }
    }

    // Collect designated energy recharge pods
    for (const rp of this.level.rechargePoints) {
      if (rp.isAvailable && rp.hitsBody(this.player) && this.level.energy < this.level.energyMax) {
        const amount = rp.trigger();
        this.level.recoverEnergy(amount, rp.label);
        this.audio.playCollect();
        this.particles.emit(rp.x, rp.y, 18, {
          color: '#4ade80',
          speedMin: 45,
          speedMax: 150,
          gravity: 40,
        });
      }
    }

    // Check hazards via unified reusable ObstacleManager
    const hazardHit = this.state === 'playing' && !this._outcomeResolved
      ? this.level.obstacleManager.checkHazardCollision(this.player)
      : null;
    if (hazardHit && this._handleDamage(false, 'Cryogenic hazard collision breached probe integrity.')) {
      this.obstacleHits += 1;
      if (this.state === 'playing' && !this._outcomeResolved) {
        this.level.consumeEnergy(8, 'OBSTACLE IMPACT');
      }
      if (hazardHit.knockback.vx !== null && hazardHit.knockback.vx !== undefined) {
        this.player.vx = hazardHit.knockback.vx;
      }
      if (hazardHit.knockback.vy !== null && hazardHit.knockback.vy !== undefined) {
        this.player.vy = hazardHit.knockback.vy;
      }
    }
    if (this.state !== 'playing' || this._outcomeResolved) return;

    // Fall into abyss
    if (this.player.y > this.level.height + 55) {
      if (this._handleDamage(true, 'Probe fell into a sub-zero thermal crevasse.')) {
        this.obstacleHits += 1;
      }
    }
    if (this.state !== 'playing' || this._outcomeResolved) return;

    // Time limit expiration (Levels 3, 4, 5)
    if (
      this.level.timeLimitSeconds > 0 &&
      !this.level.coreSequenceActive &&
      this.levelTime >= this.level.timeLimitSeconds
    ) {
      this.audio.playHit();
      this._failCurrentLevel({
        reason: 'The sector time limit expired before calibration completed.',
        badge: 'TIME EXPIRED',
        energyDepleted: false,
      });
      return;
    }

    // Energy depletion level failure (all active non-training sectors)
    if (
      !this.level.isTrainingRoom &&
      !this.level.coreSequenceActive &&
      this.level.energy <= 0
    ) {
      this.audio.playHit();
      this._failCurrentLevel({
        reason: 'The energy meter reached zero before all wind towers stabilized.',
        badge: 'ENERGY DEPLETED',
        energyDepleted: true,
      });
      return;
    }

    // Check hold-based or simultaneous wind-tower objective completion (Levels 1-3)
    if (this.state === 'playing' && !this._outcomeResolved && this.level.isObjectiveComplete) {
      for (const t of this.level.towers) {
        this.particles.emit(t.x + t.w * 0.5, t.y + 20, 20, {
          color: '#22c55e',
          speedMin: 60,
          speedMax: 200,
          gravity: 50,
        });
      }
      if (this._completeCurrentLevel()) {
        this.audio.playLevelComplete();
      }
      return;
    }

    // Check beacon completion
    if (
      this.state === 'playing' &&
      !this._outcomeResolved &&
      this.level.isBeaconUnlocked &&
      this.level.goal &&
      this.level.goal.hitsBody(this.player)
    ) {
      if (this._completeCurrentLevel()) {
        this.audio.playLevelComplete();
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

  _updateWindMotes(dt) {
    const baseWind = this.level?.ambientWind?.x ?? 25;
    const avgRatio = (this.level?.averageWindPercent ?? 40) / 100;
    const dir = baseWind >= 0 ? 1 : -1;
    const speed = dir * (95 + Math.abs(baseWind) * 1.4 + avgRatio * 140);
    for (const m of this.windMotes) {
      m.x += speed * m.speedScale * dt;
      if (m.x > LOGICAL_WIDTH + 30) {
        m.x = -m.len - 10;
        m.y = 35 + Math.random() * (LOGICAL_HEIGHT - 70);
      } else if (m.x < -m.len - 30) {
        m.x = LOGICAL_WIDTH + 10;
        m.y = 35 + Math.random() * (LOGICAL_HEIGHT - 70);
      }
    }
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

  _getObjectiveSummary() {
    if (this.level.isTutorialGrid) {
      return `Reach EXIT (${this.level.activeRule?.title || 'Follow Rule'})`;
    }
    if (this.level.isTrainingRoom) {
      return `Hold 2 towers green (${this.level.stabilityTimer.toFixed(1)}/${this.level.requiredHoldSeconds.toFixed(0)}s)`;
    }
    if (this.level.requiresCoreActivation) {
      return this.level.areTowersBalanced
        ? 'Activate Central Cryo Core!'
        : `Balance 6 towers (${this.level.balancedTowers}/6)`;
    }
    if (this.level.hasSimultaneousObjective) {
      return `Balance all ${this.level.totalTowers} towers simultaneously`;
    }
    if (this.level.hasHoldObjective) {
      return `Hold ${this.level.totalTowers} towers green (${this.level.stabilityTimer.toFixed(1)}/${this.level.requiredHoldSeconds.toFixed(0)}s)`;
    }
    return `Balance ${this.level.totalTowers} towers & reach beacon`;
  }

  _syncHUD() {
    const tower = this._getActiveTower();
    const windPercent = tower ? Math.round(tower.displayPercent) : this.level.averageWindPercent;
    const windColor = tower ? tower.getIndicatorState().color : '#38bdf8';
    const targetMin = tower ? tower.targetMin : 58;
    const targetMax = tower ? tower.targetMax : 82;
    const { score, stars } = this._computeScoreSummary();

    const emps = this.level.emps || [];
    const activeEmps = emps.filter((e) => !e.disabled);
    const nextEmp = activeEmps.reduce(
      (best, e) => (!best || e.secondsToNextPulse < best.secondsToNextPulse ? e : best),
      null
    );

    const hasCountdown = Number.isFinite(this.level.timeLimitSeconds) && this.level.timeLimitSeconds > 0;
    const displayTimeSeconds = hasCountdown
      ? Math.max(0, this.level.timeLimitSeconds - this.levelTime)
      : this.levelTime;

    this.ui.updateHUD({
      levelIndex: this.levelIndex,
      totalLevels: LEVEL_DEFINITIONS.length,
      levelName: this.level.name,
      objectiveText: this._getObjectiveSummary(),
      timeSeconds: displayTimeSeconds,
      isCountdown: hasCountdown,
      unlimitedTime: Boolean(this.level.unlimitedTime),
      score,
      stars,
      cores: this.level.collectedCores,
      totalCores: this.level.totalCores,
      balancedTowers: this.level.balancedTowers,
      totalTowers: this.level.totalTowers,
      towers: this.level.towers || [],
      targetMin,
      targetMax,
      windPercent,
      windColor,
      energyPercent: this.level.energyPercent,
      empCountdown: nextEmp ? nextEmp.secondsToNextPulse : null,
      empWarning: Boolean(nextEmp?.isWarning),
      empAllShielded: emps.length > 0 && activeEmps.length === 0,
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

    // Parallax cryogenic storage facility, tunnel, high-security, or restored power core interior
    const lightsLevel = this.level?.coreSequenceActive ? this.level.coreSequenceProgress : 0;
    this.facilityBackdrop.draw(ctx, this.camera.x, this.level.backdropTheme, lightsLevel);

    // Ambient snowfall & lightweight wind-stream motes
    this._drawSnow(ctx);
    this._drawWindMotes(ctx);

    if (this.level.isTutorialGrid) {
      this.level.draw(ctx, this.hoveredGridCell);
      this.particles.draw(ctx);
      ctx.restore();
      return;
    }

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
      } else if (promptItem.kind === 'powerCore') {
        msg = this.level.areTowersBalanced ? '[SPACE / CLICK] ACTIVATE CORE!' : `BALANCE TOWERS (${this.level.balancedTowers}/${this.level.totalTowers})`;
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

    if (this.level.drawScreenOverlay) {
      this.level.drawScreenOverlay(ctx);
    }

    // Subtle sector label & wrong-tile reminder in bottom-left of canvas
    if (this.state === 'playing') {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
      ctx.font = '600 12px "Segoe UI", sans-serif';
      ctx.fillText(this.level.name, 14, LOGICAL_HEIGHT - 12);

      if (this.ruleFeedbackTimer > 0) {
        ctx.fillStyle = '#fca5a5';
        ctx.font = '700 13px monospace';
        ctx.fillText(this.ruleFeedbackText, 14, LOGICAL_HEIGHT - 30);
      } else if (this.level.lastEnergyFeedbackTimer > 0) {
        const isPos = this.level.lastEnergyFeedback.startsWith('+');
        ctx.fillStyle = isPos ? '#4ade80' : '#fbbf24';
        ctx.font = '700 13px monospace';
        ctx.fillText(this.level.lastEnergyFeedback, 14, LOGICAL_HEIGHT - 30);
      }
    }

    if (this.levelTransition.timer > 0) {
      this._drawLevelTransition(ctx);
    }

    ctx.restore();
  }

  _drawWindMotes(ctx) {
    if (this.settings.snowMode === 'off') return;
    const fade = this.level?.coreSequenceActive
      ? Math.max(0.2, 1 - this.level.coreSequenceProgress)
      : 1;
    ctx.save();
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.2 * fade})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const m of this.windMotes) {
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x + m.len, m.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawLevelTransition(ctx) {
    const t = clamp(this.levelTransition.timer / Math.max(0.01, this.levelTransition.duration), 0, 1);
    const eased = t * t;
    const scanY = (1 - t) * LOGICAL_HEIGHT;

    ctx.save();
    ctx.fillStyle = `rgba(4, 12, 24, ${0.78 * eased})`;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.fillStyle = `rgba(94, 234, 212, ${0.55 * t})`;
    ctx.fillRect(0, scanY - 2, LOGICAL_WIDTH, 3);

    if (this.levelTransition.label) {
      ctx.globalAlpha = Math.min(1, t * 1.4);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5eead4';
      ctx.font = '700 11px monospace';
      ctx.fillText('SECTOR INITIALIZED', LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 - 14);
      ctx.fillStyle = '#f0f9ff';
      ctx.font = '800 22px "Segoe UI", sans-serif';
      ctx.fillText(this.levelTransition.label, LOGICAL_WIDTH * 0.5, LOGICAL_HEIGHT * 0.5 + 14);
    }
    ctx.restore();
  }

  _drawSnow(ctx) {
    if (this.settings.snowMode === 'off') return;
    const snowFade = this.level?.coreSequenceActive
      ? Math.max(0, 1 - this.level.coreSequenceProgress * 1.25)
      : 1;
    if (snowFade <= 0.02) return;

    const limit = this.settings.snowMode === 'low' ? 36 : this.snowflakes.length;

    ctx.save();
    ctx.globalAlpha = snowFade;
    for (let i = 0; i < limit; i++) {
      const flake = this.snowflakes[i];
      ctx.fillStyle = flake.glow ? 'rgba(94, 234, 212, 0.65)' : 'rgba(224, 242, 254, 0.55)';
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
