import {
  AnemometerTower,
  BeaconGoal,
  CryoCore,
  CryoSpike,
  CryoSwitch,
  CupRotor,
  EMPPulse,
  FrostValve,
  Platform,
  RotatingAnemometer,
  WindZone,
} from './obstacles.js';

export const LEVEL_DEFINITIONS = [
  {
    name: 'Sector 01: Calibration Drift',
    width: 1680,
    height: 540,
    spawn: { x: 60, y: 420 },
    ambientWind: { x: 25, y: 0 },
    platforms: [
      { x: 0, y: 480, w: 360, h: 60, kind: 'solid' },
      { x: 430, y: 430, w: 210, h: 24, kind: 'solid' },
      { x: 710, y: 360, w: 180, h: 24, kind: 'ice' },
      { x: 960, y: 270, w: 200, h: 24, kind: 'solid' },
      { x: 1240, y: 360, w: 160, h: 24, kind: 'ice' },
      { x: 1440, y: 420, w: 240, h: 120, kind: 'solid' },
    ],
    windZones: [
      { x: 650, y: 200, w: 110, h: 280, forceX: 40, forceY: -1750, controlledBy: { type: 'rotor', index: 0 } },
      { x: 1170, y: 170, w: 110, h: 260, forceX: 160, forceY: -1500, controlledBy: { type: 'valve', index: 0 } },
    ],
    rotors: [
      { id: 'r1a', label: 'ROTOR-1', x: 225, y: 446, rotorAngle: 255, windDirection: 180, windStrength: 1.15, windResistance: 0.15 },
      { id: 'r1b', label: 'ROTOR-2', x: 1085, y: 236, rotorAngle: 80, windDirection: 0, windStrength: 1.18, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v1a', label: 'VALVE-1', x: 590, y: 408, openness: 0.85 },
      { id: 'v1b', label: 'VALVE-2', x: 1030, y: 248, openness: 0.85 },
    ],
    towers: [
      { id: 't1a', label: 'TOWER-1', x: 292, y: 388, rotorIndex: 0, valveIndex: 0, targetMin: 60, targetMax: 82 },
      { id: 't1b', label: 'TOWER-2', x: 1116, y: 178, rotorIndex: 1, valveIndex: 1, targetMin: 60, targetMax: 82 },
    ],
    switches: [
      { id: 's1', label: 'AUX-SW', x: 970, y: 236, active: false },
    ],
    spikes: [
      { x: 520, y: 410, w: 42, h: 20, orientation: 'up' },
    ],
    anemometers: [],
    emps: [],
    cores: [
      { x: 525, y: 365 },
      { x: 705, y: 230 },
      { x: 1060, y: 225 },
      { x: 1320, y: 315 },
    ],
    goal: { x: 1550, y: 346 },
  },
  {
    name: 'Sector 02: Glacial Shear',
    width: 1920,
    height: 540,
    spawn: { x: 55, y: 410 },
    ambientWind: { x: -45, y: 0 },
    platforms: [
      { x: 0, y: 470, w: 280, h: 70, kind: 'solid' },
      { x: 350, y: 420, w: 200, h: 22, kind: 'ice' },
      { x: 620, y: 350, w: 160, h: 22, kind: 'crumble' },
      { x: 860, y: 300, w: 220, h: 22, kind: 'ice' },
      { x: 1160, y: 390, w: 180, h: 22, kind: 'solid' },
      { x: 1410, y: 290, w: 170, h: 22, kind: 'crumble' },
      { x: 1660, y: 360, w: 260, h: 180, kind: 'solid' },
    ],
    windZones: [
      { x: 560, y: 160, w: 110, h: 320, forceX: 220, forceY: -1650, controlledBy: { type: 'rotor', index: 0 } },
      { x: 1330, y: 150, w: 120, h: 300, forceX: 120, forceY: -1820, controlledBy: { type: 'valve', index: 0 } },
    ],
    rotors: [
      { id: 'r2a', label: 'ROTOR-1', x: 175, y: 436, rotorAngle: 235, windDirection: 160, windStrength: 1.14, windResistance: 0.15 },
      { id: 'r2b', label: 'ROTOR-2', x: 1190, y: 356, rotorAngle: 120, windDirection: 45, windStrength: 1.15, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v2a', label: 'VALVE-1', x: 380, y: 398, openness: 0.85 },
      { id: 'v2b', label: 'VALVE-2', x: 1295, y: 368, openness: 0.85 },
    ],
    towers: [
      { id: 't2a', label: 'TOWER-1', x: 230, y: 378, rotorIndex: 0, valveIndex: 0, targetMin: 60, targetMax: 82 },
      { id: 't2b', label: 'TOWER-2', x: 1695, y: 268, rotorIndex: 1, valveIndex: 1, targetMin: 58, targetMax: 80 },
    ],
    switches: [],
    spikes: [
      { x: 430, y: 400, w: 42, h: 20, orientation: 'up' },
      { x: 950, y: 280, w: 42, h: 20, orientation: 'up' },
      { x: 1230, y: 370, w: 42, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 1100, y: 220, radius: 52, armCount: 3, angularSpeed: 1.9 },
    ],
    emps: [],
    cores: [
      { x: 450, y: 355 },
      { x: 700, y: 305 },
      { x: 970, y: 230 },
      { x: 1495, y: 245 },
    ],
    goal: { x: 1790, y: 286 },
  },
  {
    name: 'Sector 03: Turbine Vortex',
    width: 2100,
    height: 560,
    spawn: { x: 55, y: 420 },
    ambientWind: { x: 55, y: 0 },
    platforms: [
      { x: 0, y: 490, w: 260, h: 70, kind: 'solid' },
      { x: 330, y: 430, w: 160, h: 22, kind: 'solid' },
      { x: 560, y: 350, w: 150, h: 22, kind: 'crumble' },
      { x: 780, y: 260, w: 180, h: 22, kind: 'ice' },
      { x: 1060, y: 340, w: 170, h: 22, kind: 'solid' },
      { x: 1320, y: 250, w: 170, h: 22, kind: 'ice' },
      { x: 1570, y: 340, w: 150, h: 22, kind: 'crumble' },
      { x: 1810, y: 380, w: 290, h: 180, kind: 'solid' },
    ],
    windZones: [
      { x: 480, y: 150, w: 100, h: 350, forceX: 80, forceY: -1800, pulsing: true, period: 3.4, controlledBy: { type: 'rotor', index: 0 } },
      { x: 980, y: 120, w: 110, h: 360, forceX: 210, forceY: -1550 },
      { x: 1500, y: 140, w: 100, h: 340, forceX: 160, forceY: -1760, pulsing: true, period: 3.0, controlledBy: { type: 'valve', index: 0 } },
    ],
    rotors: [
      { id: 'r3a', label: 'ROTOR-1', x: 160, y: 456, rotorAngle: 100, windDirection: 20, windStrength: 1.16, windResistance: 0.15 },
      { id: 'r3b', label: 'ROTOR-2', x: 1365, y: 216, rotorAngle: 240, windDirection: 315, windStrength: 1.14, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v3a', label: 'VALVE-1', x: 355, y: 408, openness: 0.85 },
      { id: 'v3b', label: 'VALVE-2', x: 1445, y: 228, openness: 0.85 },
    ],
    towers: [
      { id: 't3a', label: 'TOWER-1', x: 210, y: 398, rotorIndex: 0, valveIndex: 0, targetMin: 58, targetMax: 80 },
      { id: 't3b', label: 'TOWER-2', x: 1855, y: 288, rotorIndex: 1, valveIndex: 1, targetMin: 60, targetMax: 82 },
    ],
    switches: [
      { id: 's3', label: 'EMP-OFF', x: 1085, y: 306, active: false, targetEmpIndex: 0 },
    ],
    spikes: [
      { x: 390, y: 410, w: 42, h: 20, orientation: 'up' },
      { x: 1120, y: 320, w: 42, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 720, y: 185, radius: 54, armCount: 3, angularSpeed: 2.2 },
      { x: 1265, y: 190, radius: 56, armCount: 4, angularSpeed: -2.0 },
      { x: 1745, y: 255, radius: 50, armCount: 3, angularSpeed: 2.5 },
    ],
    emps: [
      { x: 1145, y: 290, maxRadius: 82, period: 3.4, phase: 0.4 },
    ],
    cores: [
      { x: 410, y: 360 },
      { x: 635, y: 305 },
      { x: 870, y: 215 },
      { x: 1405, y: 205 },
      { x: 1645, y: 295 },
    ],
    goal: { x: 1960, y: 306 },
  },
  {
    name: 'Sector 04: Sub-Zero Squall',
    width: 2240,
    height: 580,
    spawn: { x: 50, y: 430 },
    ambientWind: { x: -75, y: 0 },
    platforms: [
      { x: 0, y: 500, w: 250, h: 80, kind: 'solid' },
      { x: 320, y: 440, w: 140, h: 22, kind: 'crumble' },
      { x: 540, y: 370, w: 160, h: 22, kind: 'ice' },
      { x: 790, y: 440, w: 170, h: 22, kind: 'solid' },
      { x: 1040, y: 320, w: 150, h: 22, kind: 'crumble' },
      { x: 1270, y: 240, w: 180, h: 22, kind: 'ice' },
      { x: 1540, y: 330, w: 160, h: 22, kind: 'crumble' },
      { x: 1780, y: 410, w: 140, h: 22, kind: 'ice' },
      { x: 1990, y: 360, w: 250, h: 220, kind: 'solid' },
    ],
    windZones: [
      { x: 455, y: 170, w: 100, h: 350, forceX: 250, forceY: -1750, controlledBy: { type: 'rotor', index: 0 } },
      { x: 960, y: 140, w: 110, h: 380, forceX: 190, forceY: -1880, pulsing: true, period: 3.1 },
      { x: 1700, y: 150, w: 110, h: 360, forceX: 260, forceY: -1800, controlledBy: { type: 'valve', index: 0 } },
    ],
    rotors: [
      { id: 'r4a', label: 'ROTOR-1', x: 150, y: 466, rotorAngle: 115, windDirection: 200, windStrength: 1.18, windResistance: 0.16 },
      { id: 'r4b', label: 'ROTOR-2', x: 910, y: 406, rotorAngle: 170, windDirection: 90, windStrength: 1.12, windResistance: 0.15 },
      { id: 'r4c', label: 'ROTOR-3', x: 1390, y: 206, rotorAngle: 130, windDirection: 45, windStrength: 1.15, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v4a', label: 'VALVE-1', x: 565, y: 348, openness: 0.85 },
      { id: 'v4b', label: 'VALVE-2', x: 1810, y: 388, openness: 0.85 },
      { id: 'v4c', label: 'VALVE-3', x: 1300, y: 218, openness: 0.85 },
    ],
    towers: [
      { id: 't4a', label: 'TOWER-1', x: 200, y: 408, rotorIndex: 0, valveIndex: 0, targetMin: 58, targetMax: 82 },
      { id: 't4b', label: 'TOWER-2', x: 920, y: 348, rotorIndex: 1, valveIndex: 1, targetMin: 60, targetMax: 82 },
      { id: 't4c', label: 'TOWER-3', x: 2015, y: 268, rotorIndex: 2, valveIndex: 2, targetMin: 55, targetMax: 78 },
    ],
    switches: [
      { id: 's4', label: 'EMP-OFF', x: 815, y: 406, active: false, targetEmpIndex: 0 },
    ],
    spikes: [
      { x: 600, y: 350, w: 42, h: 20, orientation: 'up' },
      { x: 855, y: 420, w: 42, h: 20, orientation: 'up' },
      { x: 1340, y: 220, w: 42, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 740, y: 270, radius: 55, armCount: 4, angularSpeed: 2.3 },
      { x: 1210, y: 165, radius: 52, armCount: 3, angularSpeed: -2.6 },
      { x: 1680, y: 245, radius: 55, armCount: 4, angularSpeed: 2.2 },
    ],
    emps: [
      { x: 875, y: 390, maxRadius: 84, period: 3.1, phase: 1.1 },
      { x: 1620, y: 295, maxRadius: 86, period: 3.3, phase: 0.2 },
    ],
    cores: [
      { x: 390, y: 395 },
      { x: 620, y: 300 },
      { x: 875, y: 375 },
      { x: 1360, y: 170 },
      { x: 1850, y: 360 },
    ],
    goal: { x: 2110, y: 286 },
  },
  {
    name: 'Sector 05: Eye of the Cryo-Storm',
    width: 2440,
    height: 600,
    spawn: { x: 55, y: 450 },
    ambientWind: { x: 95, y: 0 },
    platforms: [
      { x: 0, y: 520, w: 240, h: 80, kind: 'solid' },
      { x: 310, y: 450, w: 140, h: 22, kind: 'ice' },
      { x: 530, y: 370, w: 130, h: 22, kind: 'crumble' },
      { x: 740, y: 280, w: 160, h: 22, kind: 'ice' },
      { x: 990, y: 360, w: 140, h: 22, kind: 'crumble' },
      { x: 1220, y: 260, w: 170, h: 22, kind: 'solid' },
      { x: 1480, y: 190, w: 150, h: 22, kind: 'crumble' },
      { x: 1710, y: 310, w: 170, h: 22, kind: 'ice' },
      { x: 1960, y: 400, w: 140, h: 22, kind: 'crumble' },
      { x: 2180, y: 350, w: 260, h: 250, kind: 'solid' },
    ],
    windZones: [
      { x: 445, y: 170, w: 100, h: 360, forceX: 120, forceY: -1820, pulsing: true, period: 2.9, controlledBy: { type: 'rotor', index: 0 } },
      { x: 910, y: 150, w: 100, h: 360, forceX: -220, forceY: -1760, controlledBy: { type: 'valve', index: 0 } },
      { x: 1395, y: 90, w: 105, h: 350, forceX: 160, forceY: -1880 },
      { x: 1890, y: 140, w: 110, h: 380, forceX: 240, forceY: -1850, pulsing: true, period: 2.8 },
    ],
    rotors: [
      { id: 'r5a', label: 'ROTOR-1', x: 150, y: 486, rotorAngle: 80, windDirection: 350, windStrength: 1.2, windResistance: 0.18 },
      { id: 'r5b', label: 'ROTOR-2', x: 770, y: 246, rotorAngle: 45, windDirection: 135, windStrength: 1.16, windResistance: 0.16 },
      { id: 'r5c', label: 'ROTOR-3', x: 1345, y: 226, rotorAngle: 190, windDirection: 270, windStrength: 1.14, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v5a', label: 'VALVE-1', x: 335, y: 428, openness: 0.85 },
      { id: 'v5b', label: 'VALVE-2', x: 855, y: 258, openness: 0.85 },
      { id: 'v5c', label: 'VALVE-3', x: 1845, y: 288, openness: 0.85 },
    ],
    towers: [
      { id: 't5a', label: 'TOWER-1', x: 194, y: 428, rotorIndex: 0, valveIndex: 0, targetMin: 58, targetMax: 82 },
      { id: 't5b', label: 'TOWER-2', x: 1735, y: 218, rotorIndex: 1, valveIndex: 1, targetMin: 55, targetMax: 80 },
      { id: 't5c', label: 'TOWER-3', x: 2205, y: 258, rotorIndex: 2, valveIndex: 2, targetMin: 60, targetMax: 84 },
    ],
    switches: [
      { id: 's5', label: 'EMP-OFF', x: 1245, y: 226, active: false, targetEmpIndex: 0 },
    ],
    spikes: [
      { x: 360, y: 430, w: 42, h: 20, orientation: 'up' },
      { x: 800, y: 260, w: 42, h: 20, orientation: 'up' },
      { x: 1285, y: 240, w: 42, h: 20, orientation: 'up' },
      { x: 1775, y: 290, w: 42, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 680, y: 210, radius: 52, armCount: 4, angularSpeed: 2.5 },
      { x: 1160, y: 195, radius: 56, armCount: 4, angularSpeed: -2.6 },
      { x: 1645, y: 240, radius: 56, armCount: 4, angularSpeed: 2.8 },
      { x: 2110, y: 260, radius: 50, armCount: 3, angularSpeed: -2.9 },
    ],
    emps: [
      { x: 1305, y: 220, maxRadius: 88, period: 3.0, phase: 0.7 },
      { x: 1795, y: 265, maxRadius: 88, period: 2.9, phase: 1.5 },
    ],
    cores: [
      { x: 380, y: 380 },
      { x: 595, y: 325 },
      { x: 820, y: 210 },
      { x: 1305, y: 190 },
      { x: 1555, y: 145 },
      { x: 2030, y: 350 },
    ],
    goal: { x: 2300, y: 276 },
  },
];

export class Level {
  constructor(def, index) {
    this.index = index;
    this.name = def.name;
    this.width = def.width;
    this.height = def.height;
    this.spawn = { ...def.spawn };
    this.ambientWind = { ...def.ambientWind };

    this.platforms = def.platforms.map((p) => new Platform(p));
    this.windZones = def.windZones.map((w) => new WindZone(w));
    this.spikes = def.spikes.map((s) => new CryoSpike(s));
    this.anemometers = def.anemometers.map((a) => new RotatingAnemometer(a));
    this.emps = (def.emps || []).map((e) => new EMPPulse(e));
    this.rotors = (def.rotors || []).map((r) => new CupRotor(r));
    this.valves = (def.valves || []).map((v) => new FrostValve(v));
    this.towers = (def.towers || []).map((t) => new AnemometerTower(t));
    this.switches = (def.switches || []).map((s) => new CryoSwitch(s));
    this.cores = def.cores.map((c) => new CryoCore(c));
    this.goal = new BeaconGoal(def.goal);
  }

  get interactables() {
    return [...this.rotors, ...this.valves, ...this.switches];
  }

  get collectedCores() {
    return this.cores.filter((c) => c.collected).length;
  }

  get totalCores() {
    return this.cores.length;
  }

  get balancedTowers() {
    return this.towers.filter((t) => t.isBalanced).length;
  }

  get totalTowers() {
    return this.towers.length;
  }

  get areTowersBalanced() {
    return this.towers.length === 0 || this.balancedTowers >= this.totalTowers;
  }

  get averageWindPercent() {
    if (this.towers.length === 0) return 0;
    const sum = this.towers.reduce((acc, t) => acc + t.windPercent, 0);
    return Math.round(sum / this.towers.length);
  }

  get isBeaconUnlocked() {
    return this.collectedCores >= this.totalCores && this.areTowersBalanced;
  }

  update(dt) {
    for (const r of this.rotors) r.update(dt);
    for (const v of this.valves) v.update(dt);
    for (const t of this.towers) {
      const rotor = this.rotors[t.rotorIndex] || null;
      const valve = t.valveIndex !== null ? this.valves[t.valveIndex] || null : null;
      t.update(dt, rotor, valve);
    }
    for (const s of this.switches) {
      s.update(dt);
      if (s.targetEmpIndex !== null && this.emps[s.targetEmpIndex]) {
        this.emps[s.targetEmpIndex].disabled = s.active;
      }
    }

    for (const wz of this.windZones) {
      if (wz.controlledBy) {
        const { type, index } = wz.controlledBy;
        if (type === 'rotor' && this.rotors[index]) {
          wz.powerScale = Math.max(0.55, this.rotors[index].currentWindRatio);
        } else if (type === 'valve' && this.valves[index]) {
          wz.powerScale = Math.max(0.45, this.valves[index].openness);
        } else if (type === 'switch' && this.switches[index]) {
          wz.powerScale = this.switches[index].active ? 1 : 0;
        }
      }
      wz.update(dt);
    }

    for (const plat of this.platforms) plat.update(dt);
    for (const anem of this.anemometers) anem.update(dt);
    for (const emp of this.emps) emp.update(dt);
    for (const core of this.cores) core.update(dt);
    this.goal.update(dt, this.isBeaconUnlocked);
  }

  draw(ctx, interactionState = {}) {
    const { nearest = null, hovered = null, engaged = null } = interactionState;
    for (const wz of this.windZones) wz.draw(ctx);
    for (const t of this.towers) {
      const valve = t.valveIndex !== null ? this.valves[t.valveIndex] : null;
      t.drawConduit(ctx, this.rotors[t.rotorIndex], valve);
    }
    for (const plat of this.platforms) plat.draw(ctx);
    for (const t of this.towers) t.draw(ctx);
    for (const spike of this.spikes) spike.draw(ctx);
    for (const item of this.interactables) {
      item.draw(ctx, {
        isNear: item === nearest,
        isHovered: item === hovered,
        isEngaged: item === engaged,
      });
    }
    for (const anem of this.anemometers) anem.draw(ctx);
    for (const emp of this.emps) emp.draw(ctx);
    for (const core of this.cores) core.draw(ctx);
    this.goal.draw(
      ctx,
      this.isBeaconUnlocked,
      this.collectedCores,
      this.totalCores,
      this.balancedTowers,
      this.totalTowers
    );
  }
}

export function createLevel(index) {
  const safeIndex = Math.max(0, Math.min(LEVEL_DEFINITIONS.length - 1, index));
  return new Level(LEVEL_DEFINITIONS[safeIndex], safeIndex);
}
