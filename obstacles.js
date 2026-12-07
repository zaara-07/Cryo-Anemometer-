import {
  calculateWindSystem,
  clamp,
  lerp,
  normalizeAngleDeg,
  pointToSegmentDistance,
  rectIntersects,
} from './physics.js';

export class ParticleSystem {
  constructor(maxParticles = 180) {
    this.particles = [];
    this.maxParticles = maxParticles;
  }

  emit(x, y, count = 8, options = {}) {
    const {
      color = '#7dd3fc',
      speedMin = 30,
      speedMax = 140,
      lifeMin = 0.25,
      lifeMax = 0.65,
      sizeMin = 2,
      sizeMax = 4.5,
      angle = 0,
      spread = Math.PI * 2,
      gravity = 160,
    } = options;

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const a = angle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life,
        maxLife: life,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        gravity,
      });
    }
  }

  clear() {
    this.particles.length = 0;
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * Base class for all reusable obstacles in Cryo Anemometer.
 * Defines shared collision, pre-activation warning state, and knockback contracts.
 */
export class Obstacle {
  constructor({ id = null, label = '', type = 'obstacle', x = 0, y = 0, w = 0, h = 0 } = {}) {
    this.id = id;
    this.label = label;
    this.type = type;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.solid = false;
    this.warningActive = false;
    this.dangerActive = false;
    this.dx = 0;
    this.dy = 0;
  }

  get isWarning() {
    return this.warningActive;
  }

  get isDanger() {
    return this.dangerActive;
  }

  update(_dt) {}

  hitsBody(body) {
    if (!this.dangerActive || this.w <= 0 || this.h <= 0) return false;
    return rectIntersects(body, this);
  }

  getKnockback(body) {
    const cx = this.x + this.w * 0.5;
    const bx = body.x + body.w * 0.5;
    const pushDir = bx < cx ? -1 : 1;
    return { vx: pushDir * 220, vy: -260 };
  }

  draw(_ctx) {}
}

export class Platform extends Obstacle {
  constructor({
    x,
    y,
    w,
    h,
    kind = 'solid',
    moveRangeX = 0,
    moveRangeY = 0,
    moveSpeed = 1.4,
    movePhase = 0,
    crumbleDelay = 0.65,
  }) {
    super({
      type: kind === 'crumble' ? 'frost_fracture' : 'platform',
      x,
      y,
      w,
      h,
    });
    this.baseX = x;
    this.baseY = y;
    this.kind = kind; // 'solid' | 'ice' | 'crumble'
    this.solid = true;
    this.friction = kind === 'ice' ? 0.18 : 1.0;

    // Patrol motion state (used by moving brittle frost fractures)
    this.moveRangeX = moveRangeX;
    this.moveRangeY = moveRangeY;
    this.moveSpeed = moveSpeed;
    this.moveTime = movePhase;
    this.dx = 0;
    this.dy = 0;

    // Crumble state
    this.crumbleDelay = crumbleDelay;
    this.crumbleTimer = 0;
    this.respawnTimer = 0;
    this.isCrumbling = false;
    this.justCracked = false;
    this.justShattered = false;
  }

  onStepped(dt) {
    if (this.kind === 'crumble' && this.solid) {
      if (this.crumbleTimer === 0) {
        this.justCracked = true;
      }
      this.isCrumbling = true;
      this.warningActive = true;
      this.crumbleTimer += dt;
      if (this.crumbleTimer >= this.crumbleDelay) {
        this.solid = false;
        this.isCrumbling = false;
        this.warningActive = false;
        this.crumbleTimer = 0;
        this.respawnTimer = 2.6;
        this.justShattered = true;
      }
    }
  }

  update(dt) {
    this.justCracked = false;
    this.justShattered = false;
    if (this.moveRangeX !== 0 || this.moveRangeY !== 0) {
      const prevX = this.x;
      const prevY = this.y;
      this.moveTime += dt * this.moveSpeed;
      this.x = this.baseX + Math.sin(this.moveTime) * this.moveRangeX;
      this.y = this.baseY + (this.moveRangeY !== 0 ? Math.sin(this.moveTime * 0.9) * this.moveRangeY : 0);
      this.dx = this.x - prevX;
      this.dy = this.y - prevY;
    } else {
      this.dx = 0;
      this.dy = 0;
    }

    if (this.kind !== 'crumble') return;
    if (!this.solid) {
      this.respawnTimer -= dt;
      this.warningActive = this.respawnTimer <= 0.6;
      if (this.respawnTimer <= 0) {
        this.solid = true;
        this.crumbleTimer = 0;
        this.warningActive = false;
      }
    } else if (!this.isCrumbling && this.crumbleTimer > 0) {
      this.crumbleTimer = Math.max(0, this.crumbleTimer - dt * 0.5);
      this.warningActive = this.crumbleTimer > 0;
    } else if (!this.isCrumbling) {
      this.warningActive = false;
    }
    this.isCrumbling = false;
  }

  draw(ctx) {
    if (this.moveRangeX !== 0 || this.moveRangeY !== 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.24)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(this.baseX - this.moveRangeX + this.w * 0.5, this.baseY - this.moveRangeY + this.h * 0.5);
      ctx.lineTo(this.baseX + this.moveRangeX + this.w * 0.5, this.baseY + this.moveRangeY + this.h * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (!this.solid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.restore();
      return;
    }

    const shakeX = this.kind === 'crumble' && this.crumbleTimer > 0
      ? Math.sin(this.crumbleTimer * 52) * 2.5
      : 0;

    ctx.save();
    ctx.translate(shakeX, 0);

    if (this.kind === 'ice') {
      // Ice-covered floor: crystalline glacier slab + specular facets + hanging icicles
      const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.h);
      grad.addColorStop(0, '#e0f2fe');
      grad.addColorStop(0.28, '#38bdf8');
      grad.addColorStop(0.7, '#0369a1');
      grad.addColorStop(1, '#082f49');
      ctx.fillStyle = grad;
      ctx.fillRect(this.x, this.y, this.w, this.h);

      // Crystalline ice facets
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      for (let fx = this.x + 12; fx < this.x + this.w - 18; fx += 34) {
        ctx.beginPath();
        ctx.moveTo(fx, this.y + 4);
        ctx.lineTo(fx + 14, this.y + 4);
        ctx.lineTo(fx + 6, this.y + Math.min(this.h - 2, 16));
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#f0f9ff';
      ctx.fillRect(this.x, this.y, this.w, 4);

      // Small hanging icicles underneath elevated ice floors
      if (this.h <= 32) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
        for (let ix = this.x + 14; ix < this.x + this.w - 14; ix += 28) {
          const icicleLen = 6 + ((ix * 3) % 7);
          ctx.beginPath();
          ctx.moveTo(ix, this.y + this.h);
          ctx.lineTo(ix + 3.5, this.y + this.h + icicleLen);
          ctx.lineTo(ix + 7, this.y + this.h);
          ctx.closePath();
          ctx.fill();
        }
      }
    } else if (this.kind === 'crumble') {
      const ratio = 1 - clamp(this.crumbleTimer / Math.max(0.1, this.crumbleDelay), 0, 1);
      ctx.fillStyle = `rgba(56, 132, 178, ${0.42 + 0.42 * ratio})`;
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.fillStyle = this.crumbleTimer > 0
        ? '#fde047'
        : `rgba(224, 242, 254, ${0.35 + 0.3 * ratio})`;
      ctx.fillRect(this.x, this.y, this.w * (this.crumbleTimer > 0 ? ratio : 1), 3.5);
      ctx.strokeStyle = this.crumbleTimer > 0 ? '#facc15' : '#7dd3fc';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(this.x, this.y, this.w, this.h);

      if (this.crumbleTimer > 0.08) {
        ctx.font = '700 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('CRACKING!', this.x + this.w * 0.5, this.y - 5);
      }

      // Fracture lines
      ctx.strokeStyle = this.crumbleTimer > 0 ? '#fef08a' : '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(this.x + this.w * 0.26, this.y);
      ctx.lineTo(this.x + this.w * 0.4, this.y + this.h * 0.65);
      ctx.lineTo(this.x + this.w * 0.34, this.y + this.h);
      ctx.moveTo(this.x + this.w * 0.72, this.y + this.h);
      ctx.lineTo(this.x + this.w * 0.62, this.y + this.h * 0.35);
      ctx.stroke();
    } else {
      // Industrial futuristic metal platform with girder truss & glowing deck edge
      const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.h);
      grad.addColorStop(0, '#1e3a5f');
      grad.addColorStop(0.5, '#10243d');
      grad.addColorStop(1, '#071322');
      ctx.fillStyle = grad;
      ctx.fillRect(this.x, this.y, this.w, this.h);

      // Diagonal truss ribbing on girders
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 1.5;
      const step = 28;
      ctx.beginPath();
      for (let gx = this.x + 8; gx < this.x + this.w - step; gx += step) {
        ctx.moveTo(gx, this.y + 6);
        ctx.lineTo(gx + step * 0.6, this.y + Math.min(this.h - 4, 22));
      }
      ctx.stroke();

      // Glowing cyan top deck rail & bolted corner nodes
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(this.x, this.y, this.w, 4);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(this.x + 4, this.y + 1, 8, 2);
      ctx.fillRect(this.x + this.w - 12, this.y + 1, 8, 2);

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
      ctx.strokeRect(this.x, this.y, this.w, this.h);
    }

    ctx.restore();
  }
}

export class WindZone extends Obstacle {
  constructor({
    x,
    y,
    w,
    h,
    forceX = 0,
    forceY = -1750,
    altForceX = null,
    altForceY = null,
    shiftPeriod = 0,
    shiftPhase = 0,
    pulsing = false,
    unstable = false,
    period = 3.2,
    warningDuration = 0.85,
    controlledBy = null,
  }) {
    super({
      type: unstable || pulsing || (shiftPeriod > 0 && (altForceX !== null || altForceY !== null))
        ? 'unstable_wind'
        : 'wind_zone',
      x,
      y,
      w,
      h,
    });
    this.baseForceX = forceX;
    this.baseForceY = forceY;
    this.altForceX = altForceX;
    this.altForceY = altForceY;
    this.shiftPeriod = shiftPeriod;
    this.shiftPhase = shiftPhase;
    this.forceX = forceX;
    this.forceY = forceY;
    this.pulsing = pulsing;
    this.unstable = unstable;
    this.period = period;
    this.warningDuration = warningDuration;
    this.controlledBy = controlledBy;
    this.powerScale = 1;
    this.timer = 0;
    this.active = true;
    this.isShifting = shiftPeriod > 0 && (altForceX !== null || altForceY !== null);
    this.streaks = Array.from({ length: Math.max(6, Math.floor((w * h) / 4800)) }, () => ({
      rx: Math.random(),
      ry: Math.random(),
      len: 14 + Math.random() * 18,
    }));
  }

  update(dt) {
    this.timer += dt;
    this.warningActive = false;

    let fx = this.baseForceX;
    let fy = this.baseForceY;
    if (this.isShifting) {
      const cyclePos = ((this.timer + this.shiftPhase) % this.shiftPeriod) / this.shiftPeriod;
      const wave = Math.sin(cyclePos * Math.PI * 2);
      const blend = clamp(0.5 + 0.72 * wave, 0, 1);
      fx = lerp(this.baseForceX, this.altForceX ?? this.baseForceX, blend);
      fy = lerp(this.baseForceY, this.altForceY ?? this.baseForceY, blend);
      // Warn right before shifting peak reversal
      if (Math.abs(wave) < 0.35) {
        this.warningActive = true;
      }
    }
    this.forceX = fx * this.powerScale;
    this.forceY = fy * Math.abs(this.powerScale);

    if (Math.abs(this.powerScale) < 0.1) {
      this.active = false;
      this.warningActive = false;
      return;
    }

    if (this.pulsing || this.unstable) {
      const cycleT = this.timer % this.period;
      const onDuration = this.period * 0.62;
      const warnStart = Math.max(onDuration, this.period - this.warningDuration);
      this.active = cycleT < onDuration;
      if (!this.active && cycleT >= warnStart) {
        this.warningActive = true;
      }
    } else {
      this.active = true;
    }

    if (!this.active) return;

    const mag = Math.hypot(this.forceX, this.forceY) || 1;
    const vx = (this.forceX / mag) * 0.75;
    const vy = (this.forceY / mag) * 0.75;

    for (const s of this.streaks) {
      s.rx = (s.rx + vx * dt + 1) % 1;
      s.ry = (s.ry + vy * dt + 1) % 1;
    }
  }

