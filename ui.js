/**
 * Interactive Story Introduction & 5-step Cryo-Lab Tutorial simulation.
 */
class StoryTutorialController {
  constructor({ audio, onComplete }) {
    this.audio = audio;
    this.onComplete = onComplete;

    this.canvas = document.getElementById('tutorial-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.badgeEl = document.getElementById('story-badge');
    this.titleEl = document.getElementById('story-title');
    this.textEl = document.getElementById('story-text');
    this.statusEl = document.getElementById('tutorial-status');
    this.controlsEl = document.getElementById('tutorial-controls');
    this.dotsEl = document.getElementById('story-dots');
    this.btnPrev = document.getElementById('btn-story-prev');
    this.btnNext = document.getElementById('btn-story-next');
    this.btnSkip = document.getElementById('btn-story-skip');

    this.active = false;
    this.step = 0;
    this.totalSteps = 6;
    this.time = 0;

    // Interactive simulation state
    this.rotorSpeed = 0.6;
    this.rotorAngle = 0;
    this.rotorSpinDir = 0;

    this.valveOpen = false;
    this.valveAngle = 0;
    this.iceBlockage = 1;

    this.gaugeWind = 21.0;
    this.gaugeDisplayWind = 21.0;

    this.fractureMode = 'idle'; // 'idle' | 'fall' | 'safe'
    this.fractureTimer = 0;

    this.empTimer = 0;
    this.empDashing = false;
    this.empDashTimer = 0;
    this.empResult = 'WAIT';

    this._bindEvents();
  }

  _bindEvents() {
    this.btnPrev.addEventListener('click', () => {
      if (this.step > 0) {
        this.audio.playClick();
        this.setStep(this.step - 1);
      }
    });

    this.btnNext.addEventListener('click', () => {
      this.audio.playClick();
      if (this.step < this.totalSteps - 1) {
        this.setStep(this.step + 1);
      } else {
        this.finish();
      }
    });

    this.btnSkip.addEventListener('click', () => {
      this.audio.playClick();
      this.finish();
    });

    this.canvas.addEventListener('click', () => {
      this.audio.unlock();
      if (this.step === 1) {
        this.rotorSpeed = Math.min(9, this.rotorSpeed + 2.4);
        this.audio.playJump(false);
      } else if (this.step === 2) {
        this._toggleValve();
      } else if (this.step === 4) {
        this._triggerFracture('safe');
      } else if (this.step === 5) {
        this._triggerEmpDash();
      }
    });
  }

  start() {
    this.active = true;
    this.setStep(0);
  }

  stop() {
    this.active = false;
    this.rotorSpinDir = 0;
  }

  finish() {
    this.stop();
    this.onComplete();
  }

  handleKeyDown(code) {
    if (!this.active) return false;
    if (this.step === 1) {
      if (code === 'ArrowLeft' || code === 'KeyA') this.rotorSpinDir = -1;
      if (code === 'ArrowRight' || code === 'KeyD') this.rotorSpinDir = 1;
    } else if (this.step === 2 && code === 'Space') {
      this._toggleValve();
    } else if (this.step === 3) {
      if (code === 'ArrowLeft' || code === 'KeyA') this._adjustGauge(-2);
      if (code === 'ArrowRight' || code === 'KeyD') this._adjustGauge(2);
    } else if (this.step === 4 && code === 'Space') {
      this._triggerFracture('safe');
    } else if (this.step === 5 && (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK')) {
      this._triggerEmpDash();
    }
    return false;
  }

  handleKeyUp(code) {
    if (this.step === 1 && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(code)) {
      this.rotorSpinDir = 0;
    }
  }

  _toggleValve() {
    this.valveOpen = !this.valveOpen;
    this.audio.playClick();
  }

  _adjustGauge(delta) {
    this.gaugeWind = Math.max(0, Math.min(24, this.gaugeWind + delta));
    this.audio.playClick();
  }

  _triggerFracture(mode) {
    this.fractureMode = mode;
    this.fractureTimer = 0;
    if (mode === 'safe') this.audio.playJump(false);
    else this.audio.playClick();
  }

  _triggerEmpDash() {
    if (this.empDashing) return;
    this.empDashing = true;
    this.empDashTimer = 0.42;
    this.audio.playDash();
  }

  setStep(index) {
    this.step = Math.max(0, Math.min(this.totalSteps - 1, index));
    this.time = 0;
    this.rotorSpeed = 0.8;
    this.valveOpen = false;
    this.iceBlockage = 1;
    this.gaugeWind = 21.0;
    this.gaugeDisplayWind = 21.0;
    this.fractureMode = 'idle';
    this.fractureTimer = 0;
    this.empTimer = 1.2;
    this.empDashing = false;
    this.empResult = 'WATCH PULSE';

    const meta = [
      {
        badge: 'STORY BRIEFING',
        title: 'The Wind System Is Frozen',
        text: 'The cryogenic storage facility has lost its wind-control system. Freezing mist is locking down the reactors. Pilot the MK-IV Probe to repair five different sections of the facility.',
        next: 'Start Tutorial →',
      },
      {
        badge: 'TUTORIAL 1 / 5 • CUP ROTORS',
        title: 'Rotate the Cup Rotors',
        text: 'Cup rotors catch air and power the wind tunnels. Hold Spin Left or Spin Right (or press A / D) to spin the rotor fast and build airflow.',
        next: 'Next: Frost Valves →',
      },
      {
        badge: 'TUTORIAL 2 / 5 • FROST VALVES',
        title: 'Control Frost Valves',
        text: 'Frost valves open and close cold air pipes. Click Turn Valve (or press Space) to open the valve and melt the ice blocking the tunnel.',
        next: 'Next: Wind Gauges →',
      },
      {
        badge: 'TUTORIAL 3 / 5 • WIND GAUGES',
        title: 'Read Wind-Speed Gauges',
        text: 'Check the wind gauge before entering a tunnel. Green (8 to 16 m/s) is safe. Red means dangerous gale force. Adjust the flow into the green zone.',
        next: 'Next: Ice Fractures →',
      },
      {
        badge: 'TUTORIAL 4 / 5 • ICE FRACTURES',
        title: 'Avoid Ice Fractures',
        text: 'Cracked gray ledges are ice fractures. They shake and break 0.5 seconds after you touch them. Keep moving and jump early before they shatter!',
        next: 'Next: EMP Pulses →',
      },
      {
        badge: 'TUTORIAL 5 / 5 • EMP PULSES',
        title: 'How EMP Pulses Work',
        text: 'Overloaded coils fire pink EMP shockwaves. Watch the dotted circle charge up, then step outside or press Cryo-Dash (Shift) to pass through safely.',
        next: 'Start Mission →',
      },
    ][this.step];

    this.badgeEl.textContent = meta.badge;
    this.titleEl.textContent = meta.title;
    this.textEl.textContent = meta.text;
    this.btnNext.textContent = meta.next;
    this.btnPrev.style.visibility = this.step === 0 ? 'hidden' : 'visible';

    this._renderDots();
    this._renderStepControls();
  }

  _renderDots() {
    this.dotsEl.innerHTML = '';
    for (let i = 0; i < this.totalSteps; i++) {
      const dot = document.createElement('span');
      dot.className = `story-dot${i === this.step ? ' active' : ''}`;
      this.dotsEl.appendChild(dot);
    }
  }

  _renderStepControls() {
    this.controlsEl.innerHTML = '';
    const makeBtn = (label, cls, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn-compact ${cls}`;
      b.textContent = label;
      b.addEventListener('click', () => {
        this.audio.unlock();
        onClick();
      });
      this.controlsEl.appendChild(b);
      return b;
    };

    if (this.step === 0) {
      const info = document.createElement('span');
      info.className = 'hud-label';
      info.textContent = '5 FACILITY SECTIONS OFFLINE — READY FOR REPAIR';
      this.controlsEl.appendChild(info);
    } else if (this.step === 1) {
      const btnL = makeBtn('⟲ Spin Left (A)', 'btn-secondary', () => {
        this.rotorSpeed = Math.min(9.5, this.rotorSpeed + 2.5);
        this.audio.playJump(false);
      });
      const btnR = makeBtn('⟳ Spin Right (D)', 'btn-primary', () => {
        this.rotorSpeed = Math.min(9.5, this.rotorSpeed + 2.5);
        this.audio.playJump(false);
      });
      btnL.addEventListener('pointerdown', () => { this.rotorSpinDir = -1; });
      btnL.addEventListener('pointerup', () => { this.rotorSpinDir = 0; });
      btnL.addEventListener('pointerleave', () => { this.rotorSpinDir = 0; });
      btnR.addEventListener('pointerdown', () => { this.rotorSpinDir = 1; });
      btnR.addEventListener('pointerup', () => { this.rotorSpinDir = 0; });
      btnR.addEventListener('pointerleave', () => { this.rotorSpinDir = 0; });
    } else if (this.step === 2) {
      makeBtn('Turn Frost Valve (Space)', 'btn-primary', () => this._toggleValve());
    } else if (this.step === 3) {
      makeBtn('− Lower Wind', 'btn-secondary', () => this._adjustGauge(-2.5));
      makeBtn('+ Raise Wind', 'btn-primary', () => this._adjustGauge(2.5));
    } else if (this.step === 4) {
      makeBtn('Test Fracture (Break)', 'btn-secondary', () => this._triggerFracture('fall'));
      makeBtn('Jump Safely (Space)', 'btn-primary', () => this._triggerFracture('safe'));
    } else if (this.step === 5) {
      makeBtn('⚡ Cryo-Dash (Shift)', 'btn-primary', () => this._triggerEmpDash());
      makeBtn('Reset Pulse', 'btn-secondary', () => {
        this.empTimer = 1.4;
        this.empResult = 'WATCH PULSE';
      });
    }
  }

  update(dt) {
    if (!this.active) return;
    this.time += dt;

    if (this.step === 1) {
      if (this.rotorSpinDir !== 0) {
        this.rotorSpeed = Math.min(10, this.rotorSpeed + 9 * dt);
      } else {
        this.rotorSpeed = Math.max(0.6, this.rotorSpeed - 1.8 * dt);
      }
      const dir = this.rotorSpinDir !== 0 ? this.rotorSpinDir : 1;
      this.rotorAngle += this.rotorSpeed * dir * dt;
      const pct = Math.round(((this.rotorSpeed - 0.6) / 9.4) * 100);
      this.statusEl.textContent = pct >= 65 ? `AIRFLOW POWER: ${pct}% (READY)` : `AIRFLOW POWER: ${pct}%`;
    } else if (this.step === 2) {
      const targetAngle = this.valveOpen ? Math.PI * 0.5 : 0;
      this.valveAngle += (targetAngle - this.valveAngle) * Math.min(1, 10 * dt);
      this.iceBlockage = this.valveOpen
        ? Math.max(0, this.iceBlockage - 1.4 * dt)
        : Math.min(1, this.iceBlockage + 0.55 * dt);
      this.statusEl.textContent = this.valveOpen
        ? (this.iceBlockage < 0.15 ? 'VALVE OPEN • PIPE CLEAR' : 'MELTING ICE...')
        : 'VALVE CLOSED • ICE FORMING';
    } else if (this.step === 3) {
      this.gaugeDisplayWind += (this.gaugeWind - this.gaugeDisplayWind) * Math.min(1, 9 * dt);
      const pct = Math.round((this.gaugeWind / 24) * 100);
      let zone = 'LOW WIND (BLUE)';
      if (pct >= 42 && pct <= 67) zone = 'TARGET OK (GREEN)';
      else if ((pct >= 28 && pct < 42) || (pct > 67 && pct <= 78)) zone = 'ALMOST (YELLOW)';
      else if (pct > 78) zone = 'DANGER (RED)';
      this.statusEl.textContent = `${pct}% • ${zone}`;
    } else if (this.step === 4) {
      if (this.fractureMode !== 'idle') {
        this.fractureTimer += dt;
        if (this.fractureTimer > 2.4) {
          this.fractureMode = 'idle';
          this.fractureTimer = 0;
        }
      }
      this.statusEl.textContent =
        this.fractureMode === 'fall'
          ? 'ICE SHATTERED AFTER 0.5s!'
          : this.fractureMode === 'safe'
            ? 'CLEAN JUMP! SAFE LANDING'
            : 'CLICK A TEST BELOW';
    } else if (this.step === 5) {
      this.empTimer = (this.empTimer + dt) % 2.8;
      if (this.empDashing) {
        this.empDashTimer -= dt;
        if (this.empDashTimer <= 0) this.empDashing = false;
      }
      if (this.empTimer >= 2.2) {
        const waveR = ((this.empTimer - 2.2) / 0.6) * 150;
        if (Math.abs(waveR - 95) < 18) {
          this.empResult = this.empDashing ? 'DASHED THROUGH! SAFE' : 'PULSE HIT! TRY DASH';
        }
      }
      this.statusEl.textContent = this.empResult;
    } else {
      this.statusEl.textContent = '5 SECTIONS TO REPAIR';
    }

    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#04101f';
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 24; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    if (this.step === 0) this._drawStoryMap(ctx, w, h);
    else if (this.step === 1) this._drawRotorDemo(ctx, w, h);
    else if (this.step === 2) this._drawValveDemo(ctx, w, h);
    else if (this.step === 3) this._drawGaugeDemo(ctx, w, h);
    else if (this.step === 4) this._drawFractureDemo(ctx, w, h);
    else if (this.step === 5) this._drawEmpDemo(ctx, w, h);
  }

  _drawStoryMap(ctx, w, h) {
    const nodes = [
      { x: 64, y: 112, label: '01 DRIFT' },
      { x: 152, y: 68, label: '02 SHEAR' },
      { x: 240, y: 116, label: '03 VORTEX' },
      { x: 328, y: 70, label: '04 SQUALL' },
      { x: 416, y: 108, label: '05 STORM' },
    ];

    // Frozen pipeline connecting all 5 sections
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    nodes.forEach((n, i) => (i === 0 ? ctx.moveTo(n.x, n.y) : ctx.lineTo(n.x, n.y)));
    ctx.stroke();

    // Pulsing signal scanning along the line
    const scanX = 64 + ((this.time * 95) % 352);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(scanX, 92, 4, 0, Math.PI * 2);
    ctx.fill();

    nodes.forEach((n, i) => {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.5 - i * 0.7);
      ctx.fillStyle = `rgba(251, 113, 133, ${0.2 + 0.3 * pulse})`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0b2239';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e0f2fe';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, n.x, n.y + 32);
    });
  }

  _drawRotorDemo(ctx, w, h) {
    const cx = 165;
    const cy = h * 0.52;

    // Airflow wind lines on right
    const power = Math.max(0, Math.min(1, (this.rotorSpeed - 0.6) / 8));
    for (let i = 0; i < 6; i++) {
      const y = 45 + i * 20;
      const offset = (this.time * (90 + power * 260) + i * 35) % 210;
      ctx.strokeStyle = `rgba(94, 234, 212, ${0.18 + power * 0.7})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(240 + offset, y);
      ctx.lineTo(270 + offset, y);
      ctx.stroke();
    }

    // 3-cup rotor
    for (let i = 0; i < 3; i++) {
      const a = this.rotorAngle + (i * Math.PI * 2) / 3;
      const tx = cx + Math.cos(a) * 58;
      const ty = cy + Math.sin(a) * 58;
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.fillStyle = power > 0.5 ? '#5eead4' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(tx, ty, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Power meter bar
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(260, 22, 180, 12);
    ctx.fillStyle = power > 0.6 ? '#5eead4' : '#38bdf8';
    ctx.fillRect(260, 22, 180 * power, 12);
  }

  _drawValveDemo(ctx, w, h) {
    const cy = h * 0.5;
    // Pipe body
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(40, cy - 18, w - 80, 36);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, cy - 18, w - 80, 36);

    // Flowing air particles when valve is open
    if (this.valveOpen) {
      ctx.fillStyle = '#5eead4';
      for (let i = 0; i < 8; i++) {
        const px = 55 + ((this.time * 210 + i * 48) % (w - 110));
        ctx.beginPath();
        ctx.arc(px, cy + Math.sin(this.time * 5 + i) * 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ice blockage inside pipe right side
    if (this.iceBlockage > 0.04) {
      ctx.fillStyle = `rgba(186, 230, 253, ${0.82 * this.iceBlockage})`;
      ctx.fillRect(295, cy - 16, 80 * this.iceBlockage, 32);
    }

    // Interactive rotating valve wheel
    ctx.save();
    ctx.translate(w * 0.44, cy);
    ctx.rotate(this.valveAngle);
    ctx.strokeStyle = this.valveOpen ? '#5eead4' : '#fb7185';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.moveTo(-28, 0); ctx.lineTo(28, 0);
    ctx.moveTo(0, -28); ctx.lineTo(0, 28);
    ctx.stroke();
    ctx.restore();
  }

  _drawGaugeDemo(ctx, w, h) {
    const cx = w * 0.5;
    const cy = h - 32;
    const r = 92;

    const drawArc = (startFrac, endFrac, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI + startFrac * Math.PI, Math.PI + endFrac * Math.PI);
      ctx.stroke();
    };

    drawArc(0, 0.28, '#38bdf8'); // Blue: Low
    drawArc(0.28, 0.42, '#facc15'); // Yellow: Almost
    drawArc(0.42, 0.67, '#22c55e'); // Green: Target
    drawArc(0.67, 0.78, '#facc15'); // Yellow: Almost
    drawArc(0.78, 1.0, '#ef4444'); // Red: Danger

    const frac = Math.max(0, Math.min(1, this.gaugeDisplayWind / 24));
    const angle = Math.PI + frac * Math.PI;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * (r - 12), cy + Math.sin(angle) * (r - 12));
    ctx.stroke();

    ctx.fillStyle = '#0f2942';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawFractureDemo(ctx, w, h) {
    const groundY = 128;
    // Left solid platform & right safe platform
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(40, groundY, 110, 22);
    ctx.fillRect(320, groundY, 120, 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(40, groundY, 110, 4);
    ctx.fillRect(320, groundY, 120, 4);

    // Cracked ice fracture bridge in middle
    const broken = this.fractureMode === 'fall' && this.fractureTimer > 0.75;
    if (!broken) {
      const shake = this.fractureMode === 'fall' && this.fractureTimer > 0.25
        ? (Math.random() - 0.5) * 5
        : 0;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(175 + shake, groundY, 120, 20);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(205 + shake, groundY);
      ctx.lineTo(222 + shake, groundY + 14);
      ctx.moveTo(255 + shake, groundY + 20);
      ctx.lineTo(242 + shake, groundY + 5);
      ctx.stroke();
    }

    // Probe position
    let px = 85;
    let py = groundY - 26;
    if (this.fractureMode === 'fall') {
      const t = this.fractureTimer;
      px = 85 + Math.min(1, t / 0.5) * 135;
      if (t > 0.75) py += (t - 0.75) * 140;
    } else if (this.fractureMode === 'safe') {
      const t = Math.min(1, this.fractureTimer / 1.2);
      px = 85 + t * 280;
      py = groundY - 26 - Math.sin(t * Math.PI) * 58;
    }

    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2;
    ctx.fillRect(px, py, 22, 26);
    ctx.strokeRect(px, py, 22, 26);
  }

  _drawEmpDemo(ctx, w, h) {
    const coilX = 115;
    const coilY = h * 0.52;
    const probeX = 210;
    const probeY = h * 0.52 - 14;

    // Warning boundary
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(coilX, coilY, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shockwave ring
    if (this.empTimer >= 2.2) {
      const waveR = ((this.empTimer - 2.2) / 0.6) * 150;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(coilX, coilY, waveR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Coil core
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this.empTimer >= 2.2 ? '#f472b6' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(coilX, coilY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Probe with optional dash shield
    const dx = this.empDashing ? 42 : 0;
    if (this.empDashing) {
      ctx.fillStyle = 'rgba(94, 234, 212, 0.28)';
      ctx.beginPath();
      ctx.arc(probeX + dx + 12, probeY + 14, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2;
    ctx.fillRect(probeX + dx, probeY, 24, 28);
    ctx.strokeRect(probeX + dx, probeY, 24, 28);
  }
}

const PROGRESS_STORAGE_KEY = 'cryo_anemometer_progress_v1';
const WINDOW_NAME_PROGRESS_PREFIX = '__CRYO_ANEMOMETER_PROGRESS__=';

const formatStars = (stars = 0) => {
  const s = Math.max(0, Math.min(3, Math.round(stars)));
  return '★'.repeat(s) + '☆'.repeat(3 - s);
};

/**
 * Persists level unlock state, completion status, best score, best time, and star ratings in localStorage.
 */
class ProgressStore {
  constructor(totalLevels = 5) {
    this.totalLevels = totalLevels;
    this.data = this._load();
  }

  _defaultData() {
    return {
      unlockedCount: 1,
      unlockedLevels: [1],
      completedLevels: [],
      levels: {},
    };
  }

  _readRawStorage() {
    try {
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (raw) return raw;
    } catch {
      // Fall through to window.name fallback when localStorage is restricted
    }
    try {
      if (typeof window !== 'undefined' && typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_PROGRESS_PREFIX)) {
        return window.name.slice(WINDOW_NAME_PROGRESS_PREFIX.length);
      }
    } catch {
      // Ignore fallback read failures
    }
    return null;
  }

  _normalizeData(parsed) {
    if (!parsed || typeof parsed !== 'object') return this._defaultData();
    const levels = {};
    let highestCompletedIdx = -1;

    if (parsed.levels && typeof parsed.levels === 'object') {
      for (const [key, rec] of Object.entries(parsed.levels)) {
        const idx = Number(key);
        if (!Number.isInteger(idx) || idx < 0 || idx >= this.totalLevels || !rec || typeof rec !== 'object') {
          continue;
        }
        const completed = Boolean(rec.completed);
        if (completed && idx > highestCompletedIdx) {
          highestCompletedIdx = idx;
        }
        const parsedTime = Number(rec.bestTime);
        levels[idx] = {
          id: idx + 1,
          completed,
          bestScore: Math.max(0, Math.round(Number(rec.bestScore) || 0)),
          stars: Math.max(0, Math.min(3, Math.round(Number(rec.stars) || 0))),
          bestTime: Number.isFinite(parsedTime) && parsedTime > 0 ? Number(parsedTime.toFixed(1)) : null,
        };
      }
    }

    if (Array.isArray(parsed.completedLevels)) {
      for (const lvlId of parsed.completedLevels) {
        const idx = Math.round(Number(lvlId)) - 1;
        if (Number.isInteger(idx) && idx >= 0 && idx < this.totalLevels) {
          if (idx > highestCompletedIdx) highestCompletedIdx = idx;
          levels[idx] = {
            id: idx + 1,
            bestScore: 0,
            stars: 0,
            bestTime: null,
            ...(levels[idx] || {}),
            completed: true,
          };
        }
      }
    }

    let highestUnlockedIdx = 0;
    if (Array.isArray(parsed.unlockedLevels)) {
      for (const lvlId of parsed.unlockedLevels) {
        const idx = Math.round(Number(lvlId)) - 1;
        if (Number.isInteger(idx) && idx >= 0 && idx < this.totalLevels && idx > highestUnlockedIdx) {
          highestUnlockedIdx = idx;
        }
      }
    }

    const rawUnlocked = Math.round(Number(parsed.unlockedCount) || 1);
    const minUnlockedFromCompleted = highestCompletedIdx >= 0 ? Math.min(this.totalLevels, highestCompletedIdx + 2) : 1;
    const minUnlockedFromArray = highestUnlockedIdx + 1;
    const unlockedCount = Math.max(
      1,
      minUnlockedFromCompleted,
      minUnlockedFromArray,
      Math.min(this.totalLevels, rawUnlocked)
    );

    const unlockedLevels = [];
    for (let id = 1; id <= unlockedCount; id++) {
      unlockedLevels.push(id);
    }

    const completedLevels = Object.keys(levels)
      .map((k) => Number(k))
      .filter((idx) => levels[idx] && levels[idx].completed)
      .sort((a, b) => a - b)
      .map((idx) => idx + 1);

    return {
      unlockedCount,
      unlockedLevels,
      completedLevels,
      levels,
    };
  }

  _load() {
    try {
      const raw = this._readRawStorage();
      if (!raw) return this._defaultData();
      return this._normalizeData(JSON.parse(raw));
    } catch {
      return this._defaultData();
    }
  }

  reload() {
    this.data = this._load();
    return this.data;
  }

  _save() {
    const serialized = JSON.stringify(this.data);
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    try {
      if (typeof window !== 'undefined') {
        window.name = WINDOW_NAME_PROGRESS_PREFIX + serialized;
      }
    } catch {
      // Ignore fallback write failures
    }
  }

  resetAll() {
    this.data = this._defaultData();
    try {
      localStorage.removeItem(PROGRESS_STORAGE_KEY);
    } catch {
      // Ignore storage failures in restricted contexts
    }
    try {
      if (typeof window !== 'undefined' && typeof window.name === 'string' && window.name.startsWith(WINDOW_NAME_PROGRESS_PREFIX)) {
        window.name = '';
      }
    } catch {
      // Ignore fallback clear failures
    }
    this._save();
    return this.data;
  }

  get completedCount() {
    return Object.values(this.data.levels).filter((r) => r && r.completed).length;
  }

  isUnlocked(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.totalLevels) return false;
    return (
      index < this.data.unlockedCount ||
      (Array.isArray(this.data.unlockedLevels) && this.data.unlockedLevels.includes(index + 1))
    );
  }

  getLevelRecord(index) {
    return {
      id: index + 1,
      completed: false,
      bestScore: 0,
      stars: 0,
      bestTime: null,
      ...(this.data.levels[index] || {}),
    };
  }

  recordCompletion(index, score, stars, timeSeconds = null) {
    if (!Number.isInteger(index) || index < 0 || index >= this.totalLevels) return this.data;
    const prev = this.getLevelRecord(index);
    const validTime = Number.isFinite(timeSeconds) && timeSeconds > 0 ? Number(timeSeconds.toFixed(1)) : null;
    const bestTime = validTime === null
      ? prev.bestTime
      : prev.bestTime && prev.bestTime > 0
        ? Math.min(prev.bestTime, validTime)
        : validTime;

    this.data.levels[index] = {
      id: index + 1,
      completed: true,
      bestScore: Math.max(prev.bestScore || 0, Math.round(score)),
      stars: Math.max(prev.stars || 0, Math.min(3, Math.round(stars))),
      bestTime,
    };

    const nextUnlockedCount = Math.max(
      this.data.unlockedCount || 1,
      Math.min(this.totalLevels, index + 2)
    );
    this.data.unlockedCount = nextUnlockedCount;
    this.data.unlockedLevels = Array.from({ length: nextUnlockedCount }, (_, i) => i + 1);
    this.data.completedLevels = Object.keys(this.data.levels)
      .map((k) => Number(k))
      .filter((idx) => this.data.levels[idx] && this.data.levels[idx].completed)
      .sort((a, b) => a - b)
      .map((idx) => idx + 1);

    this._save();
    return this.data;
  }
}

/**
 * DOM HUD, animated menu transitions, sub-screens, and responsive touch bindings.
 */

class UIManager {
  constructor(handlers) {
    this.handlers = handlers;

    this.hud = document.getElementById('hud');
    this.hudLevel = document.getElementById('hud-level');
    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudObjective = document.getElementById('hud-objective');
    this.hudTimer = document.getElementById('hud-timer');
    this.hudScore = document.getElementById('hud-score');
    this.hudStars = document.getElementById('hud-stars');
    this.hudCores = document.getElementById('hud-cores');
    this.hudTowers = document.getElementById('hud-towers');
    this.hudTowerGauges = document.getElementById('hud-tower-gauges');
    this.hudTargetPill = document.getElementById('hud-target-pill');
    this.hudTarget = document.getElementById('hud-target');
    this.hudWind = document.getElementById('hud-wind');
    this.hudWindBar = document.getElementById('hud-wind-bar');
    this.hudEnergyPill = document.getElementById('hud-energy-pill');
    this.hudEnergyBar = document.getElementById('hud-energy-bar');
    this.hudEnergy = document.getElementById('hud-energy');
    this.hudEmpPill = document.getElementById('hud-emp-pill');
    this.hudEmpCountdown = document.getElementById('hud-emp-countdown');
    this.hudStage = document.getElementById('hud-stage');
    this.hudRule = document.getElementById('hud-rule');
    this.hudRulePill = this.hudRule ? this.hudRule.closest('.hud-pill') : null;
    this.hudCoresPill = this.hudCores ? this.hudCores.closest('.hud-pill') : null;
    this.hudLives = document.getElementById('hud-lives');
    this.hudDashBar = document.getElementById('hud-dash-bar');

    this.ruleBanner = document.getElementById('rule-change-banner');
    this.ruleBannerStage = document.getElementById('rule-banner-stage');
    this.ruleBannerTitle = document.getElementById('rule-banner-title');
    this.ruleBannerDesc = document.getElementById('rule-banner-desc');
    this.ruleBannerHint = document.getElementById('rule-banner-hint');
    this.ruleGraceFill = document.getElementById('rule-grace-fill');

    this.screens = {
      start: document.getElementById('screen-start'),
      story: document.getElementById('screen-story'),
      levels: document.getElementById('screen-levels'),
      howto: document.getElementById('screen-howto'),
      settings: document.getElementById('screen-settings'),
      credits: document.getElementById('screen-credits'),
      paused: document.getElementById('screen-pause'),
      levelIntro: document.getElementById('screen-level-intro'),
      levelComplete: document.getElementById('screen-level-complete'),
      end: document.getElementById('screen-end'),
    };

    this.levelGrid = document.getElementById('level-grid');
    this.pauseSectorName = document.getElementById('pause-sector-name');
    this.introBadge = document.getElementById('intro-badge');
    this.introTitle = document.getElementById('intro-title');
    this.introEnv = document.getElementById('intro-env');
    this.introDesc = document.getElementById('intro-desc');
    this.introObjective = document.getElementById('intro-objective');
    this.introDifficulty = document.getElementById('intro-difficulty');
    this.introEnergy = document.getElementById('intro-energy');
    this.btnStartLevelReady = document.getElementById('btn-start-level-ready');
    this.btnIntroMenu = document.getElementById('btn-intro-menu');
    this.completeUnlockBadge = document.getElementById('complete-unlock-badge');
    this.completeTitle = document.getElementById('complete-title');
    this.completeSectorName = document.getElementById('complete-sector-name');
    this.completeStarReason = document.getElementById('complete-star-reason');
    this.completeScore = document.getElementById('complete-score');
    this.completeStars = document.getElementById('complete-stars');
    this.completeCores = document.getElementById('complete-cores');
    this.completeTime = document.getElementById('complete-time');
    this.completeWind = document.getElementById('complete-wind');
    this.completeBreakdown = document.getElementById('complete-breakdown');
    this.btnNextLevel = document.getElementById('btn-next-level');

    this.endBadge = document.getElementById('end-badge');
    this.endTitle = document.getElementById('end-title');
    this.endMessage = document.getElementById('end-message');
    this.endScoreBox = document.getElementById('end-score-box');
    this.endStarsBox = document.getElementById('end-stars-box');
    this.endTimeBox = document.getElementById('end-time-box');
    this.endScore = document.getElementById('end-score');
    this.endStars = document.getElementById('end-stars');
    this.endTime = document.getElementById('end-time');
    this.endSectors = document.getElementById('end-sectors');
    this.endCores = document.getElementById('end-cores');
    this.endBreakdown = document.getElementById('end-breakdown');
    this.btnRetryGame = document.getElementById('btn-retry-game');
    this.btnEndRestartLevel = document.getElementById('btn-end-restart-level');

    this.btnMute = document.getElementById('btn-mute');
    this.btnStartMute = document.getElementById('btn-start-mute');
    this.menuAudioStatus = document.getElementById('menu-audio-status');
    this.volumeSlider = document.getElementById('setting-volume');
    this.volumeVal = document.getElementById('setting-volume-val');
    this.musicVolumeSlider = document.getElementById('setting-music-volume');
    this.musicVolumeVal = document.getElementById('setting-music-volume-val');
    this.sfxVolumeSlider = document.getElementById('setting-sfx-volume');
    this.sfxVolumeVal = document.getElementById('setting-sfx-volume-val');
    this.btnToggleMusic = document.getElementById('btn-toggle-music');
    this.btnToggleSfx = document.getElementById('btn-toggle-sfx');
    this.btnSnow = document.getElementById('btn-setting-snow');
    this.btnShake = document.getElementById('btn-setting-shake');
    this.btnResetProgress = document.getElementById('btn-reset-progress');
    this.btnLevelsReset = document.getElementById('btn-levels-reset');
    this.resetConfirmBox = document.getElementById('reset-confirm-box');
    this.btnConfirmReset = document.getElementById('btn-confirm-reset');
    this.btnCancelReset = document.getElementById('btn-cancel-reset');
    this.resetStatusMsg = document.getElementById('reset-status-msg');
    this.interactionBar = document.getElementById('interaction-bar');
    this.equipTargetName = document.getElementById('equip-target-name');
    this.touchControls = document.getElementById('touch-controls');

    this.activeMenuSubscreen = null;

    this._bindButtons();
    this._bindTouchControls();
    this.updateTouchVisibility();
  }

  _bindButtons() {
    // Primary menu navigation
    document.getElementById('btn-start').addEventListener('click', () => this.handlers.onStart());
    document.getElementById('btn-menu-levels').addEventListener('click', () => this.openSubscreen('levels'));
    document.getElementById('btn-menu-howto').addEventListener('click', () => this.openSubscreen('howto'));
    document.getElementById('btn-menu-settings').addEventListener('click', () => this.openSubscreen('settings'));
    document.getElementById('btn-menu-credits').addEventListener('click', () => this.openSubscreen('credits'));
    document.getElementById('btn-open-tutorial').addEventListener('click', () => this.handlers.onOpenStory());

    // Back buttons
    document.getElementById('btn-levels-back').addEventListener('click', () => this.closeSubscreen());
    if (this.btnLevelsReset) {
      this.btnLevelsReset.addEventListener('click', () => {
        this.openSubscreen('settings', { promptReset: true });
      });
    }
    document.getElementById('btn-howto-back').addEventListener('click', () => this.closeSubscreen());
    document.getElementById('btn-settings-back').addEventListener('click', () => this.closeSubscreen());
    document.getElementById('btn-credits-back').addEventListener('click', () => this.closeSubscreen());

    if (this.btnResetProgress) {
      this.btnResetProgress.addEventListener('click', () => {
        this.handlers.onMenuNavigate();
        if (this.resetStatusMsg) this.resetStatusMsg.classList.add('hidden');
        if (this.resetConfirmBox) this.resetConfirmBox.classList.remove('hidden');
      });
    }
    if (this.btnCancelReset) {
      this.btnCancelReset.addEventListener('click', () => {
        this.handlers.onMenuNavigate();
        if (this.resetConfirmBox) this.resetConfirmBox.classList.add('hidden');
      });
    }
    if (this.btnConfirmReset) {
      this.btnConfirmReset.addEventListener('click', () => {
        if (this.resetConfirmBox) this.resetConfirmBox.classList.add('hidden');
        if (this.handlers.onResetProgress) {
          this.handlers.onResetProgress();
        }
        if (this.resetStatusMsg) {
          this.resetStatusMsg.textContent = 'All saved level progress, scores, times, and stars have been reset.';
          this.resetStatusMsg.classList.remove('hidden');
        }
      });
    }

    // Gameplay & end-state buttons
    document.getElementById('btn-resume').addEventListener('click', () => this.handlers.onResume());
    document.getElementById('btn-restart-level').addEventListener('click', () => this.handlers.onRestartLevel());
    document.getElementById('btn-quit-menu').addEventListener('click', () => this.handlers.onMainMenu());
    if (this.btnStartLevelReady) {
      this.btnStartLevelReady.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.handlers.onStartLoadedLevel) {
          this.handlers.onStartLoadedLevel();
        }
      });
    }
    if (this.btnIntroMenu) {
      this.btnIntroMenu.addEventListener('click', () => this.handlers.onMainMenu());
    }
    if (this.btnNextLevel) {
      this.btnNextLevel.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handlers.onNextLevel();
      });
    }
    document.getElementById('btn-replay-level').addEventListener('click', () => this.handlers.onRestartLevel());
    document.getElementById('btn-complete-menu').addEventListener('click', () => this.handlers.onMainMenu());
    document.getElementById('btn-end-restart-level').addEventListener('click', () => this.handlers.onRestartLevel());
    document.getElementById('btn-retry-game').addEventListener('click', () => this.handlers.onRetryGame());
    document.getElementById('btn-end-menu').addEventListener('click', () => this.handlers.onMainMenu());

    document.getElementById('btn-pause').addEventListener('click', () => this.handlers.onTogglePause());
    document.getElementById('btn-hud-restart').addEventListener('click', () => this.handlers.onRestartLevel());
    document.getElementById('btn-hud-settings').addEventListener('click', () => this.handlers.onOpenInGameSettings());
    this.btnMute.addEventListener('click', () => this.handlers.onToggleMute());
    this.btnStartMute.addEventListener('click', () => this.handlers.onToggleMute());

    // Settings controls
    this.volumeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      this.volumeVal.textContent = `${e.target.value}%`;
      this.handlers.onVolumeChange(val);
    });
    if (this.musicVolumeSlider) {
      this.musicVolumeSlider.addEventListener('input', (e) => {
        const val = Number(e.target.value) / 100;
        if (this.musicVolumeVal) this.musicVolumeVal.textContent = `${e.target.value}%`;
        this.handlers.onMusicVolumeChange(val);
      });
    }
    if (this.sfxVolumeSlider) {
      this.sfxVolumeSlider.addEventListener('input', (e) => {
        const val = Number(e.target.value) / 100;
        if (this.sfxVolumeVal) this.sfxVolumeVal.textContent = `${e.target.value}%`;
        this.handlers.onSfxVolumeChange(val);
      });
    }
    if (this.btnToggleMusic) {
      this.btnToggleMusic.addEventListener('click', () => this.handlers.onToggleMusicMute());
    }
    if (this.btnToggleSfx) {
      this.btnToggleSfx.addEventListener('click', () => this.handlers.onToggleSfxMute());
    }
    this.btnSnow.addEventListener('click', () => this.handlers.onToggleSnow());
    this.btnShake.addEventListener('click', () => this.handlers.onToggleShake());

    // Interactive equipment buttons (support hold-to-adjust + click)
    const eqHoldMap = [
      { id: 'btn-eq-rotor-l', key: 'rotorLeft' },
      { id: 'btn-eq-rotor-r', key: 'rotorRight' },
      { id: 'btn-eq-valve-open', key: 'valveOpen' },
      { id: 'btn-eq-valve-close', key: 'valveClose' },
    ];
    for (const item of eqHoldMap) {
      const btn = document.getElementById(item.id);
      if (!btn) continue;
      const activePointers = new Set();
      const down = (e) => {
        e.preventDefault();
        activePointers.add(e.pointerId ?? 'mouse');
        if (e.pointerId !== undefined && btn.setPointerCapture) {
          try { btn.setPointerCapture(e.pointerId); } catch {}
        }
        btn.classList.add('active');
        this.handlers.onEquipmentHold(item.key, true);
      };
      const up = (e) => {
        e.preventDefault();
        activePointers.delete(e.pointerId ?? 'mouse');
        if (activePointers.size === 0) {
          btn.classList.remove('active');
          this.handlers.onEquipmentHold(item.key, false);
        }
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
    }

    document.getElementById('btn-eq-interact').addEventListener('click', () => {
      this.handlers.onEquipmentInteract();
    });

    document.getElementById('btn-rule-ready').addEventListener('click', () => {
      this.handlers.onRuleAcknowledge();
    });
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

      const activePointers = new Set();

      const press = (e) => {
        e.preventDefault();
        activePointers.add(e.pointerId ?? 'touch');
        if (e.pointerId !== undefined && el.setPointerCapture) {
          try { el.setPointerCapture(e.pointerId); } catch {}
        }
        el.classList.add('active');
        this.handlers.onTouchInput(item.key, true, item.trigger);
      };

      const release = (e) => {
        e.preventDefault();
        activePointers.delete(e.pointerId ?? 'touch');
        if (activePointers.size === 0) {
          el.classList.remove('active');
          this.handlers.onTouchInput(item.key, false);
        }
      };

      el.addEventListener('pointerdown', press);
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      el.addEventListener('lostpointercapture', release);
    }
  }

  populateLevels(levels, progressStore) {
    if (levels) this._levelsRef = levels;
    if (progressStore) this._progressRef = progressStore;
    const list = levels || this._levelsRef || [];
    const store = progressStore || this._progressRef;

    this.levelGrid.innerHTML = '';
    list.forEach((lvl, idx) => {
      const unlocked = store ? store.isUnlocked(idx) : idx === 0;
      const rec = store ? store.getLevelRecord(idx) : { completed: false, bestScore: 0, stars: 0 };

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-card${unlocked ? '' : ' is-locked'}`;
      btn.disabled = !unlocked;
      btn.dataset.levelIndex = String(idx);
      btn.dataset.levelId = String(lvl.id || idx + 1);
      btn.dataset.unlocked = unlocked ? 'true' : 'false';
      btn.setAttribute('aria-disabled', unlocked ? 'false' : 'true');

      const statusLabel = rec.completed ? 'Completed ✓' : unlocked ? 'UNLOCKED' : 'LOCKED 🔒';
      const statusClass = rec.completed ? 'status-done' : unlocked ? 'status-open' : 'status-locked';
      const bestScoreVal = rec.bestScore > 0 ? String(rec.bestScore) : '0';
      const bestText = rec.completed || rec.bestScore > 0 || rec.bestTime > 0
        ? (rec.bestTime > 0 ? `Best: ${bestScoreVal} · ${rec.bestTime.toFixed(1)}s` : `Best: ${bestScoreVal}`)
        : 'Best: —';
      const actionLabel = !unlocked ? 'Locked' : rec.completed ? 'Replay ▸' : 'Play ▸';

      btn.innerHTML = `
        <div class="level-card-top">
          <span class="level-card-num">LEVEL ${idx + 1}</span>
          <span class="level-diff">${lvl.difficulty || 'Normal'}</span>
        </div>
        <span class="level-card-title">${lvl.name}</span>
        <div class="level-card-status">
          <span class="${statusClass}">${statusLabel}</span>
          <span class="stars-value">${formatStars(rec.stars)}</span>
        </div>
        <div class="level-card-footer">
          <span>${bestText}</span>
          <span>${actionLabel}</span>
        </div>
      `;

      if (unlocked) {
        btn.addEventListener('click', () => this.handlers.onSelectLevel(idx));
      }
      this.levelGrid.appendChild(btn);
    });
  }

  _setPanelVisible(panelEl, visible) {
    if (!panelEl) return;
    panelEl.classList.toggle('is-active', visible);
    panelEl.classList.toggle('is-hidden', !visible);
  }

  openSubscreen(name, { keepHudVisible = false, promptReset = false } = {}) {
    this.handlers.onMenuNavigate();
    this.activeMenuSubscreen = name;
    if (name === 'levels') {
      if (this.handlers.onOpenLevels) {
        this.handlers.onOpenLevels();
      } else if (this._levelsRef) {
        this.populateLevels(this._levelsRef, this._progressRef);
      }
    }
    this._setPanelVisible(this.screens.start, false);
    if (!keepHudVisible) {
      this._setPanelVisible(this.screens.paused, false);
    }
    if (this.resetConfirmBox) {
      this.resetConfirmBox.classList.toggle('hidden', !(name === 'settings' && promptReset));
    }
    if (this.resetStatusMsg) {
      this.resetStatusMsg.classList.add('hidden');
    }
    this._setPanelVisible(this.screens.levels, name === 'levels');
    this._setPanelVisible(this.screens.howto, name === 'howto');
    this._setPanelVisible(this.screens.settings, name === 'settings');
    this._setPanelVisible(this.screens.credits, name === 'credits');
  }

  closeSubscreen() {
    this.handlers.onMenuNavigate();
    this.activeMenuSubscreen = null;
    if (this.resetConfirmBox) this.resetConfirmBox.classList.add('hidden');
    if (this.resetStatusMsg) this.resetStatusMsg.classList.add('hidden');
    this._setPanelVisible(this.screens.levels, false);
    this._setPanelVisible(this.screens.howto, false);
    this._setPanelVisible(this.screens.settings, false);
    this._setPanelVisible(this.screens.credits, false);
    if (this.handlers.onSettingsClose && this.handlers.onSettingsClose()) {
      return;
    }
    this._setPanelVisible(this.screens.start, true);
  }

  updateTouchVisibility(isPlaying = false) {
    const hasTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(any-pointer: coarse)').matches ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0) ||
      window.innerWidth <= 900;
    this.touchControls.classList.toggle('hidden', !(isPlaying && hasTouch));
  }

  setMuted(muted) {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
    this.btnStartMute.textContent = muted ? 'Sound: Off' : 'Sound: On';
    if (this.menuAudioStatus) {
      this.menuAudioStatus.textContent = muted ? 'AUDIO: MUTED' : 'AUDIO: ONLINE';
    }
  }

  setSettingsUI({
    volume,
    musicVolume = 0.55,
    sfxVolume = 0.75,
    musicMuted = false,
    sfxMuted = false,
    snowMode,
    shakeEnabled,
  }) {
    const pct = Math.round(volume * 100);
    this.volumeSlider.value = String(pct);
    this.volumeVal.textContent = `${pct}%`;

    const musicPct = Math.round(musicVolume * 100);
    if (this.musicVolumeSlider) this.musicVolumeSlider.value = String(musicPct);
    if (this.musicVolumeVal) this.musicVolumeVal.textContent = `${musicPct}%`;
    if (this.btnToggleMusic) this.btnToggleMusic.textContent = musicMuted ? 'Muted' : 'On';

    const sfxPct = Math.round(sfxVolume * 100);
    if (this.sfxVolumeSlider) this.sfxVolumeSlider.value = String(sfxPct);
    if (this.sfxVolumeVal) this.sfxVolumeVal.textContent = `${sfxPct}%`;
    if (this.btnToggleSfx) this.btnToggleSfx.textContent = sfxMuted ? 'Muted' : 'On';

    const snowLabel = snowMode === 'high' ? 'High' : snowMode === 'low' ? 'Low' : 'Off';
    this.btnSnow.textContent = snowLabel;
    this.btnShake.textContent = shakeEnabled ? 'On' : 'Off';
  }

  showScreen(state, data = {}) {
    Object.values(this.screens).forEach((el) => this._setPanelVisible(el, false));
    this.activeMenuSubscreen = null;

    const playingOrPaused = state !== 'start' && state !== 'story';
    const hideRuleAndCores = Boolean(data.hideRuleAndCores ?? data.isTrainingRoom);
    this.hud.classList.toggle('hidden', !playingOrPaused);
    if (this.hudRulePill) {
      this.hudRulePill.classList.toggle('hidden', hideRuleAndCores);
    }
    if (this.hudCoresPill) {
      this.hudCoresPill.classList.toggle('hidden', hideRuleAndCores);
    }
    if (this.hudEnergyPill) {
      this.hudEnergyPill.classList.toggle('hidden', !Boolean(data.hasEnergyLimit));
    }
    if (this.hudEmpPill) {
      this.hudEmpPill.classList.toggle('hidden', !Boolean(data.hasEmp));
    }
    if (this.hudTowerGauges) {
      this.hudTowerGauges.classList.toggle('hidden', Boolean(data.isTutorialGrid));
    }
    if (this.hudTargetPill) {
      this.hudTargetPill.classList.toggle('hidden', Boolean(data.isTutorialGrid));
    }
    this.interactionBar.classList.toggle('hidden', state !== 'playing' || Boolean(data.isTutorialGrid));
    this.updateTouchVisibility(state === 'playing');

    if (state === 'start') {
      this._setPanelVisible(this.screens.start, true);
    } else if (state === 'story') {
      this._setPanelVisible(this.screens.story, true);
    } else if (state === 'paused') {
      this.pauseSectorName.textContent = data.sectorName || '';
      this._setPanelVisible(this.screens.paused, true);
    } else if (state === 'levelIntro') {
      if (this.introBadge) {
        this.introBadge.textContent = `LEVEL ${data.levelNumber || 1} OF ${data.totalLevels || 5}`;
      }
      if (this.introTitle) {
        this.introTitle.textContent = data.title || 'Sector Calibration';
      }
      if (this.introEnv) {
        this.introEnv.textContent = data.environmentLabel || 'CRYO FACILITY';
      }
      if (this.introDesc) {
        this.introDesc.textContent = data.description || '';
      }
      if (this.introObjective) {
        this.introObjective.textContent = data.objectiveText || 'Stabilize all wind towers.';
      }
      if (this.introDifficulty) {
        this.introDifficulty.textContent = data.difficulty || 'Normal';
      }
      if (this.introEnergy) {
        this.introEnergy.textContent = data.energyText || '100%';
      }
      this._setPanelVisible(this.screens.levelIntro, true);
    } else if (state === 'levelComplete') {
      if (this.completeUnlockBadge) {
        this.completeUnlockBadge.textContent = data.unlockedNextLevelNum
          ? `LEVEL ${data.unlockedNextLevelNum} UNLOCKED`
          : 'BEACON CALIBRATED';
      }
      this.completeTitle.textContent = data.levelNumber
        ? `LEVEL ${data.levelNumber} COMPLETED!`
        : 'Level Completed!';
      if (this.completeSectorName) {
        this.completeSectorName.textContent = data.sectorName || '';
      }
      if (this.completeStarReason) {
        this.completeStarReason.textContent = data.starReason || '';
      }
      if (this.completeScore) this.completeScore.textContent = String(data.score ?? 0);
      if (this.completeStars) this.completeStars.textContent = formatStars(data.stars ?? 1);
      this.completeCores.textContent = `${data.cores} / ${data.totalCores}`;
      this.completeTime.textContent = data.unlimitedTime ? 'Unlimited' : `${data.time.toFixed(1)}s`;
      this.completeWind.textContent = `${Math.round(data.peakWind)}%`;
      this._renderBreakdown(this.completeBreakdown, data.breakdown);
      if (this.btnStartLevelReady) {
      this.btnStartLevelReady.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.handlers.onStartLoadedLevel) {
          this.handlers.onStartLoadedLevel();
        }
      });
    }
    if (this.btnIntroMenu) {
      this.btnIntroMenu.addEventListener('click', () => this.handlers.onMainMenu());
    }
    if (this.btnNextLevel) {
        this.btnNextLevel.disabled = false;
        this.btnNextLevel.classList.remove('hidden');
      }
      this.screens.levelComplete.classList.add('is-win');
      this._setPanelVisible(this.screens.levelComplete, true);
    } else if (state === 'victory' || state === 'gameOver') {
      const won = state === 'victory';
      const energyEmpty = Boolean(data.energyDepleted);
      this.screens.end.classList.toggle('is-win', won);
      this.screens.end.classList.toggle('is-lose', !won);
      if (this.endBadge) {
        this.endBadge.classList.toggle('badge-win', won);
        this.endBadge.classList.toggle('badge-lose', !won);
      }
      this.endBadge.textContent = won
        ? 'POWER CORE ONLINE'
        : data.failureBadge || (energyEmpty ? 'ENERGY DEPLETED' : 'SYSTEM CRITICAL');
      this.endTitle.textContent = won ? 'CRYO FACILITY RESTORED!' : 'System Unstable!';
      this.endMessage.textContent = won
        ? (data.starReason
            ? `${data.starReason} All six wind towers and the central cryogenic power core are stabilized.`
            : 'All six wind towers and the central cryogenic power core are stabilized. Facility power and lighting restored.')
        : (data.failureReason ||
            (energyEmpty
              ? 'The energy meter reached zero before all wind towers stabilized.'
              : 'Sub-zero turbulence overwhelmed the MK-IV probe. Re-deploy to retry calibration.'));
      if (this.endScoreBox) this.endScoreBox.classList.toggle('hidden', false);
      if (this.endStarsBox) this.endStarsBox.classList.toggle('hidden', !won);
      if (this.endTimeBox) this.endTimeBox.classList.toggle('hidden', !won);
      if (this.endScore) this.endScore.textContent = String(data.score ?? 0);
      if (won) {
        if (this.endStars) this.endStars.textContent = formatStars(data.stars ?? 1);
        if (this.endTime) {
          this.endTime.textContent = data.unlimitedTime ? 'Unlimited' : `${(data.time ?? 0).toFixed(1)}s`;
        }
        this._renderBreakdown(this.endBreakdown, data.breakdown);
      } else if (this.endBreakdown) {
        this.endBreakdown.innerHTML = '';
        this.endBreakdown.classList.add('hidden');
      }
      this.endSectors.textContent = `${data.sectorsCleared} / ${data.totalSectors}`;
      this.endCores.textContent = String(data.totalCoresCollected);
      if (this.btnEndRestartLevel) {
        this.btnEndRestartLevel.textContent = won ? 'Replay Level' : 'Retry Level';
        this.btnEndRestartLevel.classList.toggle('hidden', false);
      }
      if (this.btnRetryGame) {
        this.btnRetryGame.textContent = 'Play From Level 1';
        this.btnRetryGame.classList.toggle('hidden', !won);
      }
      this._setPanelVisible(this.screens.end, true);
    }
  }

  _renderBreakdown(container, breakdown) {
    if (!container) return;
    if (!breakdown) {
      container.innerHTML = '';
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');
    const entries = [
      ['Rotor Align', breakdown.rotorScore],
      ['Valve Eff', breakdown.valveScore],
      ['Speed', breakdown.speedScore],
      ['Obstacle Avoid', breakdown.obstacleScore],
      ['Wind Stability', breakdown.stabilityScore],
      ['Energy Bonus', breakdown.energyBonus],
    ];
    container.innerHTML = entries
      .map(
        ([label, pts]) =>
          `<div class="breakdown-item"><span>${label}</span><span class="breakdown-val">+${Math.round(pts || 0)}</span></div>`
      )
      .join('');
  }

  updateEquipmentTarget(text, isEngaged = false) {
    if (!this.equipTargetName) return;
    this.equipTargetName.textContent = isEngaged ? `${text} [ENGAGED]` : text;
  }

  updateRule(stage, totalStages, rule) {
    if (this.hudStage) this.hudStage.textContent = `STAGE ${stage}/${totalStages}`;
    if (this.hudRule && rule) this.hudRule.textContent = rule.title;
  }

  showRuleChangeBanner(stage, rule, ratio = 1) {
    if (!this.ruleBanner || !rule) return;
    this.ruleBannerStage.textContent = `STAGE ${stage} CHECKPOINT`;
    this.ruleBannerTitle.textContent = 'RULE CHANGED — NEWLY VALID TILES HIGHLIGHTED';
    this.ruleBannerDesc.textContent = rule.title;
    this.ruleBannerHint.textContent = `Valid examples: ${rule.hint}`;
    this.ruleGraceFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    this._setPanelVisible(this.ruleBanner, true);
  }

  updateRuleBannerProgress(ratio) {
    if (this.ruleGraceFill) {
      this.ruleGraceFill.style.width = `${Math.max(0, Math.min(100, ratio * 100))}%`;
    }
  }

  hideRuleChangeBanner() {
    if (this.ruleBanner) {
      this._setPanelVisible(this.ruleBanner, false);
    }
  }

  updateHUD({
    levelIndex,
    totalLevels,
    levelName = '',
    objectiveText = '',
    timeSeconds = 0,
    isCountdown = false,
    unlimitedTime = false,
    score = 0,
    stars = 1,
    cores,
    totalCores,
    balancedTowers = 0,
    totalTowers = 0,
    towers = [],
    targetMin = 58,
    targetMax = 82,
    windPercent = 0,
    windColor = '#38bdf8',
    energyPercent = 100,
    empCountdown = null,
    empWarning = false,
    empAllShielded = false,
    lives,
    dashCharge,
  }) {
    const padNum = String(levelIndex + 1).padStart(2, '0');
    const padTot = String(totalLevels).padStart(2, '0');
    this.hudLevel.textContent = `${padNum} / ${padTot}`;
    if (this.hudLevelName && levelName) {
      this.hudLevelName.textContent = levelName.replace(/^Level \d+:\s*/i, '');
    }
    if (this.hudObjective) {
      this.hudObjective.textContent = objectiveText;
    }
    if (this.hudTimer) {
      if (unlimitedTime) {
        this.hudTimer.textContent = 'UNLIMITED';
      } else {
        const displaySecs = isCountdown ? Math.ceil(Math.max(0, timeSeconds)) : Math.floor(Math.max(0, timeSeconds));
        const mins = Math.floor(displaySecs / 60);
        const secs = displaySecs % 60;
        this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      }
    }
    if (this.hudScore) {
      this.hudScore.textContent = String(Math.round(score));
    }
    if (this.hudStars) {
      this.hudStars.textContent = formatStars(stars);
    }
    this.hudCores.textContent = `${cores} / ${totalCores}`;
    if (this.hudTowers) {
      this.hudTowers.textContent = `${balancedTowers} / ${totalTowers}`;
    }
    if (this.hudTowerGauges) {
      if (towers.length > 0) {
        const chipsHtml = towers
          .map((t, i) => {
            const st = t.getIndicatorState();
            return `<div class="tower-chip" style="border-color:${st.color}66"><span class="tower-chip-dot" style="background:${st.color}"></span><span>T${i + 1}</span><span style="color:${st.color}">${Math.round(t.displayPercent)}%</span></div>`;
          })
          .join('');
        if (this._lastTowerChips !== chipsHtml) {
          this._lastTowerChips = chipsHtml;
          this.hudTowerGauges.innerHTML = chipsHtml;
        }
      } else if (this._lastTowerChips) {
        this._lastTowerChips = '';
        this.hudTowerGauges.innerHTML = '';
      }
    }
    if (this.hudTarget) {
      this.hudTarget.textContent = `${targetMin}%–${targetMax}%`;
    }
    this.hudWind.textContent = `${Math.round(windPercent)}%`;
    this.hudWind.style.color = windColor;
    if (this.hudWindBar) {
      this.hudWindBar.style.width = `${Math.max(0, Math.min(100, windPercent))}%`;
      this.hudWindBar.style.background = windColor;
    }
    if (this.hudEnergy && this.hudEnergyBar) {
      const safeEnergy = Math.max(0, Math.min(100, Math.round(energyPercent)));
      const energyColor = safeEnergy > 40 ? '#22c55e' : safeEnergy > 20 ? '#facc15' : '#ef4444';
      this.hudEnergy.textContent = `${safeEnergy}%`;
      this.hudEnergy.style.color = energyColor;
      this.hudEnergyBar.style.width = `${safeEnergy}%`;
      this.hudEnergyBar.style.background = energyColor;
    }
    if (this.hudEmpCountdown) {
      if (empAllShielded) {
        this.hudEmpCountdown.textContent = 'SHIELDED';
        this.hudEmpCountdown.style.color = '#5eead4';
      } else if (empCountdown !== null) {
        this.hudEmpCountdown.textContent = empWarning ? `WARN ${empCountdown.toFixed(1)}s` : `${empCountdown.toFixed(1)}s`;
        this.hudEmpCountdown.style.color = empWarning ? '#fde047' : '#38bdf8';
      }
    }
    this.hudLives.textContent = String(lives);
    this.hudDashBar.style.width = `${Math.round(dashCharge * 100)}%`;
  }
}
