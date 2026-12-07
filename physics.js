/**
 * Reusable 2D physics, collision, and wind-field simulation utilities.
 */

export const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

export const lerp = (a, b, t) => a + (b - a) * t;

export const normalizeAngleDeg = (deg) => ((deg % 360) + 360) % 360;

const isPrime = (n) => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) {
    if (n % i === 0) return false;
  }
  return true;
};

export const ARITHMETIC_RULES = {
  even: {
    id: 'even',
    title: 'Select even numbers',
    hint: '2, 4, 6, 8, 10, 12...',
    test: (n) => n % 2 === 0,
  },
  odd: {
    id: 'odd',
    title: 'Select odd numbers',
    hint: '1, 3, 5, 7, 9, 11...',
    test: (n) => Math.abs(n % 2) === 1,
  },
  mult3: {
    id: 'mult3',
    title: 'Select multiples of 3',
    hint: '3, 6, 9, 12, 15, 18...',
    test: (n) => n % 3 === 0,
  },
  mult4: {
    id: 'mult4',
    title: 'Select multiples of 4',
    hint: '4, 8, 12, 16, 20...',
    test: (n) => n % 4 === 0,
  },
  mult5: {
    id: 'mult5',
    title: 'Select multiples of 5',
    hint: '5, 10, 15, 20, 25...',
    test: (n) => n % 5 === 0,
  },
  gt10: {
    id: 'gt10',
    title: 'Select numbers > 10',
    hint: '11, 12, 13, 14, 15...',
    test: (n) => n > 10,
  },
  prime: {
    id: 'prime',
    title: 'Select prime numbers',
    hint: '2, 3, 5, 7, 11, 13...',
    test: (n) => isPrime(n),
  },
};

export function getArithmeticRule(ruleId) {
  return ARITHMETIC_RULES[ruleId] || ARITHMETIC_RULES.even;
}

/**
 * Deterministic level score and 1-3 star rating calculation.
 */
export function calculateLevelScore({
  isTrainingRoom = false,
  isTutorialGrid = false,
  requiresCoreActivation = false,
  hasEnergyLimit = false,
  energyPercent = 100,
  moves = 0,
  wrongMoves = 0,
  collectedCores = 0,
  balancedTowers = 0,
  lives = 3,
  timeSeconds = 0,
}) {
  if (isTrainingRoom) {
    const score = Math.max(400, Math.round(1200 - Math.floor(timeSeconds * 4)));
    const stars = timeSeconds <= 45 ? 3 : timeSeconds <= 85 ? 2 : 1;
    return { score, stars };
  }

  if (requiresCoreActivation) {
    const score = Math.max(
      700,
      Math.round(900 + balancedTowers * 180 + lives * 140 - Math.floor(timeSeconds * 3))
    );
    const stars = lives >= 2 && timeSeconds <= 150 ? 3 : lives >= 2 || timeSeconds <= 210 ? 2 : 1;
    return { score, stars };
  }

  if (hasEnergyLimit) {
    const score = Math.max(
      450,
      Math.round(750 + balancedTowers * 160 + energyPercent * 5 + lives * 90)
    );
    const stars = energyPercent >= 45 && lives >= 2 ? 3 : energyPercent >= 20 ? 2 : 1;
    return { score, stars };
  }

  if (isTutorialGrid) {
    const extraMoves = Math.max(0, moves - 8);
    const score = Math.max(200, Math.round(1000 - extraMoves * 45 - wrongMoves * 80));
    const stars = wrongMoves === 0 && moves <= 10 ? 3 : wrongMoves <= 2 && moves <= 15 ? 2 : 1;
    return { score, stars };
  }

  const raw = 800 + collectedCores * 120 + balancedTowers * 150 + lives * 100 - Math.floor(timeSeconds * 4);
  const score = Math.max(300, Math.round(raw));
  const stars = lives >= 3 && timeSeconds <= 85 ? 3 : lives >= 2 ? 2 : 1;
  return { score, stars };
}

