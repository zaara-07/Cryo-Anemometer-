import { clamp, lerp } from './physics.js';

export class Player {
  constructor(spawnX, spawnY) {
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.w = 28;
    this.h = 34;

    this.moveSpeed = 290;
    this.jumpSpeed = 525;
    this.doubleJumpSpeed = 465;
    this.dashSpeed = 560;
    this.dashDuration = 0.16;
    this.dashCooldown = 1.1;

    this.maxLives = 3;
    this.lives = this.maxLives;

    this.resetPosition(spawnX, spawnY);
  }

  resetPosition(x = this.spawnX, y = this.spawnY) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.surfaceFriction = 1;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpsRemaining = 2;

    this.isDashing = false;
    this.dashTimer = 0;
    this.dashCharge = 1;

    this.invulnTimer = 0;
    this.spinnerAngle = 0;
    this.localWindSpeed = 0;
  }

  fullReset(spawnX, spawnY) {
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.lives = this.maxLives;
    this.resetPosition(spawnX, spawnY);
  }

  takeDamage(particles, audio) {
    if (this.invulnTimer > 0) return false;
    this.lives = Math.max(0, this.lives - 1);
    this.invulnTimer = 1.25;
    audio.playHit();
    particles.emit(this.x + this.w * 0.5, this.y + this.h * 0.5, 20, {
      color: '#fb7185',
      speedMin: 60,
      speedMax: 220,
      lifeMin: 0.3,
      lifeMax: 0.7,
    });
    return true;
  }

  update(dt, input, physics, level, particles, audio) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    // Recharge cryo-dash
    if (!this.isDashing && this.dashCharge < 1) {
      const rate = this.onGround ? 1.25 / this.dashCooldown : 0.75 / this.dashCooldown;
      this.dashCharge = Math.min(1, this.dashCharge + rate * dt);
    }

    // Input direction
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      this.facing = moveDir;
    }

    // Jump buffering & coyote time
    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.14;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.onGround) {
      this.coyoteTimer = 0.12;
      this.jumpsRemaining = 2;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Trigger dash
    if (input.dashPressed && this.dashCharge >= 1 && !this.isDashing) {
      this.isDashing = true;
      this.dashTimer = this.dashDuration;
      this.dashCharge = 0;
      this.vx = this.facing * this.dashSpeed;
      this.vy = 0;
      audio.playDash();
      particles.emit(this.x + this.w * 0.5, this.y + this.h * 0.5, 14, {
        color: '#5eead4',
        angle: this.facing > 0 ? Math.PI : 0,
        spread: 0.9,
        speedMin: 80,
        speedMax: 210,
        gravity: 20,
      });
    }

    if (this.isDashing) {
      this.dashTimer -= dt;
      particles.emit(this.x + this.w * 0.5, this.y + this.h * 0.5, 2, {
        color: '#38bdf8',
        speedMin: 15,
        speedMax: 50,
        lifeMin: 0.12,
        lifeMax: 0.25,
        gravity: 0,
      });
      if (this.dashTimer <= 0) {
        this.isDashing = false;
        this.vx *= 0.65;
      }
    } else {
      // Smooth acceleration respecting ice vs solid friction
      const targetVx = moveDir * this.moveSpeed;
      const accelFactor = this.onGround
        ? 14 * clamp(this.surfaceFriction, 0.18, 1)
        : 8.5;
      this.vx = lerp(this.vx, targetVx, clamp(accelFactor * dt, 0, 1));
    }

    // Execute jump or mid-air thruster
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.vy = -this.jumpSpeed;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumpsRemaining = 1;
        this.isDashing = false;
        audio.playJump(false);
        particles.emit(this.x + this.w * 0.5, this.y + this.h, 8, {
          color: '#bae6fd',
          angle: Math.PI * 0.5,
          spread: 1.4,
          speedMin: 40,
          speedMax: 110,
          lifeMin: 0.2,
          lifeMax: 0.4,
        });
      } else if (this.jumpsRemaining > 0) {
        this.vy = -this.doubleJumpSpeed;
        this.jumpsRemaining = 0;
        this.jumpBufferTimer = 0;
        this.isDashing = false;
        audio.playJump(true);
        particles.emit(this.x + this.w * 0.5, this.y + this.h, 12, {
          color: '#5eead4',
          angle: Math.PI * 0.5,
          spread: 1.0,
          speedMin: 60,
          speedMax: 150,
          lifeMin: 0.25,
          lifeMax: 0.45,
        });
      }
    }

    // Sample wind & run physics step
    const wind = physics.sampleWind(this, level.windZones, level.ambientWind);
    const windMag = Math.hypot(wind.x, wind.y);
    this.localWindSpeed = (windMag + Math.abs(this.vx) * 0.45) / 85;
    this.spinnerAngle += (2.2 + this.localWindSpeed * 0.7) * dt;

    const solids = level.collisionSolids || level.platforms;
    physics.integrateAndCollide(this, dt, solids, wind);

    // World horizontal bounds
    if (this.x < 0) {
      this.x = 0;
      this.vx = Math.max(0, this.vx);
    } else if (this.x + this.w > level.width) {
      this.x = level.width - this.w;
      this.vx = Math.min(0, this.vx);
    }
  }

  draw(ctx) {
    // Blink during invulnerability frames
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
      return;
    }

    const cx = this.x + this.w * 0.5;
    const cy = this.y + this.h * 0.5;

    ctx.save();

    // Dash / shield aura
    if (this.isDashing) {
      ctx.fillStyle = 'rgba(94, 234, 212, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, this.w * 0.85, this.h * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Probe chassis
    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.x + 2, this.y + 8, this.w - 4, this.h - 10, 7);
    ctx.fill();
    ctx.stroke();

    // Glowing cryo visor
    const visorX = this.facing > 0 ? this.x + 12 : this.x + 5;
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.roundRect(visorX, this.y + 14, 11, 7, 3);
    ctx.fill();

    // Bottom thruster skis
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(this.x + 4, this.y + this.h - 3, 7, 3);
    ctx.fillRect(this.x + this.w - 11, this.y + this.h - 3, 7, 3);

    // Top mini-anemometer mast & spinning cups
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, this.y + 8);
    ctx.lineTo(cx, this.y);
    ctx.stroke();

    const cupOffset = Math.cos(this.spinnerAngle) * 10;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - cupOffset, this.y);
    ctx.lineTo(cx + cupOffset, this.y);
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(cx - cupOffset, this.y, 2.5, 0, Math.PI * 2);
    ctx.arc(cx + cupOffset, this.y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