  draw(ctx) {
    ctx.save();

    // Wind tunnel interior energy field
    const grad = ctx.createLinearGradient(this.x, this.y + this.h, this.x, this.y);
    grad.addColorStop(0, this.active ? 'rgba(56, 189, 248, 0.14)' : 'rgba(148, 163, 184, 0.03)');
    grad.addColorStop(1, this.active ? 'rgba(45, 212, 191, 0.06)' : 'rgba(148, 163, 184, 0.02)');
    ctx.fillStyle = grad;
    ctx.fillRect(this.x, this.y, this.w, this.h);

    // Side containment energy rails
    ctx.strokeStyle = this.warningActive
      ? 'rgba(251, 191, 36, 0.72)'
      : this.active
        ? 'rgba(94, 234, 212, 0.38)'
        : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = this.warningActive ? 2.4 : 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x, this.y + this.h);
    ctx.moveTo(this.x + this.w, this.y);
    ctx.lineTo(this.x + this.w, this.y + this.h);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!this.active && this.warningActive) {
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('GUST WARNING!', this.x + this.w * 0.5, this.y + 18);
    }

    // Metallic intake/exhaust tunnel vents at base & top
    ctx.fillStyle = '#132a46';
    ctx.strokeStyle = this.active ? '#38bdf8' : '#475569';
    ctx.lineWidth = 1.5;
    ctx.fillRect(this.x - 4, this.y + this.h - 10, this.w + 8, 10);
    ctx.strokeRect(this.x - 4, this.y + this.h - 10, this.w + 8, 10);
    ctx.fillRect(this.x - 4, this.y, this.w + 8, 7);
    ctx.strokeRect(this.x - 4, this.y, this.w + 8, 7);

    if (this.active) {
      const angle = Math.atan2(this.forceY, this.forceX);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);

      // Animated airflow streaks
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 2;
      for (const s of this.streaks) {
        const sx = this.x + s.rx * this.w;
        const sy = this.y + s.ry * this.h;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + dx * s.len, sy + dy * s.len);
        ctx.stroke();
      }

      // Directional chevron indicator in tunnel center
      const cx = this.x + this.w * 0.5;
      const cy = this.y + this.h * 0.5 + Math.sin(this.timer * 4) * 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = this.isShifting ? 'rgba(250, 204, 21, 0.82)' : 'rgba(94, 234, 212, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.moveTo(2, -7);
      ctx.lineTo(10, 0);
      ctx.lineTo(2, 7);
      ctx.stroke();
      ctx.restore();

      if (this.isShifting) {
        ctx.font = '700 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText('SHIFTING FLOW', cx, this.y + 18);
      }
    }
    ctx.restore();
  }
}

export class CryoSpike extends Obstacle {
  constructor({ x, y, w = 28, h = 22, orientation = 'up' }) {
    super({ type: 'spike', x, y, w, h });
    this.orientation = orientation;
    this.dangerActive = true;
  }

  getKnockback() {
    return { vx: null, vy: -320 };
  }

  hitsBody(body) {
    const pad = 4;
    const hitbox = {
      x: this.x + pad,
      y: this.y + pad,
      w: Math.max(4, this.w - pad * 2),
      h: Math.max(4, this.h - pad * 2),
    };
    return rectIntersects(body, hitbox);
  }