/**
 * Deterministic wind-speed calculation for a cup rotor connected to an anemometer tower.
 */
export function calculateWindSystem({
  rotorAngle = 0,
  windDirection = 0,
  windStrength = 1,
  valveOpening = 1,
  windResistance = 0.15,
}) {
  const diffDeg = ((rotorAngle - windDirection + 540) % 360) - 180;
  const alignment = Math.max(0, Math.cos((diffDeg * Math.PI) / 180));
  const safeResistance = clamp(windResistance, 0, 0.9);
  const safeValve = clamp(valveOpening, 0, 1);
  const safeStrength = Math.max(0, windStrength);

  const windRatio = clamp(safeStrength * alignment * safeValve * (1 - safeResistance), 0, 1);
  const windPercent = Math.round(windRatio * 100);
  return { alignment, windRatio, windPercent };
}

export const rectIntersects = (a, b) =>
  a.x < b.x + b.w &&
  a.x + a.w > b.x &&
  a.y < b.y + b.h &&
  a.y + a.h > b.y;

export const circleIntersectsRect = (cx, cy, r, rect) => {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
};

/**
 * Distance from a point to a line segment (used for spinning anemometer arms).
 */
export const pointToSegmentDistance = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
};

export class PhysicsEngine {
  constructor(config = {}) {
    this.gravity = config.gravity ?? 1280;
    this.maxFallSpeed = config.maxFallSpeed ?? 780;
    this.maxHorizontalSpeed = config.maxHorizontalSpeed ?? 560;
    this.airDrag = config.airDrag ?? 0.92;
  }

  /**
   * Computes net wind acceleration vector at an entity's center from active WindZones
   * plus global ambient wind.
   */
  sampleWind(entity, windZones = [], ambientWind = { x: 0, y: 0 }) {
    let wx = ambientWind.x || 0;
    let wy = ambientWind.y || 0;

    for (const zone of windZones) {
      if (zone.active && rectIntersects(entity, zone)) {
        wx += zone.forceX;
        wy += zone.forceY;
      }
    }

    return { x: wx, y: wy };
  }

  /**
   * Integrates velocity and resolves axis-separated AABB collisions against solid platforms.
   */
  integrateAndCollide(body, dt, platforms, windVector = { x: 0, y: 0 }) {
    if (body.standingPlatform && body.standingPlatform.solid) {
      body.x += body.standingPlatform.dx || 0;
      body.y += body.standingPlatform.dy || 0;
    }

    if (!body.isDashing) {
      body.vy += (this.gravity + windVector.y) * dt;
      body.vx += windVector.x * dt;
    }

    body.vx = clamp(body.vx, -this.maxHorizontalSpeed, this.maxHorizontalSpeed);
    body.vy = clamp(body.vy, -this.maxFallSpeed, this.maxFallSpeed);

    // Horizontal step
    body.x += body.vx * dt;
    for (const plat of platforms) {
      if (!plat.solid) continue;
      if (rectIntersects(body, plat)) {
        if (body.vx > 0) {
          body.x = plat.x - body.w;
          body.vx = 0;
        } else if (body.vx < 0) {
          body.x = plat.x + plat.w;
          body.vx = 0;
        }
      }
    }

    // Vertical step
    body.y += body.vy * dt;
    body.onGround = false;
    body.standingPlatform = null;
    body.surfaceFriction = 1;

    for (const plat of platforms) {
      if (!plat.solid) continue;
      if (rectIntersects(body, plat)) {
        if (body.vy >= 0) {
          body.y = plat.y - body.h;
          body.vy = 0;
          body.onGround = true;
          body.standingPlatform = plat;
          body.surfaceFriction = plat.friction ?? 1;
          if (typeof plat.onStepped === 'function') {
            plat.onStepped(dt);
          }
        } else if (body.vy < 0) {
          body.y = plat.y + plat.h;
          body.vy = 0;
        }
      }
    }
  }
}
