import { clamp, pointToSegmentDistance, rectIntersects } from './physics.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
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
        this.particles.splice(i, 1);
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

export class Platform {
  constructor({ x, y, w, h, kind = 'solid' }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.kind = kind; // 'solid' | 'ice' | 'crumble'
    this.solid = true;
    this.friction = kind === 'ice' ? 0.18 : 1.0;

    // Crumble state
    this.crumbleTimer = 0;
    this.respawnTimer = 0;
    this.isCrumbling = false;
  }

  onStepped(dt) {
    if (this.kind === 'crumble' && this.solid) {
      this.isCrumbling = true;
      this.crumbleTimer += dt;
      if (this.crumbleTimer >= 0.55) {
        this.solid = false;
        this.isCrumbling = false;
        this.crumbleTimer = 0;
        this.respawnTimer = 2.6;
      }
    }
  }

  update(dt) {
    if (this.kind !== 'crumble') return;
    if (!this.solid) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.solid = true;
        this.crumbleTimer = 0;
      }
    } else if (!this.isCrumbling && this.crumbleTimer > 0) {
      this.crumbleTimer = Math.max(0, this.crumbleTimer - dt * 0.5);
    }
    this.isCrumbling = false;
  }

  draw(ctx) {
    if (!this.solid) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(this.x, this.y, this.w, this.h);
      ctx.restore();
      return;
    }

    const shakeX = this.kind === 'crumble' && this.crumbleTimer > 0
      ? (Math.random() - 0.5) * 4
      : 0;

    ctx.save();
    ctx.translate(shakeX, 0);

    if (this.kind === 'ice') {
      const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.h);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.35, '#0284c7');
      grad.addColorStop(1, '#082f49');
      ctx.fillStyle = grad;
      ctx.fillRect(this.x, this.y, this.w, this.h);

      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(this.x, this.y, this.w, 4);
    } else if (this.kind === 'crumble') {
      const ratio = 1 - this.crumbleTimer / 0.55;
      ctx.fillStyle = `rgba(100, 116, 139, ${0.45 + 0.45 * ratio})`;
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(this.x, this.y, this.w, this.h);

      // Fracture lines
      ctx.beginPath();
      ctx.moveTo(this.x + this.w * 0.3, this.y);
      ctx.lineTo(this.x + this.w * 0.42, this.y + this.h * 0.65);
      ctx.moveTo(this.x + this.w * 0.72, this.y + this.h);
      ctx.lineTo(this.x + this.w * 0.62, this.y + this.h * 0.35);
      ctx.stroke();
    } else {
      const grad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.h);
      grad.addColorStop(0, '#1e3a5f');
      grad.addColorStop(1, '#0b192c');
      ctx.fillStyle = grad;
      ctx.fillRect(this.x, this.y, this.w, this.h);

      // Frost cap
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(this.x, this.y, this.w, 4);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
      ctx.strokeRect(this.x, this.y, this.w, this.h);
    }

    ctx.restore();
  }
}

export class WindZone {
  constructor({ x, y, w, h, forceX = 0, forceY = -1750, pulsing = false, period = 3.2 }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.forceX = forceX;
    this.forceY = forceY;
    this.pulsing = pulsing;
    this.period = period;
    this.timer = 0;
    this.active = true;
    this.streaks = Array.from({ length: Math.max(6, Math.floor((w * h) / 4800)) }, () => ({
      rx: Math.random(),
      ry: Math.random(),
      len: 14 + Math.random() * 18,
    }));
  }

  update(dt) {
    this.timer += dt;
    if (this.pulsing) {
      const phase = (this.timer % this.period) / this.period;
      this.active = phase < 0.62;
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
    ctx.fillStyle = this.active
      ? 'rgba(45, 212, 191, 0.08)'
      : 'rgba(148, 163, 184, 0.03)';
    ctx.fillRect(this.x, this.y, this.w, this.h);

    ctx.strokeStyle = this.active
      ? 'rgba(94, 234, 212, 0.25)'
      : 'rgba(148, 163, 184, 0.14)';
    ctx.setLineDash([6, 6]);
    ctx.strokeRect(this.x, this.y, this.w, this.h);
    ctx.setLineDash([]);

    if (this.active) {
      const angle = Math.atan2(this.forceY, this.forceX);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 2;
      for (const s of this.streaks) {
        const sx = this.x + s.rx * this.w;
        const sy = this.y + s.ry * this.h;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + dx * s.len, sy + dy * s.len);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export class CryoSpike {
  constructor({ x, y, w = 28, h = 22, orientation = 'up' }) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.orientation = orientation;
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

export class RotatingAnemometer {
  constructor({ x, y, radius = 58, armCount = 3, angularSpeed = 2.1, angle = 0 }) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.armCount = armCount;
    this.angularSpeed = angularSpeed;
    this.angle = angle;
    this.cupRadius = 9;
  }

  update(dt) {
    this.angle += this.angularSpeed * dt;
  }

  hitsBody(body) {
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

  draw(ctx) {
    ctx.save();

    // Subtle danger ring
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < this.armCount; i++) {
      const a = this.angle + (i * Math.PI * 2) / this.armCount;
      const tipX = this.x + Math.cos(a) * this.radius;
      const tipY = this.y + Math.sin(a) * this.radius;

      // Arm rod
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Anemometer cup
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = '#fb7185';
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
  constructor({ x, y }) {
    this.x = x;
    this.y = y;
    this.r = 12;
    this.collected = false;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.phase += dt * 3.4;
  }

  hitsBody(body) {
    if (this.collected) return false;
    const cx = body.x + body.w * 0.5;
    const cy = body.y + body.h * 0.5;
    return Math.hypot(cx - this.x, cy - (this.y + Math.sin(this.phase) * 4)) < this.r + 14;
  }

  draw(ctx) {
    if (this.collected) return;
    const cy = this.y + Math.sin(this.phase) * 4;
    ctx.save();
    ctx.translate(this.x, cy);

    // Outer glow
    ctx.fillStyle = 'rgba(94, 234, 212, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 17 + Math.sin(this.phase * 2) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Crystal diamond
    ctx.rotate(Math.sin(this.phase * 0.5) * 0.15);
    ctx.fillStyle = '#5eead4';
    ctx.strokeStyle = '#f0fdfa';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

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

  draw(ctx, unlocked, collectedCount, totalCount) {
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

    // Tower mast
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = unlocked ? '#5eead4' : '#64748b';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 8, this.y + 20, 16, this.h - 20);
    ctx.strokeRect(cx - 8, this.y + 20, 16, this.h - 20);

    // Base pad
    ctx.fillStyle = '#334155';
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

    // Core progress label
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = unlocked ? '#5eead4' : '#cbd5e1';
    ctx.fillText(unlocked ? 'ACTIVE' : `${collectedCount}/${totalCount}`, cx, this.y - 6);

    ctx.restore();
  }
}