  draw(ctx) {
    ctx.save();
    const teeth = Math.max(2, Math.round(
      (this.orientation === 'up' || this.orientation === 'down' ? this.w : this.h) / 14
    ));

    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 1.2;

    for (let i = 0; i < teeth; i++) {
      ctx.beginPath();
      if (this.orientation === 'up') {
        const step = this.w / teeth;
        const bx = this.x + i * step;
        ctx.moveTo(bx, this.y + this.h);
        ctx.lineTo(bx + step * 0.5, this.y);
        ctx.lineTo(bx + step, this.y + this.h);
      } else if (this.orientation === 'down') {
        const step = this.w / teeth;
        const bx = this.x + i * step;
        ctx.moveTo(bx, this.y);
        ctx.lineTo(bx + step * 0.5, this.y + this.h);
        ctx.lineTo(bx + step, this.y);
      } else if (this.orientation === 'left') {
        const step = this.h / teeth;
        const by = this.y + i * step;
        ctx.moveTo(this.x + this.w, by);
        ctx.lineTo(this.x, by + step * 0.5);
        ctx.lineTo(this.x + this.w, by + step);
      } else {
        const step = this.h / teeth;
        const by = this.y + i * step;
        ctx.moveTo(this.x, by);
        ctx.lineTo(this.x + this.w, by + step * 0.5);
        ctx.lineTo(this.x, by + step);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

export class RotatingAnemometer extends Obstacle {
  constructor({
    x,
    y,
    radius = 58,
    armCount = 3,
    angularSpeed = 2.1,
    angle = 0,
    cyclic = false,
    activeDuration = 3.2,
    warningDuration = 1.0,
    cooldownDuration = 1.4,
  }) {
    super({ type: 'wind_blocker', x, y });
    this.radius = radius;
    this.armCount = armCount;
    this.angularSpeed = angularSpeed;
    this.angle = angle;
    this.cupRadius = 9;
    this.cyclic = cyclic;
    this.activeDuration = activeDuration;
    this.warningDuration = warningDuration;
    this.cooldownDuration = cooldownDuration;
    this.cycleTimer = 0;
    this.dangerActive = !cyclic;
  }

  update(dt) {
    if (!this.cyclic) {
      this.dangerActive = true;
      this.warningActive = false;
      this.angle += this.angularSpeed * dt;
      return;
    }

    const total = this.cooldownDuration + this.warningDuration + this.activeDuration;
    this.cycleTimer = (this.cycleTimer + dt) % total;

    if (this.cycleTimer < this.cooldownDuration) {
      this.dangerActive = false;
      this.warningActive = false;
      this.angle += this.angularSpeed * 0.25 * dt;
    } else if (this.cycleTimer < this.cooldownDuration + this.warningDuration) {
      this.dangerActive = false;
      this.warningActive = true;
      this.angle += this.angularSpeed * 0.55 * dt;
    } else {
      this.dangerActive = true;
      this.warningActive = false;
      this.angle += this.angularSpeed * dt;
    }
  }

  hitsBody(body) {
    if (!this.dangerActive) return false;
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    const bodyRadius = Math.min(body.w, body.h) * 0.42;

    for (let i = 0; i < this.armCount; i++) {
      const a = this.angle + (i * Math.PI * 2) / this.armCount;
      const tipX = this.x + Math.cos(a) * this.radius;
      const tipY = this.y + Math.sin(a) * this.radius;

      // Check arm shaft & cup tip
      const dist = pointToSegmentDistance(cx, cy, this.x, this.y, tipX, tipY);
      if (dist < bodyRadius + 4) return true;
      if (Math.hypot(cx - tipX, cy - tipY) < bodyRadius + this.cupRadius - 2) return true;
    }
    return false;
  }

  getKnockback(body) {
    const pushDir = body.x + body.w * 0.5 < this.x ? -1 : 1;
    return { vx: pushDir * 240, vy: -260 };
  }

  draw(ctx) {
    ctx.save();

    // Danger or spin-up warning perimeter ring
    ctx.strokeStyle = this.warningActive
      ? 'rgba(251, 191, 36, 0.72)'
      : this.dangerActive
        ? 'rgba(251, 113, 133, 0.22)'
        : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = this.warningActive ? 2.2 : 1.5;
    if (this.warningActive) ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (this.warningActive) {
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('BLADE WARN!', this.x, this.y - this.radius - 10);
    }

    for (let i = 0; i < this.armCount; i++) {
      const a = this.angle + (i * Math.PI * 2) / this.armCount;
      const tipX = this.x + Math.cos(a) * this.radius;
      const tipY = this.y + Math.sin(a) * this.radius;

      // Arm rod
      ctx.strokeStyle = this.dangerActive ? '#cbd5e1' : '#64748b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Anemometer cup
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = this.warningActive ? '#facc15' : this.dangerActive ? '#fb7185' : '#475569';
      ctx.strokeStyle = '#ffe4e6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.cupRadius, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Center hub
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}

export class CryoCore {
  constructor({ x, y, value = 2 }) {
    this.x = x;
    this.y = y;
    this.value = value;
    this.r = 16;
    this.collected = false;
    this.isValid = true;
    this.newlyValidTimer = 0;
    this.wrongFlashTimer = 0;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.phase += dt * 3.4;
    if (this.newlyValidTimer > 0) {
      this.newlyValidTimer = Math.max(0, this.newlyValidTimer - dt);
    }
    if (this.wrongFlashTimer > 0) {
      this.wrongFlashTimer = Math.max(0, this.wrongFlashTimer - dt);
    }
  }

  setValid(valid, animateHighlight = false) {
    const becameValid = valid && !this.isValid;
    this.isValid = valid;
    if (valid && (animateHighlight || becameValid)) {
      this.newlyValidTimer = 2.6;
    }
  }

  containsPoint(wx, wy) {
    if (this.collected) return false;
    const cy = this.y + Math.sin(this.phase) * 3.5;
    return Math.hypot(wx - this.x, wy - cy) <= this.r + 10;
  }

  hitsBody(body) {
    if (this.collected) return false;
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - this.x, cy - (this.y + Math.sin(this.phase) * 3.5)) < this.r + 14;
  }

  draw(ctx) {
    if (this.collected) return;
    const cy = this.y + Math.sin(this.phase) * 3.5;
    ctx.save();
    ctx.translate(this.x, cy);

    if (this.newlyValidTimer > 0 && this.isValid) {
      const wave = (2.6 - this.newlyValidTimer) * 2.2;
      const ringR = 20 + ((wave % 1) * 18);
      const alpha = Math.max(0.15, 1 - (wave % 1));
      ctx.strokeStyle = `rgba(250, 204, 21, ${alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.wrongFlashTimer > 0) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
    } else if (this.isValid) {
      ctx.fillStyle = this.newlyValidTimer > 0
        ? 'rgba(250, 204, 21, 0.28)'
        : 'rgba(34, 197, 94, 0.24)';
    } else {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.16)';
    }
    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(this.phase * 2) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    const s = 15;
    ctx.fillStyle = this.wrongFlashTimer > 0
      ? '#450a0a'
      : this.isValid
        ? '#082f2c'
        : '#0f172a';
    ctx.strokeStyle = this.wrongFlashTimer > 0
      ? '#ef4444'
      : this.newlyValidTimer > 0 && this.isValid
        ? '#facc15'
        : this.isValid
          ? '#5eead4'
          : '#475569';
    ctx.lineWidth = this.isValid ? 2.2 : 1.5;

    ctx.beginPath();
    ctx.roundRect(-s, -s, s * 2, s * 2, 7);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.wrongFlashTimer > 0
      ? '#fca5a5'
      : this.isValid
        ? '#f0fdfa'
        : '#64748b';
    ctx.fillText(String(this.value), 0, 1);

    ctx.restore();
  }
}

/**
 * Predefined arithmetic rule checkpoint gate inside a sector.
 */
export class RuleCheckpoint {
  constructor({ x, y, stage = 2, ruleId = 'odd' }) {
    this.x = x;
    this.y = y;
    this.stage = stage;
    this.ruleId = ruleId;
    this.triggered = false;
    this.pulse = 0;
  }

  update(dt) {
    this.pulse += dt * 3.5;
  }

  draw(ctx) {
    ctx.save();
    const glow = 0.5 + 0.5 * Math.sin(this.pulse);

    const grad = ctx.createLinearGradient(this.x, this.y - 80, this.x, this.y);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
    grad.addColorStop(1, this.triggered ? 'rgba(94, 234, 212, 0.4)' : `rgba(250, 204, 21, ${0.28 + 0.22 * glow})`);
    ctx.fillStyle = grad;
    ctx.fillRect(this.x - 5, this.y - 84, 10, 84);

    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = this.triggered ? '#5eead4' : '#facc15';
    ctx.lineWidth = 2;
    ctx.fillRect(this.x - 10, this.y - 14, 20, 14);
    ctx.strokeRect(this.x - 10, this.y - 14, 20, 14);

    ctx.font = '700 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.triggered ? '#5eead4' : '#facc15';
    ctx.fillText(this.triggered ? `STAGE ${this.stage} OK` : `CHECKPOINT ${this.stage}`, this.x, this.y - 90);
    ctx.restore();
  }
}

export class BeaconGoal {
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
    this.w = 46;
    this.h = 74;
    this.rotorAngle = 0;
  }

  update(dt, unlocked) {
    this.rotorAngle += (unlocked ? 6.5 : 1.4) * dt;
  }

  hitsBody(body) {
    return rectIntersects(body, this);
  }

  draw(ctx, unlocked, collectedCount, totalCount, balancedTowers = 0, totalTowers = 0) {
    const cx = this.x + this.w * 0.5;
    const topY = this.y + 14;

    ctx.save();

    // Calibration aura when unlocked
    if (unlocked) {
      const grad = ctx.createRadialGradient(cx, this.y + 38, 6, cx, this.y + 38, 48);
      grad.addColorStop(0, 'rgba(94, 234, 212, 0.45)');
      grad.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, this.y + 38, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mechanical pylon mast with glowing central energy conduit
    ctx.fillStyle = '#0f2238';
    ctx.strokeStyle = unlocked ? '#5eead4' : '#64748b';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 10, this.y + 20, 20, this.h - 20);
    ctx.strokeRect(cx - 10, this.y + 20, 20, this.h - 20);

    // Side coolant pipes
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(cx - 15, this.y + 32, 5, this.h - 40);
    ctx.fillRect(cx + 10, this.y + 32, 5, this.h - 40);

    // Glowing energy core strip
    ctx.fillStyle = unlocked ? '#5eead4' : '#38bdf8';
    ctx.fillRect(cx - 2.5, this.y + 28, 5, this.h - 40);

    // Base pad
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(this.x + 4, this.y + this.h - 8, this.w - 8, 8);

    // Beacon anemometer head
    for (let i = 0; i < 3; i++) {
      const a = this.rotorAngle + (i * Math.PI * 2) / 3;
      const rx = cx + Math.cos(a) * 18;
      const ry = topY + Math.sin(a) * 6;
      ctx.strokeStyle = unlocked ? '#5eead4' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      ctx.fillStyle = unlocked ? '#38bdf8' : '#64748b';
      ctx.beginPath();
      ctx.arc(rx, ry, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Core & tower progress label
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = unlocked ? '#5eead4' : '#cbd5e1';
    const label = unlocked
      ? 'ACTIVE'
      : `C:${collectedCount}/${totalCount} T:${balancedTowers}/${totalTowers}`;
    ctx.fillText(label, cx, this.y - 6);

    ctx.restore();
  }
}

/**
 * Parallax animated cryogenic storage facility backdrop for gameplay sectors.
 * Uses muted deep-slate/blue tones so interactive gameplay objects remain crisp and distinguishable.
 */
export class CryoFacilityBackdrop {
  constructor(width = 960, height = 540) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.bubbles = Array.from({ length: 18 }, (_, i) => ({
      slot: i % 3,
      rx: 0.2 + Math.random() * 0.6,
      ry: Math.random(),
      r: 1.5 + Math.random() * 2.5,
      speed: 0.16 + Math.random() * 0.22,
    }));
  }

  update(dt) {
    this.time += dt;
    for (const b of this.bubbles) {
      b.ry -= b.speed * dt;
      if (b.ry < 0) {
        b.ry = 1;
        b.rx = 0.2 + Math.random() * 0.6;
      }
    }
  }

  draw(ctx, cameraX = 0, theme = 'default', lightsLevel = 0) {
    const w = this.width;
    const h = this.height;
    const pulse = 0.68 + 0.32 * Math.sin(this.time * 2.0);
    const isUnderground = theme === 'underground_tunnel';
    const isHighSecurity = theme === 'high_security';
    const isPowerCore = theme === 'power_core';

    // Deep cryogenic facility backdrop with optional activation facility illumination
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isPowerCore) {
      if (lightsLevel > 0.02) {
        sky.addColorStop(0, `rgba(12, 48, 84, ${0.4 + 0.6 * lightsLevel})`);
        sky.addColorStop(0.5, '#0c2d4d');
        sky.addColorStop(1, '#123d66');
      } else {
        sky.addColorStop(0, '#04091a');
        sky.addColorStop(0.5, '#0a1834');
        sky.addColorStop(1, '#0f2448');
      }
    } else if (isHighSecurity) {
      sky.addColorStop(0, '#090412');
      sky.addColorStop(0.5, '#0c1328');
      sky.addColorStop(1, '#121c38');
    } else if (isUnderground) {
      sky.addColorStop(0, '#02060e');
      sky.addColorStop(0.45, '#071322');
      sky.addColorStop(1, '#091b2e');
    } else {
      sky.addColorStop(0, '#020914');
      sky.addColorStop(0.5, '#07182b');
      sky.addColorStop(1, '#0a2238');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    if (isHighSecurity) {
      // High-security armored security laser grid & containment warning strobes (0.2x parallax)
      const secTile = 280;
      const secShift = -(cameraX * 0.2) % secTile;
      for (let x = secShift - secTile; x < w + secTile; x += secTile) {
        ctx.save();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.05)';
        ctx.fillRect(x + 28, 36, 18, h - 72);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.14 * pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 37, 36);
        ctx.lineTo(x + 37, h - 36);
        ctx.stroke();

        ctx.fillStyle = pulse > 0.72 ? 'rgba(251, 113, 133, 0.55)' : 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.arc(x + 37, 46, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    if (isUnderground) {
      // Subterranean bedrock ceiling & arched tunnel ribs (0.18x parallax)
      const archTile = 260;
      const archShift = -(cameraX * 0.18) % archTile;
      for (let x = archShift - archTile; x < w + archTile; x += archTile) {
        ctx.save();
        ctx.strokeStyle = 'rgba(30, 58, 95, 0.55)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(x + archTile * 0.5, h * 0.68, archTile * 0.54, Math.PI * 1.06, Math.PI * 1.94);
        ctx.stroke();

        ctx.strokeStyle = `rgba(56, 189, 248, ${0.14 * pulse})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Layer 1: Frozen structural bulkhead walls (0.22x parallax)
    const wallTile = 320;
    const wallShift = -(cameraX * 0.22) % wallTile;
    for (let x = wallShift - wallTile; x < w + wallTile; x += wallTile) {
      this._drawFrozenWallBay(ctx, x, wallTile, h, pulse);
    }

    // Layer 2: Overhead insulated cryo-pipes & energy conduits (0.38x parallax)
    const pipeTile = 480;
    const pipeShift = -(cameraX * 0.38) % pipeTile;
    for (let x = pipeShift - pipeTile; x < w + pipeTile; x += pipeTile) {
      this._drawBackgroundPipeSpan(ctx, x, pipeTile, h, pulse);
    }

    // Facility ceiling floodlights turning on during Central Power Core restoration
    if (lightsLevel > 0.01) {
      ctx.save();
      const lightSpacing = 220;
      const lightShift = -(cameraX * 0.45) % lightSpacing;
      for (let lx = lightShift - lightSpacing; lx < w + lightSpacing; lx += lightSpacing) {
        const cx = lx + 110;
        const cone = ctx.createLinearGradient(cx, 12, cx, h);
        cone.addColorStop(0, `rgba(224, 249, 255, ${0.42 * lightsLevel})`);
        cone.addColorStop(0.55, `rgba(94, 234, 212, ${0.18 * lightsLevel})`);
        cone.addColorStop(1, 'rgba(94, 234, 212, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(cx - 22, 12);
        ctx.lineTo(cx + 22, 12);
        ctx.lineTo(cx + 150, h);
        ctx.lineTo(cx - 150, h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * lightsLevel})`;
        ctx.fillRect(cx - 26, 6, 52, 8);
      }

      ctx.fillStyle = `rgba(186, 250, 255, ${0.16 * lightsLevel})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  _drawFrozenWallBay(ctx, x, bayW, h, pulse) {
    ctx.save();

    // Recessed armored wall bay
    ctx.fillStyle = 'rgba(8, 24, 42, 0.55)';
    ctx.fillRect(x + 14, 34, bayW - 28, h - 68);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 14, 34, bayW - 28, h - 68);

    // Frosted vertical rib column
    const colGrad = ctx.createLinearGradient(x, 0, x + 28, 0);
    colGrad.addColorStop(0, '#040e1a');
    colGrad.addColorStop(0.5, '#0d2642');
    colGrad.addColorStop(1, '#040e1a');
    ctx.fillStyle = colGrad;
    ctx.fillRect(x - 14, 0, 28, h);

    // Vertical frost edge & glowing energy strip
    ctx.fillStyle = `rgba(56, 189, 248, ${0.22 * pulse})`;
    ctx.fillRect(x - 2, 48, 4, h - 96);

    // Metallic bay frost specular streak
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.06)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 28, h - 56);
    ctx.lineTo(x + bayW - 32, 54);
    ctx.stroke();

    // Background glowing turbine ring & fan
    const fanX = x + bayW * 0.5;
    const fanY = 175;
    ctx.fillStyle = 'rgba(3, 10, 20, 0.72)';
    ctx.beginPath();
    ctx.arc(fanX, fanY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(fanX, fanY);
    ctx.rotate(this.time * 1.15);
    ctx.fillStyle = 'rgba(30, 58, 95, 0.65)';
    for (let i = 0; i < 5; i++) {
      ctx.rotate((Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.lineTo(36, -10);
      ctx.lineTo(36, 5);
      ctx.lineTo(6, 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Soft volumetric light cone from ceiling cryo-lamp
    const cone = ctx.createLinearGradient(fanX, 24, fanX, h - 40);
    cone.addColorStop(0, `rgba(56, 189, 248, ${0.08 * pulse})`);
    cone.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(fanX - 18, 24);
    ctx.lineTo(fanX + 18, 24);
    ctx.lineTo(fanX + 105, h - 40);
    ctx.lineTo(fanX - 105, h - 40);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawBackgroundPipeSpan(ctx, x, spanW, h, pulse) {
    ctx.save();

    // Upper horizontal frozen coolant pipe
    ctx.fillStyle = 'rgba(18, 42, 68, 0.75)';
    ctx.fillRect(x, 22, spanW, 14);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.fillRect(x, 20, spanW, 3);

    // Hanging background icicles
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    for (let ix = 28; ix < spanW; ix += 76) {
      const len = 8 + ((ix * 7) % 14);
      ctx.beginPath();
      ctx.moveTo(x + ix, 36);
      ctx.lineTo(x + ix + 4, 36 + len);
      ctx.lineTo(x + ix + 8, 36);
      ctx.closePath();
      ctx.fill();
    }

    // Pulsing horizontal glowing energy conduit
    ctx.strokeStyle = `rgba(94, 234, 212, ${0.2 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 54);
    ctx.lineTo(x + spanW, 54);
    ctx.stroke();

    // Traveling energy pulse node
    const pulseX = x + ((this.time * 110) % spanW);
    ctx.fillStyle = `rgba(94, 234, 212, ${0.45 * pulse})`;
    ctx.beginPath();
    ctx.arc(pulseX, 54, 3, 0, Math.PI * 2);
    ctx.fill();

    // Distant cryogenic storage silo with glowing blue coolant
    const tankX = x + spanW * 0.72;
    const tankY = 235;
    const tankW = 46;
    const tankH = 190;

    const tankGrad = ctx.createLinearGradient(tankX, tankY, tankX + tankW, tankY);
    tankGrad.addColorStop(0, 'rgba(14, 165, 233, 0.08)');
    tankGrad.addColorStop(0.5, `rgba(56, 189, 248, ${0.17 * pulse})`);
    tankGrad.addColorStop(1, 'rgba(14, 165, 233, 0.08)');
    ctx.fillStyle = tankGrad;
    ctx.fillRect(tankX, tankY, tankW, tankH);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tankX, tankY, tankW, tankH);

    // Tank caps & rising bubbles
    ctx.fillStyle = 'rgba(20, 48, 76, 0.8)';
    ctx.fillRect(tankX - 4, tankY - 10, tankW + 8, 12);
    ctx.fillRect(tankX - 4, tankY + tankH - 2, tankW + 8, 12);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    for (const b of this.bubbles) {
      const bx = tankX + 6 + b.rx * (tankW - 12);
      const by = tankY + 10 + b.ry * (tankH - 20);
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
export class CryoLabBackdrop {
  constructor(width = 960, height = 540) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.bubbles = Array.from({ length: 24 }, (_, i) => ({
      side: i % 2 === 0 ? 'left' : 'right',
      rx: Math.random(),
      ry: Math.random(),
      r: 1.5 + Math.random() * 3,
      speed: 0.14 + Math.random() * 0.22,
    }));

    this.mistPuffs = Array.from({ length: 18 }, () => ({
      x: 110 + Math.random() * 740,
      y: 92 + Math.random() * 380,
      vx: -10 + Math.random() * 20,
      vy: 10 + Math.random() * 18,
      r: 12 + Math.random() * 24,
      alpha: Math.random(),
    }));
  }

  update(dt) {
    this.time += dt;

    for (const b of this.bubbles) {
      b.ry -= b.speed * dt;
      if (b.ry < 0) {
        b.ry = 1;
        b.rx = Math.random();
      }
    }

    for (const m of this.mistPuffs) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.alpha -= 0.18 * dt;
      if (m.alpha <= 0 || m.y > this.height - 40) {
        m.x = Math.random() < 0.5 ? 150 + Math.random() * 140 : 660 + Math.random() * 160;
        m.y = 85 + Math.random() * 35;
        m.alpha = 0.28 + Math.random() * 0.25;
      }
    }
  }

  draw(ctx) {
    const w = this.width;
    const h = this.height;
    const pulse = 0.65 + 0.35 * Math.sin(this.time * 2.1);

    // Deep cryogenic vault gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#020913');
    bg.addColorStop(0.55, '#07182b');
    bg.addColorStop(1, '#0b2238');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle background panel grid
    this._drawLabArchitecture(ctx, w, h, pulse);

    // Rotating turbine fans behind cryo-grates
    this._drawTurbine(ctx, 215, 250, 74, this.time * 1.45);
    this._drawTurbine(ctx, 745, 250, 74, -this.time * 1.65);

    // Interlocking rotating cryo-gears
    this._drawGear(ctx, 845, 145, 34, 10, this.time * 0.9, '#1e3a5f', '#38bdf8');
    this._drawGear(ctx, 888, 195, 24, 8, -this.time * 1.125 + 0.2, '#162d49', '#5eead4');
    this._drawGear(ctx, 112, 165, 28, 9, -this.time * 0.85, '#162d49', '#38bdf8');

    // Glowing blue cryo-containment tubes
    this._drawCryoTube(ctx, 48, 175, 52, 265, 'left', pulse);
    this._drawCryoTube(ctx, w - 100, 175, 52, 265, 'right', pulse);

    // Overhead & side frozen pipes with frost & icicles
    this._drawFrozenPipes(ctx, w, h);

    // Overhead calibration anemometer rig
    this._drawLabAnemometerRig(ctx, w * 0.5, 86, pulse);

    // Volumetric glowing blue light cones
    this._drawLightCone(ctx, 215, 32, 150, h - 58, 0.11 * pulse);
    this._drawLightCone(ctx, w * 0.5, 32, 230, h - 58, 0.14 * pulse);
    this._drawLightCone(ctx, 745, 32, 150, h - 58, 0.11 * pulse);

    // Drifting cold cryo-vapor mist
    for (const m of this.mistPuffs) {
      const grad = ctx.createRadialGradient(m.x, m.y, 2, m.x, m.y, m.r);
      grad.addColorStop(0, `rgba(186, 230, 253, ${Math.max(0, m.alpha * 0.35)})`);
      grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawLabArchitecture(ctx, w, h, pulse) {
    ctx.save();

    // Wall structural ribs
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 120; x < w; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 48);
      ctx.lineTo(x, h - 68);
      ctx.stroke();
    }

    // Back holographic telemetry frame
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.fillStyle = 'rgba(8, 25, 45, 0.55)';
    ctx.fillRect(320, 145, 320, 165);
    ctx.strokeRect(320, 145, 320, 165);

    // Animated sine waveform on lab console display
    ctx.strokeStyle = `rgba(94, 234, 212, ${0.38 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 64; i++) {
      const px = 335 + (i / 64) * 290;
      const py = 225 + Math.sin(i * 0.25 - this.time * 4) * 18 * Math.sin(i * 0.08 + this.time);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Lab floor & perspective glow grid
    const floorY = h - 68;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, '#0c233a');
    floorGrad.addColorStop(1, '#040c17');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, 68);

    ctx.strokeStyle = `rgba(56, 189, 248, ${0.35 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      const topX = w * 0.5 + i * 75;
      const botX = w * 0.5 + i * 145;
      ctx.beginPath();
      ctx.moveTo(topX, floorY);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawTurbine(ctx, cx, cy, radius, angle) {
    ctx.save();
    ctx.translate(cx, cy);

    // Recessed housing
    ctx.fillStyle = '#040e1a';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner glow
    const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, radius);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Spinning blades
    ctx.save();
    ctx.rotate(angle);
    const bladeCount = 6;
    for (let i = 0; i < bladeCount; i++) {
      ctx.rotate((Math.PI * 2) / bladeCount);
      ctx.fillStyle = '#1d4066';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(8, -5);
      ctx.quadraticCurveTo(radius * 0.65, -18, radius - 6, -4);
      ctx.lineTo(radius - 10, 8);
      ctx.quadraticCurveTo(radius * 0.55, 6, 8, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Protective ring & hub
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawGear(ctx, cx, cy, radius, teeth, angle, fill, stroke) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const step = (Math.PI * 2) / (teeth * 2);
    for (let i = 0; i < teeth * 2; i++) {
      const r = i % 2 === 0 ? radius : radius - 6;
      const a = i * step;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#07182b';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawCryoTube(ctx, x, y, w, h, side, pulse) {
    ctx.save();

    // Glowing liquid cryo interior
    const tubeGrad = ctx.createLinearGradient(x, y, x + w, y);
    tubeGrad.addColorStop(0, 'rgba(14, 165, 233, 0.16)');
    tubeGrad.addColorStop(0.5, `rgba(94, 234, 212, ${0.32 * pulse})`);
    tubeGrad.addColorStop(1, 'rgba(14, 165, 233, 0.16)');
    ctx.fillStyle = tubeGrad;
    ctx.fillRect(x, y, w, h);

    // Rising bubbles
    ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
    for (const b of this.bubbles) {
      if (b.side !== side) continue;
      const bx = x + 8 + b.rx * (w - 16);
      const by = y + 12 + b.ry * (h - 24);
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glass rim & metallic caps
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(x - 5, y - 12, w + 10, 14);
    ctx.fillRect(x - 5, y + h - 2, w + 10, 16);
    ctx.strokeRect(x - 5, y - 12, w + 10, 14);
    ctx.strokeRect(x - 5, y + h - 2, w + 10, 16);

    // Status LED dot
    ctx.fillStyle = pulse > 0.7 ? '#5eead4' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(x + w * 0.5, y - 5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawFrozenPipes(ctx, w, h) {
    ctx.save();

    // Main overhead cryo pipe
    const pipeGrad = ctx.createLinearGradient(0, 44, 0, 68);
    pipeGrad.addColorStop(0, '#93c5fd');
    pipeGrad.addColorStop(0.35, '#1e3a5f');
    pipeGrad.addColorStop(1, '#091728');
    ctx.fillStyle = pipeGrad;
    ctx.fillRect(0, 44, w, 24);

    // Frost crust on top of pipe
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.fillRect(0, 42, w, 5);

    // Hanging icicles along overhead pipe
    ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
    for (let ix = 38; ix < w; ix += 64) {
      const len = 10 + ((ix * 13) % 16);
      ctx.beginPath();
      ctx.moveTo(ix, 68);
      ctx.lineTo(ix + 5, 68 + len);
      ctx.lineTo(ix + 10, 68);
      ctx.closePath();
      ctx.fill();
    }

    // Vertical cryo conduits connecting to containment tubes
    ctx.fillStyle = '#163150';
    ctx.fillRect(66, 68, 16, 98);
    ctx.fillRect(w - 82, 68, 16, 98);

    // Pipe collars & glowing cryo pressure gauges
    for (const cx of [180, 360, 600, 780]) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 5, 40, 10, 32);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1;
      ctx.strokeRect(cx - 5, 40, 10, 32);
    }

    // Two analog pressure gauges on vertical pipes
    this._drawGauge(ctx, 74, 120, 14, Math.sin(this.time * 1.8) * 0.6);
    this._drawGauge(ctx, w - 74, 120, 14, Math.cos(this.time * 1.5) * 0.6);

    ctx.restore();
  }

  _drawGauge(ctx, cx, cy, r, needleAngle) {
    ctx.save();
    ctx.fillStyle = '#08182a';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleAngle - Math.PI * 0.5) * (r - 4), cy + Math.sin(needleAngle - Math.PI * 0.5) * (r - 4));
    ctx.stroke();
    ctx.restore();
  }

  _drawLabAnemometerRig(ctx, cx, cy, pulse) {
    ctx.save();

    // Overhead mounting strut
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(cx - 10, 68, 20, 22);

    // Glowing calibration halo
    ctx.strokeStyle = `rgba(94, 234, 212, ${0.28 * pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16, 62, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating 3-cup anemometer arms
    for (let i = 0; i < 3; i++) {
      const a = this.time * 2.8 + (i * Math.PI * 2) / 3;
      const rx = cx + Math.cos(a) * 48;
      const ry = cy + 16 + Math.sin(a) * 12;

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 16);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(rx, ry, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = '#07182b';
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawLightCone(ctx, x, topY, halfWidth, height, alpha) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, topY, x, topY + height);
    grad.addColorStop(0, `rgba(56, 189, 248, ${alpha * 1.4})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(x - 16, topY);
    ctx.lineTo(x + 16, topY);
    ctx.lineTo(x + halfWidth, topY + height);
    ctx.lineTo(x - halfWidth, topY + height);
    ctx.closePath();
    ctx.fill();

    // Lamp fixture glow bar
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(x - 18, topY - 4, 36, 5);
    ctx.restore();
  }
}

/**
 * Periodic electromagnetic pulse emitter that charges and discharges a shockwave ring.
 * Players can avoid it by staying outside maxRadius or Cryo-Dashing through the wave.
 */
export class EMPPulse extends Obstacle {
  constructor({
    x,
    y,
    maxRadius = 88,
    period = 3.2,
    minPeriod = null,
    periodStep = 0,
    phase = 0,
    warningDuration = 0.95,
    shutdownDuration = 0,
    shutdownRadius = 210,
  }) {
    super({ type: 'emp_zone', x, y });
    this.maxRadius = maxRadius;
    this.basePeriod = period;
    this.period = period;
    this.minPeriod = minPeriod ?? period;
    this.periodStep = periodStep;
    this.timer = phase % period;
    this.pulseDuration = 0.55;
    this.warningDuration = Math.min(warningDuration, Math.max(0.35, period - this.pulseDuration - 0.2));
    this.shutdownDuration = shutdownDuration;
    this.shutdownRadius = shutdownRadius;
    this.active = false;
    this.isWarning = false;
    this.justWarned = false;
    this.justDischarged = false;
    this.disabled = false;
    this.currentRadius = 0;
  }

  get secondsToNextPulse() {
    const chargeTime = Math.max(0, this.period - this.pulseDuration);
    return Math.max(0, chargeTime - this.timer);
  }

  update(dt) {
    this.justWarned = false;
    this.justDischarged = false;
    if (this.disabled) {
      this.active = false;
      this.isWarning = false;
      this.warningActive = false;
      this.dangerActive = false;
      this.currentRadius = 0;
      return;
    }

    const chargeTime = this.period - this.pulseDuration;
    const warnStart = Math.max(0, chargeTime - this.warningDuration);
    const prevTimer = this.timer;
    const wasWarning = prevTimer >= warnStart && prevTimer < chargeTime;
    const wasActive = prevTimer >= chargeTime;

    const nextTimer = this.timer + dt;
    const wrapped = nextTimer >= this.period;
    this.timer = nextTimer % this.period;

    if (wrapped && this.periodStep > 0 && this.period > this.minPeriod) {
      this.period = Math.max(this.minPeriod, this.period - this.periodStep);
      this.timer = Math.min(this.timer, Math.max(0, this.period - this.pulseDuration - 0.1));
    }

    const activeChargeTime = this.period - this.pulseDuration;
    const activeWarnStart = Math.max(0, activeChargeTime - this.warningDuration);

    if (this.timer >= activeChargeTime) {
      this.active = true;
      this.isWarning = false;
      if (!wasActive) this.justDischarged = true;
      const t = (this.timer - activeChargeTime) / this.pulseDuration;
      this.currentRadius = t * this.maxRadius;
    } else {
      this.active = false;
      this.currentRadius = 0;
      this.isWarning = this.timer >= activeWarnStart;
      if (this.isWarning && !wasWarning) this.justWarned = true;
    }
    this.warningActive = this.isWarning;
    this.dangerActive = this.active && !this.disabled;
  }

  getKnockback(body) {
    const pushDir = body.x + body.w * 0.5 < this.x ? -1 : 1;
    const force = this.shutdownDuration > 0 ? 310 : 220;
    return { vx: pushDir * force, vy: -force };
  }

  hitsBody(body) {
    if (this.disabled || !this.active || body.isDashing) return false;
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    const dist = Math.hypot(cx - this.x, cy - this.y);
    return Math.abs(dist - this.currentRadius) < 20;
  }

  draw(ctx) {
    ctx.save();
    const chargeTime = this.period - this.pulseDuration;
    const warnStart = Math.max(0, chargeTime - this.warningDuration);
    const chargeRatio = Math.min(1, this.timer / chargeTime);

    // Outer warning boundary
    ctx.strokeStyle = this.active
      ? 'rgba(244, 114, 182, 0.35)'
      : this.isWarning
        ? 'rgba(251, 191, 36, 0.72)'
        : `rgba(56, 189, 248, ${0.15 + 0.25 * chargeRatio})`;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = this.isWarning ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.maxRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pre-pulse contracting visual warning reticle
    if (this.isWarning && !this.disabled) {
      const warnProgress = clamp((this.timer - warnStart) / Math.max(0.01, this.warningDuration), 0, 1);
      const shrinkR = lerp(this.maxRadius * 0.9, 14, warnProgress);
      const blink = 0.55 + 0.45 * Math.sin(this.timer * 28);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 + 0.45 * blink})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, shrinkR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = blink > 0.5 ? '#fde047' : '#fb7185';
      ctx.fillText(`EMP WARN ${this.secondsToNextPulse.toFixed(1)}s`, this.x, this.y - 20);
    } else if (!this.disabled && !this.active) {
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.8)';
      ctx.fillText(`EMP ${this.secondsToNextPulse.toFixed(1)}s`, this.x, this.y - 18);
    }

    // Active EMP shockwave ring & lightweight electrical arcs
    if (this.active) {
      const alpha = Math.max(0.15, 1 - this.currentRadius / this.maxRadius);
      ctx.strokeStyle = `rgba(244, 114, 182, ${alpha})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.currentRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.9})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, Math.max(2, this.currentRadius - 6), 0, Math.PI * 2);
      ctx.stroke();
    }

    if ((this.isWarning || this.active) && !this.disabled) {
      const arcColor = this.active ? '#f9a8d4' : '#fde047';
      const arcSpan = this.active ? Math.min(this.maxRadius * 0.72, 18 + this.currentRadius * 0.45) : 22;
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const baseA = this.timer * 14 + (i * Math.PI) / 2;
        const midA = baseA + Math.sin(this.timer * 37 + i) * 0.25;
        ctx.beginPath();
        ctx.moveTo(this.x + Math.cos(baseA) * 11, this.y + Math.sin(baseA) * 11);
        ctx.lineTo(this.x + Math.cos(midA) * (arcSpan * 0.58), this.y + Math.sin(midA) * (arcSpan * 0.58));
        ctx.lineTo(this.x + Math.cos(baseA - 0.14) * arcSpan, this.y + Math.sin(baseA - 0.14) * arcSpan);
        ctx.stroke();
      }
    }

    // Emitter coil core
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = this.active ? '#f472b6' : this.isWarning ? '#fbbf24' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.disabled
      ? '#475569'
      : this.active
        ? '#f472b6'
        : this.isWarning
          ? '#fbbf24'
          : `rgba(94, 234, 212, ${0.35 + 0.65 * chargeRatio})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 5 + chargeRatio * 3, 0, Math.PI * 2);
    ctx.fill();

    if (this.disabled) {
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5eead4';
      ctx.fillText('OFFLINE', this.x, this.y - 18);
    }

    ctx.restore();
  }
}

/**
 * Interactive 3-cup wind rotor with controllable alignment angle connected to an anemometer tower.
 */
export class CupRotor {
  constructor({
    id,
    label = 'ROTOR',
    x,
    y,
    rotorAngle = 0,
    windDirection = 0,
    windStrength = 1.0,
    windResistance = 0.15,
    radius = 28,
    windFluctuationAmp = 0,
    windFluctuationSpeed = 1.3,
    windFluctuationPhase = 0,
    windStrengthFluctuation = 0,
  }) {
    this.kind = 'rotor';
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.radius = radius;

    this.rawAngle = rotorAngle;
    this.targetAngle = rotorAngle;
    this.baseWindDirection = normalizeAngleDeg(windDirection);
    this.windDirection = this.baseWindDirection;
    this.baseWindStrength = windStrength;
    this.windStrength = windStrength;
    this.windResistance = windResistance;
    this.windFluctuationAmp = windFluctuationAmp;
    this.windFluctuationSpeed = windFluctuationSpeed;
    this.windFluctuationPhase = windFluctuationPhase;
    this.windStrengthFluctuation = windStrengthFluctuation;
    this.fluctTimer = 0;

    this.spinPhase = 0;
    this.currentWindRatio = 0.5;
    this.currentWindPercent = 50;
    this.shutdownTimer = 0;
  }

  isShutdown() {
    return this.shutdownTimer > 0;
  }

  triggerShutdown(duration = 2.6) {
    this.shutdownTimer = Math.max(this.shutdownTimer, duration);
  }

  get rotorAngle() {
    return normalizeAngleDeg(this.rawAngle);
  }

  rotateBy(deltaNorm) {
    if (this.shutdownTimer > 0) return false;
    this.targetAngle += deltaNorm * 115;
    return true;
  }

  toggle() {
    if (this.shutdownTimer > 0) return false;
    this.targetAngle += 45;
    return true;
  }

  containsPoint(wx, wy) {
    return Math.hypot(wx - this.x, wy - this.y) <= this.radius + 18;
  }

  distanceToBody(body) {
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - this.x, cy - this.y);
  }

  update(dt) {
    if (this.shutdownTimer > 0) {
      this.shutdownTimer = Math.max(0, this.shutdownTimer - dt);
    }
    this.fluctTimer += dt;
    if (this.windFluctuationAmp > 0) {
      const wave = Math.sin(this.fluctTimer * this.windFluctuationSpeed + this.windFluctuationPhase);
      this.windDirection = normalizeAngleDeg(this.baseWindDirection + wave * this.windFluctuationAmp);
    }
    if (this.windStrengthFluctuation > 0) {
      const sWave = Math.cos(this.fluctTimer * (this.windFluctuationSpeed * 1.15) + this.windFluctuationPhase);
      this.windStrength = Math.max(0.2, this.baseWindStrength + sWave * this.windStrengthFluctuation);
    }
    this.rawAngle = lerp(this.rawAngle, this.targetAngle, clamp(10 * dt, 0, 1));
    this.spinPhase += (0.8 + this.currentWindRatio * 8.5) * dt;
  }

  getStatusText() {
    if (this.shutdownTimer > 0) {
      return `${this.label} • SYS SHUTDOWN (${this.shutdownTimer.toFixed(1)}s)`;
    }
    return `${this.label} • ${Math.round(this.rotorAngle)}° (${this.currentWindPercent}%)`;
  }

  draw(ctx, { isNear = false, isHovered = false, isEngaged = false } = {}) {
    ctx.save();

    // Pedestal mast
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(this.x - 4, this.y, 8, 34);

    // Selection / highlight halo
    if (isNear || isHovered || isEngaged) {
      ctx.strokeStyle = isEngaged ? '#fbbf24' : '#5eead4';
      ctx.lineWidth = isEngaged ? 2.5 : 1.8;
      ctx.setLineDash(isEngaged ? [] : [4, 4]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Incoming wind direction indicator arrow
    const windRad = (this.windDirection * Math.PI) / 180;
    const arrowDist = this.radius + 17;
    const ax = this.x + Math.cos(windRad) * arrowDist;
    const ay = this.y + Math.sin(windRad) * arrowDist;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(windRad + Math.PI); // pointing inward toward rotor hub
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Controllable intake vane pointer (rotorAngle)
    const vaneRad = (this.rawAngle * Math.PI) / 180;
    ctx.strokeStyle = isEngaged ? '#fbbf24' : '#5eead4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x + Math.cos(vaneRad) * (this.radius + 7), this.y + Math.sin(vaneRad) * (this.radius + 7));
    ctx.stroke();

    // 3 spinning anemometer cups
    for (let i = 0; i < 3; i++) {
      const a = this.spinPhase + (i * Math.PI * 2) / 3;
      const tx = this.x + Math.cos(a) * (this.radius - 4);
      const ty = this.y + Math.sin(a) * (this.radius - 4);

      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      ctx.fillStyle = this.currentWindRatio >= 0.45 ? '#5eead4' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(tx, ty, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#07182b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    if (this.shutdownTimer > 0) {
      ctx.fillStyle = '#fb7185';
      ctx.fillText(`SHUTDOWN ${this.shutdownTimer.toFixed(1)}s`, this.x, this.y - this.radius - 16);
    } else {
      ctx.fillStyle = isEngaged ? '#fbbf24' : '#bae6fd';
      ctx.fillText(`${this.label} ${Math.round(this.rotorAngle)}°`, this.x, this.y - this.radius - 16);
    }

    ctx.restore();
  }
}

/**
 * Anemometer tower connected to a CupRotor and FrostValve.
 * Contains a smooth animated wind-speed meter, connection indicators, and 4-color status feedback.
 */
export class AnemometerTower {
  constructor({
    id,
    label = 'TOWER',
    x,
    y,
    rotorIndex = 0,
    valveIndex = 0,
    targetMin = 55,
    targetMax = 80,
  }) {
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.w = 48;
    this.h = 92;
    this.rotorIndex = rotorIndex;
    this.valveIndex = valveIndex;
    this.targetMin = targetMin;
    this.targetMax = targetMax;

    this.windPercent = 0;
    this.displayPercent = 0;
    this.windRatio = 0;
    this.alignment = 0;
    this.isBalanced = false;
    this.rotorConnected = false;
    this.valveConnected = false;
    this.valveOpenness = 0;
    this.pathEfficiency = 1;
    this.spinAngle = 0;
    this.flowPhase = 0;
  }

  /**
   * Returns color-coded gauge status:
   * - Blue: Low wind
   * - Yellow: Almost balanced
   * - Green: Correct target reached
   * - Red: Dangerous or unstable
   */
  getIndicatorState() {
    const pct = this.windPercent;
    if (pct >= this.targetMin && pct <= this.targetMax) {
      return { key: 'green', color: '#22c55e', label: 'TARGET OK' };
    }
    if (
      (pct >= Math.max(0, this.targetMin - 15) && pct < this.targetMin) ||
      (pct > this.targetMax && pct <= Math.min(100, this.targetMax + 8))
    ) {
      return { key: 'yellow', color: '#facc15', label: 'ALMOST' };
    }
    if (pct > this.targetMax + 8) {
      return { key: 'red', color: '#ef4444', label: 'DANGER' };
    }
    return { key: 'blue', color: '#38bdf8', label: 'LOW WIND' };
  }

  update(dt, rotor, valve = null, efficiency = 1.0) {
    this.rotorConnected = Boolean(rotor);
    this.valveConnected = Boolean(valve);
    this.valveOpenness = valve ? valve.openness : 1;
    this.pathEfficiency = clamp(efficiency, 0.1, 1);

    if (rotor) {
      const res = calculateWindSystem({
        rotorAngle: rotor.rotorAngle,
        windDirection: rotor.windDirection,
        windStrength: rotor.windStrength,
        valveOpening: this.valveOpenness,
        windResistance: rotor.windResistance,
      });
      this.windRatio = clamp(res.windRatio * this.pathEfficiency, 0, 1);
      this.windPercent = Math.round(res.windPercent * this.pathEfficiency);
      this.alignment = res.alignment;
      rotor.currentWindRatio = this.windRatio;
      rotor.currentWindPercent = this.windPercent;
    }

    // Smooth gauge animation interpolation
    this.displayPercent = lerp(this.displayPercent, this.windPercent, clamp(8.5 * dt, 0, 1));
    this.isBalanced = this.windPercent >= this.targetMin && this.windPercent <= this.targetMax;
    this.spinAngle += (0.8 + (this.displayPercent / 100) * 9.5) * dt;
    this.flowPhase = (this.flowPhase + (0.25 + (this.displayPercent / 100) * 1.45) * dt) % 1;
  }

  drawConduit(ctx, rotor, valve = null) {
    const tx = this.x + this.w * 0.5;
    const ty = this.y + this.h - 14;
    const state = this.getIndicatorState();

    const drawLink = (srcX, srcY, activeFlow) => {
      ctx.save();
      ctx.strokeStyle = activeFlow ? `${state.color}66` : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(srcX, srcY);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      if (activeFlow && this.displayPercent > 4) {
        const ang = Math.atan2(ty - srcY, tx - srcX);
        for (let k = 0; k < 2; k++) {
          const t = (this.flowPhase + k * 0.5) % 1;
          const px = lerp(srcX, tx, t);
          const py = lerp(srcY, ty, t);
          ctx.fillStyle = state.color;
          ctx.beginPath();
          ctx.arc(px, py, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-3, -3);
          ctx.lineTo(2, 0);
          ctx.lineTo(-3, 3);
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    };

    if (rotor) drawLink(rotor.x, rotor.y + 18, this.alignment > 0.05);
    if (valve) drawLink(valve.x, valve.y + 14, valve.openness > 0.05);
  }

  draw(ctx) {
    const cx = this.x + this.w * 0.5;
    const topY = this.y + 12;
    const dialCx = cx;
    const dialCy = this.y + 38;
    const dialR = 14;
    const barX = this.x + 16;
    const barY = this.y + 48;
    const barW = 16;
    const barH = this.h - 62;
    const state = this.getIndicatorState();

    ctx.save();

    // Mechanical cooling fins on tower sides
    ctx.fillStyle = '#163150';
    for (let fy = this.y + 28; fy < this.y + this.h - 14; fy += 12) {
      ctx.fillRect(this.x + 2, fy, 4, 5);
      ctx.fillRect(this.x + this.w - 6, fy, 4, 5);
    }

    // Tower housing
    ctx.fillStyle = '#091a2e';
    ctx.strokeStyle = state.color;
    ctx.lineWidth = 2;
    ctx.fillRect(this.x + 6, this.y + 20, this.w - 12, this.h - 20);
    ctx.strokeRect(this.x + 6, this.y + 20, this.w - 12, this.h - 20);

    // Base anchor plate & glowing energy rim
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(this.x + 2, this.y + this.h - 4, this.w - 4, 4);

    // Smooth semicircular wind-speed gauge dial (Blue / Yellow / Green / Red)
    const drawArc = (startPct, endPct, color) => {
      const a0 = Math.PI + (clamp(startPct, 0, 100) / 100) * Math.PI;
      const a1 = Math.PI + (clamp(endPct, 0, 100) / 100) * Math.PI;
      if (a1 <= a0) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(dialCx, dialCy, dialR, a0, a1);
      ctx.stroke();
    };

    const yellowLow = Math.max(0, this.targetMin - 15);
    const yellowHigh = Math.min(100, this.targetMax + 8);
    drawArc(0, yellowLow, '#38bdf8');
    drawArc(yellowLow, this.targetMin, '#facc15');
    drawArc(this.targetMin, this.targetMax, '#22c55e');
    drawArc(this.targetMax, yellowHigh, '#facc15');
    drawArc(yellowHigh, 100, '#ef4444');

    // Smooth animated dial needle
    const needleAngle = Math.PI + (clamp(this.displayPercent, 0, 100) / 100) * Math.PI;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dialCx, dialCy);
    ctx.lineTo(
      dialCx + Math.cos(needleAngle) * (dialR - 2),
      dialCy + Math.sin(needleAngle) * (dialR - 2)
    );
    ctx.stroke();

    // Vertical wind percentage meter track
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(barX, barY, barW, barH);

    // Target green zone highlight on bar
    const minY = barY + barH * (1 - this.targetMax / 100);
    const maxY = barY + barH * (1 - this.targetMin / 100);
    ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
    ctx.fillRect(barX, minY, barW, maxY - minY);

    // Smooth animated meter fill
    const fillH = barH * (clamp(this.displayPercent, 0, 100) / 100);
    ctx.fillStyle = state.color;
    ctx.fillRect(barX + 2, barY + barH - fillH, barW - 4, fillH);

    // Connection indicator LEDs at tower base (Rotor Link & Valve Link)
    const ledY = this.y + this.h - 7;
    ctx.fillStyle = this.rotorConnected && this.alignment > 0.05 ? '#22c55e' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx - 7, ledY, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = this.valveConnected && this.valveOpenness > 0.05 ? '#22c55e' : '#ef4444';
    ctx.beginPath();
    ctx.arc(cx + 7, ledY, 3, 0, Math.PI * 2);
    ctx.fill();

    // Top spinning anemometer cups
    for (let i = 0; i < 3; i++) {
      const a = this.spinAngle + (i * Math.PI * 2) / 3;
      const rx = cx + Math.cos(a) * 16;
      const ry = topY + Math.sin(a) * 5;
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      ctx.fillStyle = state.color;
      ctx.beginPath();
      ctx.arc(rx, ry, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Percentage & color-coded status labels
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.color;
    ctx.fillText(`${Math.round(this.displayPercent)}%`, cx, this.y - 4);
    ctx.font = '700 9px monospace';
    ctx.fillText(
      this.pathEfficiency < 0.96
        ? `${state.label} • ${Math.round(this.pathEfficiency * 100)}% EFF`
        : state.label,
      cx,
      this.y - 15
    );

    ctx.restore();
  }
}

/**
 * Interactive cryogenic frost valve that opens (W/Up) or closes (S/Down) smoothly.
 */
export class FrostValve {
  constructor({ id, label = 'VALVE', x, y, openness = 0.5, radius = 22, advanced = false }) {
    this.kind = 'valve';
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.openness = openness; // 0..1
    this.targetOpen = openness;
    this.advanced = advanced;
    this.shutdownTimer = 0;
  }

  isShutdown() {
    return this.shutdownTimer > 0;
  }

  triggerShutdown(duration = 2.6) {
    this.shutdownTimer = Math.max(this.shutdownTimer, duration);
  }

  adjust(delta) {
    if (this.shutdownTimer > 0) return false;
    this.targetOpen = clamp(this.targetOpen + delta, 0, 1);
    return true;
  }

  toggle() {
    if (this.shutdownTimer > 0) return false;
    this.targetOpen = this.targetOpen >= 0.5 ? 0 : 1;
    return true;
  }

  containsPoint(wx, wy) {
    return Math.hypot(wx - this.x, wy - this.y) <= this.radius + 16;
  }

  distanceToBody(body) {
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - this.x, cy - this.y);
  }

  update(dt) {
    if (this.shutdownTimer > 0) {
      this.shutdownTimer = Math.max(0, this.shutdownTimer - dt);
    }
    this.openness = lerp(this.openness, this.targetOpen, clamp(8 * dt, 0, 1));
  }

  getStatusText() {
    if (this.shutdownTimer > 0) {
      return `${this.label} • SYS SHUTDOWN (${this.shutdownTimer.toFixed(1)}s)`;
    }
    return `${this.label} • ${Math.round(this.openness * 100)}% OPEN`;
  }

  draw(ctx, { isNear = false, isHovered = false, isEngaged = false } = {}) {
    ctx.save();

    // Pipe manifold & flange collars
    ctx.fillStyle = '#132c48';
    ctx.fillRect(this.x - 28, this.y + 8, 56, 14);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(this.x - 28, this.y + 8, 56, 14);

    // Left/right pipe flange bolts
    ctx.fillStyle = '#334155';
    ctx.fillRect(this.x - 28, this.y + 5, 6, 20);
    ctx.fillRect(this.x + 22, this.y + 5, 6, 20);

    // Smoothly expanding cryo-flow beam & melting frost seal as valve opens/closes
    if (this.openness > 0.04) {
      const flowW = 40 * this.openness;
      ctx.fillStyle = `rgba(94, 234, 212, ${0.3 + 0.65 * this.openness})`;
      ctx.fillRect(this.x - flowW * 0.5, this.y + 13, flowW, 4);
    }
    if (this.openness < 0.75) {
      const frostRatio = clamp(1 - this.openness / 0.75, 0, 1);
      ctx.fillStyle = `rgba(186, 230, 253, ${0.85 * frostRatio})`;
      ctx.fillRect(this.x - 16 * frostRatio, this.y + 7, 32 * frostRatio, 3);
    }

    if (isNear || isHovered || isEngaged) {
      ctx.strokeStyle = isEngaged ? '#fbbf24' : '#5eead4';
      ctx.lineWidth = isEngaged ? 2.5 : 1.8;
      ctx.setLineDash(isEngaged ? [] : [4, 4]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Valve wheel
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.openness * Math.PI);
    ctx.strokeStyle = this.openness >= 0.5 ? '#5eead4' : '#fb7185';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius - 4, 0, Math.PI * 2);
    ctx.moveTo(-(this.radius - 4), 0);
    ctx.lineTo(this.radius - 4, 0);
    ctx.moveTo(0, -(this.radius - 4));
    ctx.lineTo(0, this.radius - 4);
    ctx.stroke();
    ctx.restore();

    // Openness arc indicator + optional advanced precision band marker
    ctx.strokeStyle = this.advanced ? '#fde047' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 2, -Math.PI * 0.5, -Math.PI * 0.5 + this.openness * Math.PI * 2);
    ctx.stroke();

    if (this.advanced) {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 6, -Math.PI * 0.5 + 0.68 * Math.PI * 2, -Math.PI * 0.5 + 0.82 * Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    if (this.shutdownTimer > 0) {
      ctx.fillStyle = '#fb7185';
      ctx.fillText(`SHUTDOWN ${this.shutdownTimer.toFixed(1)}s`, this.x, this.y - this.radius - 13);
    } else {
      ctx.fillStyle = isEngaged ? '#fbbf24' : this.advanced ? '#fde047' : '#bae6fd';
      ctx.fillText(`${this.label} ${Math.round(this.openness * 100)}%`, this.x, this.y - this.radius - 13);
    }

    ctx.restore();
  }
}

/**
 * Interactive cryogenic switch activated via Space or mouse click.
 */
export class CryoSwitch {
  constructor({ id, label = 'SWITCH', x, y, active = false, targetEmpIndex = null }) {
    this.kind = 'switch';
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.w = 28;
    this.h = 34;
    this.active = active;
    this.targetEmpIndex = targetEmpIndex;
    this.leverPos = active ? 1 : 0;
    this.lockoutTimer = 0;
  }

  isLocked() {
    return this.lockoutTimer > 0;
  }

  lockOut(duration = 4.0) {
    this.lockoutTimer = Math.max(this.lockoutTimer, duration);
    this.active = false;
  }

  toggle() {
    if (this.lockoutTimer > 0) return false;
    this.active = !this.active;
    return true;
  }

  containsPoint(wx, wy) {
    return (
      wx >= this.x - 12 &&
      wx <= this.x + this.w + 12 &&
      wy >= this.y - 12 &&
      wy <= this.y + this.h + 12
    );
  }

  distanceToBody(body) {
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - (this.x + this.w * 0.5), cy - (this.y + this.h * 0.5));
  }

  update(dt) {
    if (this.lockoutTimer > 0) {
      this.lockoutTimer = Math.max(0, this.lockoutTimer - dt);
    }
    this.leverPos = lerp(this.leverPos, this.active ? 1 : 0, clamp(12 * dt, 0, 1));
  }

  getStatusText() {
    if (this.lockoutTimer > 0) {
      return `${this.label} • EMP LOCKED (${this.lockoutTimer.toFixed(1)}s)`;
    }
    return `${this.label} • ${this.active ? 'ON' : 'OFF'}`;
  }

  draw(ctx, { isNear = false, isHovered = false, isEngaged = false } = {}) {
    const cx = this.x + this.w * 0.5;
    const locked = this.lockoutTimer > 0;
    ctx.save();

    if (isNear || isHovered || isEngaged) {
      ctx.strokeStyle = locked ? '#fb7185' : isEngaged ? '#fbbf24' : '#5eead4';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(this.x - 6, this.y - 6, this.w + 12, this.h + 12);
      ctx.setLineDash([]);
    }

    // Console base
    ctx.fillStyle = locked ? '#2a1220' : '#0f2942';
    ctx.strokeStyle = locked ? '#fb7185' : this.active ? '#5eead4' : '#64748b';
    ctx.lineWidth = 2;
    ctx.fillRect(this.x, this.y + 12, this.w, this.h - 12);
    ctx.strokeRect(this.x, this.y + 12, this.w, this.h - 12);

    // Tilting switch lever
    const tilt = (this.leverPos - 0.5) * 0.9;
    ctx.strokeStyle = locked ? '#fca5a5' : '#e0f2fe';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, this.y + 14);
    ctx.lineTo(cx + Math.sin(tilt) * 16, this.y + 14 - Math.cos(tilt) * 16);
    ctx.stroke();

    ctx.fillStyle = locked ? '#fb7185' : this.active ? '#5eead4' : '#fb7185';
    ctx.beginPath();
    ctx.arc(cx + Math.sin(tilt) * 16, this.y + 14 - Math.cos(tilt) * 16, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    if (locked) {
      ctx.fillStyle = '#fb7185';
      ctx.fillText(`LOCKED ${this.lockoutTimer.toFixed(1)}s`, cx, this.y - 10);
    } else {
      ctx.fillStyle = this.active ? '#5eead4' : '#cbd5e1';
      ctx.fillText(`${this.label} ${this.active ? 'ON' : 'OFF'}`, cx, this.y - 10);
    }

    ctx.restore();
  }
}

/**
 * Underground rotating air vent manifold that spins turbine blades and sweeps directional airflow.
 */
export class RotatingAirVent {
  constructor({
    id,
    label = 'VENT',
    x,
    y,
    baseAngle = 0,
    sweepDeg = 28,
    sweepSpeed = 1.2,
    phase = 0,
    radius = 25,
    rotorIndex = null,
  }) {
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.baseAngle = baseAngle;
    this.sweepDeg = sweepDeg;
    this.sweepSpeed = sweepSpeed;
    this.phase = phase;
    this.radius = radius;
    this.rotorIndex = rotorIndex;
    this.timer = 0;
    this.bladeAngle = 0;
    this.currentAngle = baseAngle;
  }

  update(dt, rotor = null) {
    this.timer += dt;
    this.bladeAngle += 4.6 * dt;
    this.currentAngle =
      this.baseAngle + Math.sin(this.timer * this.sweepSpeed + this.phase) * this.sweepDeg;
    if (rotor) {
      rotor.windDirection = normalizeAngleDeg(this.currentAngle + 180);
    }
  }

  draw(ctx) {
    const rad = (this.currentAngle * Math.PI) / 180;
    ctx.save();
    ctx.translate(this.x, this.y);

    // Armored wall intake housing
    ctx.fillStyle = '#091a2e';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spinning turbo blades
    ctx.save();
    ctx.rotate(this.bladeAngle);
    ctx.fillStyle = '#1e3a5f';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.fillRect(-3, -this.radius + 5, 6, this.radius - 7);
    }
    ctx.restore();

    // Rotating louvre direction pointer + airflow chevron plume
    ctx.rotate(rad);
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(this.radius + 22, 0);
    ctx.moveTo(this.radius + 14, -6);
    ctx.lineTo(this.radius + 22, 0);
    ctx.lineTo(this.radius + 14, 6);
    ctx.stroke();

    const flowOffset = (this.timer * 42) % 24;
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(this.radius + 8 + flowOffset, -5);
    ctx.lineTo(this.radius + 14 + flowOffset, 0);
    ctx.lineTo(this.radius + 8 + flowOffset, 5);
    ctx.stroke();

    ctx.restore();

    ctx.save();
    ctx.font = '700 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(
      `${this.label} ${Math.round(normalizeAngleDeg(this.currentAngle))}°`,
      this.x,
      this.y - this.radius - 7
    );
    ctx.restore();
  }
}

/**
 * Moving armored wind barrier gate that carries the probe as a solid surface
 * and throttles connected wind pathways while sweeping across their ducts.
 */
export class MovingIceBarrier extends Obstacle {
  constructor({
    id = null,
    label = 'BARRIER',
    x,
    y,
    w = 24,
    h = 74,
    moveRangeX = 0,
    moveRangeY = 48,
    moveSpeed = 1.45,
    movePhase = 0,
  }) {
    super({ id, label, type: 'ice_barrier', x, y, w, h });
    this.baseX = x;
    this.baseY = y;
    this.solid = true;
    this.kind = 'barrier';
    this.moveRangeX = moveRangeX;
    this.moveRangeY = moveRangeY;
    this.moveSpeed = moveSpeed;
    this.moveTime = movePhase;
    this.isBlockingDuct = false;
    this.nextDirSign = 1;
  }

  update(dt) {
    const prevX = this.x;
    const prevY = this.y;
    this.moveTime += dt * this.moveSpeed;
    const s = Math.sin(this.moveTime);
    const c = Math.cos(this.moveTime);
    this.x = this.baseX + s * this.moveRangeX;
    this.y = this.baseY + s * this.moveRangeY;
    this.dx = this.x - prevX;
    this.dy = this.y - prevY;
    this.isBlockingDuct = false;
    this.warningActive = Math.abs(c) < 0.35;
    this.nextDirSign = c >= 0 ? 1 : -1;
  }

  blocksPath(points = []) {
    if (points.length < 2) return false;
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      for (let s = 0; s <= 10; s++) {
        const t = s / 10;
        const px = lerp(a.x, b.x, t);
        const py = lerp(a.y, b.y, t);
        if (
          px >= this.x - 4 &&
          px <= this.x + this.w + 4 &&
          py >= this.y - 4 &&
          py <= this.y + this.h + 4
        ) {
          return true;
        }
      }
    }
    return false;
  }

  draw(ctx) {
    ctx.save();

    // Piston track guide line
    ctx.strokeStyle = this.warningActive ? 'rgba(250, 204, 21, 0.5)' : 'rgba(248, 113, 113, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(this.baseX - this.moveRangeX + this.w * 0.5, this.baseY - this.moveRangeY + this.h * 0.5);
    ctx.lineTo(this.baseX + this.moveRangeX + this.w * 0.5, this.baseY + this.moveRangeY + this.h * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Barrier housing
    ctx.fillStyle = this.isBlockingDuct ? '#3b1523' : '#162c44';
    ctx.strokeStyle = this.warningActive ? '#fde047' : this.isBlockingDuct ? '#fbbf24' : '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeRect(this.x, this.y, this.w, this.h);

    // Crystalline ice highlight & hazard chevron stripes inside barrier
    ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
    ctx.fillRect(this.x + 2, this.y + 2, this.w - 4, 4);

    ctx.strokeStyle = this.isBlockingDuct ? '#facc15' : 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 2;
    for (let sy = this.y + 12; sy < this.y + this.h - 6; sy += 14) {
      ctx.beginPath();
      ctx.moveTo(this.x + 3, sy);
      ctx.lineTo(this.x + this.w - 3, sy - 6);
      ctx.stroke();
    }

    ctx.font = '700 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.warningActive ? '#fde047' : this.isBlockingDuct ? '#fbbf24' : '#bae6fd';
    const dirSymbol = Math.abs(this.moveRangeY) >= Math.abs(this.moveRangeX)
      ? (this.nextDirSign > 0 ? '▼' : '▲')
      : (this.nextDirSign > 0 ? '►' : '◄');
    ctx.fillText(
      this.isBlockingDuct ? `DAMP ${dirSymbol}` : `${this.label} ${dirSymbol}`,
      this.x + this.w * 0.5,
      this.y - 5
    );
    ctx.restore();
  }
}

export class MovingWindBarrier extends MovingIceBarrier {}

/**
 * Connected wind-path duct routing airflow from rotor & valves to a target AnemometerTower.
 * Open incorrect bypass valves or intersecting moving wind barriers reduce efficiency.
 */
export class WindPathway {
  constructor({
    id,
    label = 'DUCT',
    points = [],
    bleedPoints = [],
    rotorIndex = 0,
    feedValveIndex = 0,
    bleedValveIndices = [],
    towerIndex = 0,
    barrierIndex = null,
  }) {
    this.id = id;
    this.label = label;
    this.points = points;
    this.bleedPoints = bleedPoints;
    this.rotorIndex = rotorIndex;
    this.feedValveIndex = feedValveIndex;
    this.bleedValveIndices = bleedValveIndices;
    this.towerIndex = towerIndex;
    this.barrierIndex = barrierIndex;

    this.efficiency = 1.0;
    this.leakOpenness = 0;
    this.barrierBlocked = false;
    this.flowPhase = 0;
  }

  evaluate(dt, { valves = [], barriers = [], towerWindRatio = 0.5 }) {
    let leakSum = 0;
    let leakCount = 0;
    for (const bi of this.bleedValveIndices) {
      const bv = valves[bi];
      if (bv) {
        leakSum += bv.openness;
        leakCount += 1;
      }
    }
    this.leakOpenness = leakCount > 0 ? clamp(leakSum / leakCount, 0, 1) : 0;

    this.barrierBlocked = false;
    if (this.barrierIndex !== null && barriers[this.barrierIndex]) {
      const barrier = barriers[this.barrierIndex];
      if (barrier.blocksPath(this.points)) {
        this.barrierBlocked = true;
        barrier.isBlockingDuct = true;
      }
    }

    const leakPenalty = this.leakOpenness > 0.08 ? 0.42 * this.leakOpenness : 0;
    const barrierFactor = this.barrierBlocked ? 0.86 : 1.0;
    this.efficiency = clamp((1 - leakPenalty) * barrierFactor, 0.25, 1.0);
    this.flowPhase = (this.flowPhase + (0.35 + towerWindRatio * 1.45) * dt) % 1;
    return this.efficiency;
  }

  _drawDirectedPipe(ctx, pts, { color, active, speedPhase, warnText = '' }) {
    if (pts.length < 2) return;
    ctx.save();

    // Outer casing
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(15, 35, 58, 0.9)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // Inner glowing airway
    ctx.strokeStyle = active ? `${color}88` : 'rgba(100, 116, 139, 0.32)';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Animated directional airflow chevrons along each segment
    if (active) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const segLen = Math.hypot(b.x - a.x, b.y - a.y);
        const chevronCount = Math.max(1, Math.floor(segLen / 56));
        for (let k = 0; k < chevronCount; k++) {
          const t = (k / chevronCount + speedPhase) % 1;
          const px = lerp(a.x, b.x, t);
          const py = lerp(a.y, b.y, t);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-4, -4);
          ctx.lineTo(3, 0);
          ctx.lineTo(-4, 4);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (warnText) {
      const last = pts[pts.length - 1];
      ctx.font = '700 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = active ? '#fbbf24' : '#5eead4';
      ctx.fillText(warnText, last.x, last.y + 16);
    }

    ctx.restore();
  }

  draw(ctx, { towers = [], valves = [] } = {}) {
    const tower = towers[this.towerIndex];
    const feedValve = valves[this.feedValveIndex];
    const mainActive = Boolean(feedValve && feedValve.openness > 0.15 && (!tower || tower.alignment > 0.2));
    const mainColor = tower ? tower.getIndicatorState().color : '#38bdf8';

    // Draw wrong-path bleed pipe branch (glows amber/red if draining efficiency)
    if (this.bleedPoints.length >= 2) {
      const leaking = this.leakOpenness > 0.08;
      this._drawDirectedPipe(ctx, this.bleedPoints, {
        color: '#f59e0b',
        active: leaking,
        speedPhase: this.flowPhase,
        warnText: leaking ? `BYPASS LEAK (-${Math.round(this.leakOpenness * 42)}%)` : 'BYPASS SEALED',
      });
    }

    // Draw primary connected pathway into the target tower
    this._drawDirectedPipe(ctx, this.points, {
      color: mainColor,
      active: mainActive,
      speedPhase: this.flowPhase,
    });
  }
}

/**
 * Central Cryogenic Power Core activated once all six wind towers reach their target band.
 */
export class CentralPowerCore {
  constructor({ id = 'core-main', label = 'CRYO CORE', x, y }) {
    this.kind = 'powerCore';
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.w = 84;
    this.h = 115;
    this.activated = false;
    this.activationProgress = 0;
    this.timer = 0;
    this.ringAngle = 0;
  }

  containsPoint(wx, wy) {
    return (
      wx >= this.x - 14 &&
      wx <= this.x + this.w + 14 &&
      wy >= this.y - 14 &&
      wy <= this.y + this.h + 14
    );
  }

  distanceToBody(body) {
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - (this.x + this.w * 0.5), cy - (this.y + this.h * 0.5));
  }

  activate() {
    this.activated = true;
  }

  update(dt, areTowersBalanced = false) {
    this.timer += dt;
    const speed = this.activated ? 7.5 : areTowersBalanced ? 3.6 : 1.1;
    this.ringAngle += speed * dt;
  }

  getStatusText() {
    return this.activated ? `${this.label} • ACTIVATING` : `${this.label} • POWER CORE`;
  }

  drawConduits(ctx, towers = []) {
    const cx = this.x + this.w * 0.5;
    const cy = this.y + 44;
    const flowPhase = (this.timer * (this.activated ? 2.8 : 1.1)) % 1;

    ctx.save();
    for (const t of towers) {
      const tx = t.x + t.w * 0.5;
      const ty = t.y + t.h - 14;
      const lit = this.activated || t.isBalanced;
      const glowColor = this.activated ? '#fde047' : t.isBalanced ? '#22c55e' : '#38bdf8';

      ctx.strokeStyle = this.activated
        ? 'rgba(253, 224, 71, 0.78)'
        : lit
          ? 'rgba(94, 234, 212, 0.55)'
          : 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = this.activated ? 6 : lit ? 3.5 : 2;
      if (!lit) ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx, cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);

      if (lit) {
        // Animated power pulse traveling tower -> central core
        const midLen = Math.abs(cy - ty);
        const horizLen = Math.abs(cx - tx);
        const total = Math.max(1, midLen + horizLen);
        const dist = flowPhase * total;
        const px = dist <= midLen ? tx : lerp(tx, cx, (dist - midLen) / Math.max(1, horizLen));
        const py = dist <= midLen ? lerp(ty, cy, dist / Math.max(1, midLen)) : cy;
        ctx.fillStyle = this.activated ? '#ffffff' : glowColor;
        ctx.beginPath();
        ctx.arc(px, py, this.activated ? 5.5 : 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  draw(ctx, { isNear = false, isHovered = false, balancedTowers = 0, totalTowers = 6 } = {}) {
    const cx = this.x + this.w * 0.5;
    const cy = this.y + 48;
    const ready = balancedTowers >= totalTowers;
    const p = this.activationProgress;

    ctx.save();

    // Expanding activation radiance
    const haloR = this.activated ? 72 + p * 180 : ready ? 62 : 42;
    const halo = ctx.createRadialGradient(cx, cy, 8, cx, cy, haloR);
    halo.addColorStop(0, this.activated ? `rgba(255, 255, 255, ${0.7 + 0.3 * p})` : ready ? 'rgba(94, 234, 212, 0.45)' : 'rgba(56, 189, 248, 0.16)');
    halo.addColorStop(0.5, this.activated ? `rgba(94, 234, 212, ${0.45 + 0.4 * p})` : 'rgba(56, 189, 248, 0.08)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Vertical plasma sky-beam on activation
    if (this.activated && p > 0.05) {
      const beamW = 24 + p * 54;
      const beam = ctx.createLinearGradient(cx - beamW * 0.5, 0, cx + beamW * 0.5, 0);
      beam.addColorStop(0, 'rgba(94, 234, 212, 0)');
      beam.addColorStop(0.5, `rgba(224, 252, 255, ${0.72 * Math.min(1, p * 1.4)})`);
      beam.addColorStop(1, 'rgba(94, 234, 212, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(cx - beamW * 0.5, -240, beamW, this.y + 60 + 240);
    }

    if ((isNear || isHovered) && ready && !this.activated) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(this.x - 6, this.y - 6, this.w + 12, this.h + 12);
      ctx.setLineDash([]);
    }

    // Core pedestal & structural clamps
    ctx.fillStyle = '#0f2238';
    ctx.strokeStyle = this.activated ? '#fde047' : ready ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.fillRect(this.x + 8, this.y + this.h - 22, this.w - 16, 22);
    ctx.strokeRect(this.x + 8, this.y + this.h - 22, this.w - 16, 22);

    // Dual spinning gyroscope containment rings
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.ringAngle);
    ctx.strokeStyle = this.activated ? '#fde047' : ready ? '#5eead4' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(Math.PI * 0.5 + this.ringAngle * 0.6);
    ctx.strokeStyle = this.activated ? '#ffffff' : '#7dd3fc';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner glowing core sphere
    ctx.fillStyle = this.activated ? '#ffffff' : ready ? '#5eead4' : '#0ea5e9';
    ctx.beginPath();
    ctx.arc(cx, cy, this.activated ? 16 + p * 6 : 14, 0, Math.PI * 2);
    ctx.fill();

    // 6-segment tower status bar across base
    for (let i = 0; i < totalTowers; i++) {
      const sx = this.x + 14 + i * 10;
      const sy = this.y + this.h - 14;
      ctx.fillStyle = this.activated || i < balancedTowers ? '#22c55e' : '#334155';
      ctx.fillRect(sx, sy, 7, 7);
    }

    ctx.font = '700 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.activated ? '#fde047' : ready ? '#4ade80' : '#bae6fd';
    const caption = this.activated
      ? 'CORE IGNITED!'
      : ready
        ? '[SPACE / CLICK] ACTIVATE CORE!'
        : `CRYO CORE (${balancedTowers}/${totalTowers})`;
    ctx.fillText(caption, cx, this.y - 10);

    ctx.restore();
  }
}

export class BrittleFrostFracture extends Platform {
  constructor(config) {
    super({ ...config, kind: 'crumble' });
  }
}

export class RotatingWindBlocker extends RotatingAnemometer {
  constructor(config) {
    super({ cyclic: true, ...config });
  }
}

export class EMPZone extends EMPPulse {}

export class UnstableWindRegion extends WindZone {
  constructor(config) {
    super({ unstable: true, pulsing: true, ...config });
  }
}

export const OBSTACLE_REGISTRY = {
  frost_fracture: BrittleFrostFracture,
  ice_barrier: MovingIceBarrier,
  wind_blocker: RotatingWindBlocker,
  emp_zone: EMPZone,
  unstable_wind: UnstableWindRegion,
  spike: CryoSpike,
  anemometer: RotatingAnemometer,
  emp: EMPPulse,
};

/**
 * Instantiates a registered obstacle object from a declarative level config.
 */
export function createObstacle(config) {
  const Ctor = OBSTACLE_REGISTRY[config?.type];
  if (!Ctor) {
    throw new Error(`Unknown obstacle type: ${config?.type}`);
  }
  return new Ctor(config);
}

/**
 * Coordinates lifecycle, collision detection, and categorization for reusable obstacles.
 */
export class ObstacleManager {
  constructor() {
    this.items = [];
    this._seen = new Set();
  }

  clear() {
    this.items.length = 0;
    this._seen.clear();
  }

  add(obstacle) {
    if (!obstacle || this._seen.has(obstacle)) return obstacle;
    this._seen.add(obstacle);
    this.items.push(obstacle);
    return obstacle;
  }

  addMany(list = []) {
    for (const item of list) this.add(item);
  }

  checkHazardCollision(body) {
    for (const obs of this.items) {
      if (obs.hitsBody && obs.hitsBody(body)) {
        return {
          obstacle: obs,
          knockback: obs.getKnockback ? obs.getKnockback(body) : { vx: 0, vy: -260 },
        };
      }
    }
    return null;
  }
}

/**
 * Designated cryogenic battery pod allowing players to recover energy during calibration.
 */
export class EnergyRechargePoint {
  constructor({ id = 'rc', label = 'RECHARGE', x, y, amount = 28, cooldown = 16 }) {
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
    this.amount = amount;
    this.cooldown = cooldown;
    this.cooldownTimer = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.r = 18;
  }

  get isAvailable() {
    return this.cooldownTimer <= 0;
  }

  trigger() {
    if (this.cooldownTimer > 0) return 0;
    this.cooldownTimer = this.cooldown;
    return this.amount;
  }

  hitsBody(body) {
    if (this.cooldownTimer > 0) return false;
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - this.x, cy - this.y) <= this.r + 22;
  }

  update(dt) {
    this.phase += dt * 3.0;
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - dt);
    }
  }

  draw(ctx) {
    const bobY = this.y + (this.isAvailable ? Math.sin(this.phase) * 3 : 0);
    ctx.save();

    if (this.isAvailable) {
      const aura = ctx.createRadialGradient(this.x, bobY, 4, this.x, bobY, 32);
      aura.addColorStop(0, 'rgba(34, 197, 94, 0.45)');
      aura.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(this.x, bobY, 32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pod pedestal base
    ctx.fillStyle = '#0c233a';
    ctx.strokeStyle = this.isAvailable ? '#22c55e' : '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x - 14, this.y + 12, 28, 12, 4);
    ctx.fill();
    ctx.stroke();

    // Cryogenic energy cell capsule
    ctx.fillStyle = this.isAvailable ? '#064e3b' : '#1e293b';
    ctx.strokeStyle = this.isAvailable ? '#4ade80' : '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x - 10, bobY - 14, 20, 24, 6);
    ctx.fill();
    ctx.stroke();

    if (this.isAvailable) {
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(this.x - 6, bobY - 9, 12, 14);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '800 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('+', this.x, bobY + 1);
    } else {
      const ratio = 1 - this.cooldownTimer / this.cooldown;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y - 2, 13, -Math.PI * 0.5, -Math.PI * 0.5 + ratio * Math.PI * 2);
      ctx.stroke();
    }

    ctx.font = '700 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = this.isAvailable ? '#4ade80' : '#94a3b8';
    ctx.fillText(
      this.isAvailable ? `+${this.amount}% ENERGY` : `CHARGING ${Math.ceil(this.cooldownTimer)}s`,
      this.x,
      this.y - 22
    );

    ctx.restore();
  }
}
