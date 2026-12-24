const DEFAULT_GRID_LAYOUT = [
  [8, 5, 10, 12, 'EXIT'],
  [3, 4, 10, 6, 8],
  [2, 5, 7, 9, 4],
  [7, 4, 8, 2, 15],
  ['START', 2, 7, 11, 6],
];

const TUTORIAL_STAGE_META = {
  1: {
    ruleId: 'even',
    headline: 'STAGE 1: EVEN NUMBERS',
    explanation: 'Step only on EVEN numbers (2, 4, 6, 8, 10, 12). Follow the yellow arrow to Checkpoint 2.',
    target: { r: 3, c: 1 },
  },
  2: {
    ruleId: 'odd',
    headline: 'STAGE 2: ODD NUMBERS',
    explanation: 'New rule! Step on ODD numbers (1, 3, 5, 7, 9, 11). Follow the arrow to Checkpoint 3.',
    target: { r: 2, c: 3 },
  },
  3: {
    ruleId: 'mult3',
    headline: 'STAGE 3: MULTIPLES OF 3',
    explanation: 'Final rule! Step on MULTIPLES OF 3 (3, 6, 9, 12, 15) to reach EXIT at top-right!',
    target: { r: 0, c: 4 },
  },
};

const LEVEL_DEFINITIONS = [
  {
    id: 1,
    name: 'Basic Wind Control',
    difficulty: 'Easy',
    environmentLabel: 'CALIBRATION TRAINING ROOM',
    description: 'Calibrate both anemometer towers using cup rotors and frost valves in a calm training bay.',
    objectiveText: 'Balance all 2 towers and hold stability for 3.0s.',
    isTrainingRoom: true,
    requiredHoldSeconds: 3.0,
    width: 960,
    height: 540,
    spawn: { x: 55, y: 410 },
    ambientWind: { x: 15, y: 0 },
    initialRuleId: 'even',
    requiredCores: 0,
    checkpoints: [],
    platforms: [
      { x: 0, y: 470, w: 960, h: 70, kind: 'solid' },
      { x: 520, y: 340, w: 380, h: 22, kind: 'solid' },
    ],
    windZones: [
      { x: 420, y: 210, w: 95, h: 260, forceX: 25, forceY: -1650 },
    ],
    rotors: [
      { id: 'r1', label: 'ROTOR-1', x: 155, y: 436, rotorAngle: 250, windDirection: 180, windStrength: 1.15, windResistance: 0.15 },
      { id: 'r2', label: 'ROTOR-2', x: 585, y: 306, rotorAngle: 85, windDirection: 0, windStrength: 1.16, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v1', label: 'VALVE-1', x: 245, y: 448, openness: 0.45 },
      { id: 'v2', label: 'VALVE-2', x: 675, y: 318, openness: 0.50 },
    ],
    towers: [
      { id: 't1', label: 'TOWER-1', x: 330, y: 378, rotorIndex: 0, valveIndex: 0, targetMin: 60, targetMax: 82 },
      { id: 't2', label: 'TOWER-2', x: 775, y: 248, rotorIndex: 1, valveIndex: 1, targetMin: 60, targetMax: 82 },
    ],
    switches: [],
    spikes: [],
    anemometers: [],
    emps: [],
    cores: [],
    goal: null,
  },
  {
    id: 2,
    name: 'Frost Fracture Challenge',
    difficulty: 'Medium',
    environmentLabel: 'CRYOGENIC STORAGE VAULT',
    description: 'Navigate crumbling ice ledges, disable EMP shields, and stabilize three wind towers.',
    objectiveText: 'Balance all 3 towers and hold stability for 5.0s.',
    hasHoldObjective: true,
    requiredHoldSeconds: 5.0,
    width: 1760,
    height: 540,
    spawn: { x: 52, y: 410 },
    ambientWind: { x: -28, y: 0 },
    initialRuleId: 'even',
    requiredCores: 0,
    checkpoints: [],
    platforms: [
      { x: 0, y: 470, w: 360, h: 70, kind: 'solid' },
      { x: 455, y: 425, w: 120, h: 20, kind: 'crumble', moveRangeX: 55, moveRangeY: 0, moveSpeed: 1.5, movePhase: 0 },
      { x: 680, y: 390, w: 280, h: 24, kind: 'ice' },
      { x: 820, y: 252, w: 120, h: 18, kind: 'crumble', moveRangeX: 110, moveRangeY: 14, moveSpeed: 1.85, movePhase: 0.7 },
      { x: 1055, y: 335, w: 118, h: 20, kind: 'crumble', moveRangeX: 48, moveRangeY: 26, moveSpeed: 1.65, movePhase: 1.4 },
      { x: 1280, y: 310, w: 480, h: 230, kind: 'solid' },
    ],
    windZones: [
      { x: 580, y: 220, w: 80, h: 250, forceX: 25, forceY: -1350 },
      { x: 1190, y: 170, w: 85, h: 270, forceX: 35, forceY: -1350 },
    ],
    rotors: [
      { id: 'r2a', label: 'ROTOR-1', x: 145, y: 436, rotorAngle: 255, windDirection: 175, windStrength: 1.15, windResistance: 0.15 },
      { id: 'r2b', label: 'ROTOR-2', x: 775, y: 356, rotorAngle: 95, windDirection: 15, windStrength: 1.16, windResistance: 0.16 },
      { id: 'r2c', label: 'ROTOR-3', x: 1415, y: 276, rotorAngle: 140, windDirection: 230, windStrength: 1.14, windResistance: 0.14 },
    ],
    valves: [
      { id: 'v2a', label: 'VALVE-1', x: 225, y: 448, openness: 0.42 },
      { id: 'v2b', label: 'VALVE-2', x: 845, y: 368, openness: 0.38 },
      { id: 'v2c', label: 'VALVE-3', x: 1505, y: 288, openness: 0.35 },
    ],
    towers: [
      { id: 't2a', label: 'TOWER-1', x: 298, y: 378, rotorIndex: 0, valveIndex: 0, targetMin: 60, targetMax: 82 },
      { id: 't2b', label: 'TOWER-2', x: 908, y: 298, rotorIndex: 1, valveIndex: 1, targetMin: 58, targetMax: 80 },
      { id: 't2c', label: 'TOWER-3', x: 1610, y: 218, rotorIndex: 2, valveIndex: 2, targetMin: 60, targetMax: 82 },
    ],
    switches: [
      { id: 's2a', label: 'SHIELD-1', x: 705, y: 356, active: false, targetEmpIndex: 0 },
      { id: 's2b', label: 'SHIELD-2', x: 1320, y: 276, active: false, targetEmpIndex: 1 },
    ],
    spikes: [],
    anemometers: [
      { x: 640, y: 215, radius: 44, armCount: 3, angularSpeed: 1.8 },
      { x: 1215, y: 185, radius: 46, armCount: 3, angularSpeed: -2.0 },
    ],
    emps: [
      { x: 640, y: 315, maxRadius: 115, period: 5.2, phase: 1.2, warningDuration: 1.0 },
      { x: 1245, y: 245, maxRadius: 120, period: 5.8, phase: 3.1, warningDuration: 1.0 },
    ],
    rechargePoints: [
      { id: 'rc2a', label: 'RECHARGE-1', x: 745, y: 366, amount: 28, cooldown: 16 },
      { id: 'rc2b', label: 'RECHARGE-2', x: 1368, y: 286, amount: 28, cooldown: 16 },
    ],
    cores: [],
    goal: null,
  },
  {
    id: 3,
    name: 'The Frozen Wind Tunnel',
    difficulty: 'Medium-Hard',
    environmentLabel: 'UNDERGROUND WIND TUNNEL',
    description: 'Master shifting updrafts, rotating vents, and bypass valves before energy runs out.',
    objectiveText: 'Keep all 4 towers balanced simultaneously within the energy limit.',
    backdropTheme: 'underground_tunnel',
    hasSimultaneousObjective: true,
    hasEnergyLimit: true,
<<<<<<< HEAD
    energyMaxSeconds: 180,
    timeLimitSeconds: 180,
=======
    energyMaxSeconds: 135,
    leakDrainRate: 0.35,
    startHint: 'Close BYPASS-A and BYPASS-B to stop the energy leak.',
>>>>>>> 0324080 ( correcting  enery level)
    width: 2120,
    height: 560,
    spawn: { x: 52, y: 420 },
    ambientWind: { x: 25, y: 0 },
    initialRuleId: 'even',
    requiredCores: 0,
    checkpoints: [],
    platforms: [
      { x: 0, y: 480, w: 420, h: 80, kind: 'solid' },
      { x: 460, y: 410, w: 120, h: 20, kind: 'solid' },
      { x: 640, y: 430, w: 460, h: 24, kind: 'ice' },
      { x: 720, y: 295, w: 280, h: 20, kind: 'solid' },
      { x: 1150, y: 365, w: 140, h: 22, kind: 'solid' },
      { x: 1360, y: 400, w: 340, h: 24, kind: 'solid' },
      { x: 1740, y: 320, w: 380, h: 240, kind: 'solid' },
    ],
    windZones: [
      {
        x: 430,
        y: 175,
        w: 175,
        h: 295,
        forceX: 190,
        forceY: -1480,
        altForceX: -165,
        altForceY: -1480,
        shiftPeriod: 4.8,
        shiftPhase: 0,
      },
      {
        x: 1120,
        y: 155,
        w: 210,
        h: 270,
        forceX: 230,
        forceY: -1350,
        altForceX: -190,
        altForceY: -1580,
        shiftPeriod: 5.2,
        shiftPhase: 1.6,
      },
      {
        x: 1685,
        y: 145,
        w: 110,
        h: 240,
        forceX: 185,
        forceY: -1480,
        altForceX: -120,
        altForceY: -1620,
        shiftPeriod: 4.4,
        shiftPhase: 0.9,
      },
    ],
    windVents: [
      { id: 'rv1', label: 'VENT-1', x: 85, y: 385, baseAngle: 42, sweepDeg: 14, sweepSpeed: 1.15, phase: 0, rotorIndex: 0 },
      { id: 'rv2', label: 'VENT-2', x: 735, y: 340, baseAngle: 45, sweepDeg: 14, sweepSpeed: 1.25, phase: 1.1, rotorIndex: 1 },
      { id: 'rv3', label: 'VENT-3', x: 1430, y: 310, baseAngle: 42, sweepDeg: 14, sweepSpeed: 1.1, phase: 2.0, rotorIndex: 2 },
      { id: 'rv4', label: 'VENT-4', x: 1760, y: 225, baseAngle: 48, sweepDeg: 14, sweepSpeed: 1.3, phase: 0.5, rotorIndex: 3 },
    ],
    windBarriers: [
      { id: 'wb1', label: 'BARRIER-1', x: 612, y: 345, w: 22, h: 72, moveRangeX: 0, moveRangeY: 44, moveSpeed: 1.4, movePhase: 0 },
      { id: 'wb2', label: 'BARRIER-2', x: 855, y: 218, w: 24, h: 72, moveRangeX: 90, moveRangeY: 0, moveSpeed: 1.35, movePhase: 1.2 },
      { id: 'wb3', label: 'BARRIER-3', x: 1712, y: 232, w: 22, h: 74, moveRangeX: 0, moveRangeY: 58, moveSpeed: 1.5, movePhase: 2.3 },
    ],
    windPathways: [
      {
        id: 'wp1',
        label: 'PATH-1',
        points: [
          { x: 145, y: 464 },
          { x: 240, y: 470 },
          { x: 359, y: 466 },
        ],
        bleedPoints: [
          { x: 359, y: 466 },
          { x: 525, y: 466 },
          { x: 700, y: 420 },
          { x: 700, y: 472 },
        ],
        rotorIndex: 0,
        feedValveIndex: 0,
        bleedValveIndices: [4],
        towerIndex: 0,
        barrierIndex: null,
      },
      {
        id: 'wp2',
        label: 'PATH-2',
        points: [
          { x: 359, y: 390 },
          { x: 615, y: 365 },
          { x: 800, y: 414 },
          { x: 895, y: 420 },
          { x: 1019, y: 416 },
        ],
        bleedPoints: [
          { x: 800, y: 414 },
          { x: 700, y: 420 },
          { x: 700, y: 472 },
        ],
        rotorIndex: 1,
        feedValveIndex: 1,
        bleedValveIndices: [4],
        towerIndex: 1,
        barrierIndex: 0,
      },
      {
        id: 'wp3',
        label: 'PATH-3',
        points: [
          { x: 1495, y: 384 },
          { x: 1575, y: 390 },
          { x: 1664, y: 386 },
        ],
        bleedPoints: [
          { x: 1495, y: 384 },
          { x: 1410, y: 390 },
          { x: 1410, y: 448 },
        ],
        rotorIndex: 2,
        feedValveIndex: 2,
        bleedValveIndices: [5],
        towerIndex: 2,
        barrierIndex: null,
      },
      {
        id: 'wp4',
        label: 'PATH-4',
        points: [
          { x: 1664, y: 312 },
          { x: 1740, y: 312 },
          { x: 1810, y: 304 },
          { x: 1905, y: 310 },
          { x: 2029, y: 306 },
        ],
        bleedPoints: [],
        rotorIndex: 3,
        feedValveIndex: 3,
        bleedValveIndices: [5],
        towerIndex: 3,
        barrierIndex: 2,
      },
    ],
    rotors: [
      { id: 'r3a', label: 'ROTOR-1', x: 145, y: 446, rotorAngle: 120, windDirection: 222, windStrength: 1.02, windResistance: 0.15 },
      { id: 'r3b', label: 'ROTOR-2', x: 800, y: 396, rotorAngle: 105, windDirection: 225, windStrength: 1.02, windResistance: 0.15 },
      { id: 'r3c', label: 'ROTOR-3', x: 1495, y: 366, rotorAngle: 20, windDirection: 222, windStrength: 1.02, windResistance: 0.15 },
      { id: 'r3d', label: 'ROTOR-4', x: 1810, y: 286, rotorAngle: 55, windDirection: 228, windStrength: 1.02, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v3a', label: 'VALVE-1', x: 240, y: 458, openness: 0.35 },
      { id: 'v3b', label: 'VALVE-2', x: 895, y: 408, openness: 0.40 },
      { id: 'v3c', label: 'VALVE-3', x: 1575, y: 378, openness: 0.38 },
      { id: 'v3d', label: 'VALVE-4', x: 1905, y: 298, openness: 0.36 },
      { id: 'v3b1', label: 'BYPASS-A', x: 700, y: 408, openness: 0.70 },
      { id: 'v3b2', label: 'BYPASS-B', x: 1410, y: 378, openness: 0.70 },
    ],
    towers: [
      { id: 't3a', label: 'TOWER-1', x: 335, y: 388, rotorIndex: 0, valveIndex: 0, targetMin: 58, targetMax: 84 },
      { id: 't3b', label: 'TOWER-2', x: 995, y: 338, rotorIndex: 1, valveIndex: 1, targetMin: 58, targetMax: 84 },
      { id: 't3c', label: 'TOWER-3', x: 1640, y: 308, rotorIndex: 2, valveIndex: 2, targetMin: 58, targetMax: 84 },
      { id: 't3d', label: 'TOWER-4', x: 2005, y: 228, rotorIndex: 3, valveIndex: 3, targetMin: 58, targetMax: 84 },
    ],
    switches: [],
    spikes: [
      { x: 1195, y: 345, w: 42, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 525, y: 235, radius: 44, armCount: 3, angularSpeed: 2.1 },
      { x: 1245, y: 215, radius: 46, armCount: 4, angularSpeed: -1.9 },
    ],
    emps: [],
    rechargePoints: [
      { id: 'rc3a', label: 'RECHARGE-1', x: 948, y: 406, amount: 28, cooldown: 16 },
      { id: 'rc3b', label: 'RECHARGE-2', x: 1765, y: 296, amount: 28, cooldown: 16 },
    ],
    cores: [],
    goal: null,
  },
  {
    id: 4,
    name: 'EMP Storm Survival',
    difficulty: 'Hard',
    environmentLabel: 'HIGH-SECURITY CRYOGENIC CHAMBER',
    description: 'Survive escalating EMP shockwaves across icy chasms while calibrating five wind towers.',
    objectiveText: 'Balance all 5 towers and hold stability for 5.0s before energy depletes.',
    backdropTheme: 'high_security',
    hasHoldObjective: true,
    requiredHoldSeconds: 5.0,
    hasEnergyLimit: true,
    energyMaxSeconds: 210,
    timeLimitSeconds: 210,
    width: 2440,
    height: 580,
    spawn: { x: 52, y: 440 },
    ambientWind: { x: -45, y: 0 },
    initialRuleId: 'even',
    requiredCores: 0,
    checkpoints: [],
    platforms: [
      { x: 0, y: 500, w: 340, h: 80, kind: 'solid' },
      { x: 430, y: 445, w: 120, h: 20, kind: 'crumble', moveRangeX: 52, moveRangeY: 0, moveSpeed: 1.5, movePhase: 0 },
      { x: 620, y: 405, w: 340, h: 24, kind: 'ice' },
      { x: 1035, y: 355, w: 115, h: 20, kind: 'crumble', moveRangeX: 46, moveRangeY: 22, moveSpeed: 1.65, movePhase: 1.1 },
      { x: 1210, y: 330, w: 340, h: 24, kind: 'solid' },
      { x: 1620, y: 380, w: 115, h: 20, kind: 'crumble', moveRangeX: 48, moveRangeY: 18, moveSpeed: 1.75, movePhase: 2.2 },
      { x: 1790, y: 410, w: 295, h: 24, kind: 'ice' },
      { x: 2095, y: 335, w: 90, h: 18, kind: 'crumble', moveRangeX: 20, moveRangeY: 26, moveSpeed: 1.65, movePhase: 0.6 },
      { x: 2150, y: 290, w: 290, h: 290, kind: 'solid' },
    ],
    windZones: [
      { x: 545, y: 215, w: 80, h: 255, forceX: 35, forceY: -1360 },
      { x: 1140, y: 170, w: 80, h: 250, forceX: 30, forceY: -1360 },
      { x: 2080, y: 150, w: 80, h: 250, forceX: 40, forceY: -1450 },
    ],
    rotors: [
      { id: 'r4a', label: 'ROTOR-1', x: 135, y: 466, rotorAngle: 110, windDirection: 205, windStrength: 1.06, windResistance: 0.15 },
      { id: 'r4b', label: 'ROTOR-2', x: 730, y: 371, rotorAngle: 265, windDirection: 150, windStrength: 1.06, windResistance: 0.15 },
      { id: 'r4c', label: 'ROTOR-3', x: 1320, y: 296, rotorAngle: 20, windDirection: 235, windStrength: 1.05, windResistance: 0.15 },
      { id: 'r4d', label: 'ROTOR-4', x: 1890, y: 376, rotorAngle: 145, windDirection: 315, windStrength: 1.06, windResistance: 0.15 },
      { id: 'r4e', label: 'ROTOR-5', x: 2215, y: 256, rotorAngle: 40, windDirection: 175, windStrength: 1.08, windResistance: 0.15 },
    ],
    valves: [
      { id: 'v4a', label: 'VALVE-1', x: 215, y: 478, openness: 0.35 },
      { id: 'v4b', label: 'VALVE-2', x: 810, y: 383, openness: 0.38 },
      { id: 'v4c', label: 'VALVE-3', x: 1400, y: 308, openness: 0.40 },
      { id: 'v4d', label: 'VALVE-4', x: 1965, y: 388, openness: 0.35 },
      { id: 'v4e', label: 'VALVE-5', x: 2295, y: 268, openness: 0.36 },
    ],
    towers: [
      { id: 't4a', label: 'TOWER-1', x: 282, y: 408, rotorIndex: 0, valveIndex: 0, targetMin: 58, targetMax: 82 },
      { id: 't4b', label: 'TOWER-2', x: 892, y: 313, rotorIndex: 1, valveIndex: 1, targetMin: 58, targetMax: 82 },
      { id: 't4c', label: 'TOWER-3', x: 1480, y: 238, rotorIndex: 2, valveIndex: 2, targetMin: 58, targetMax: 82 },
      { id: 't4d', label: 'TOWER-4', x: 2028, y: 318, rotorIndex: 3, valveIndex: 3, targetMin: 58, targetMax: 82 },
      { id: 't4e', label: 'TOWER-5', x: 2368, y: 198, rotorIndex: 4, valveIndex: 4, targetMin: 58, targetMax: 82 },
    ],
    switches: [
      { id: 's4a', label: 'SHIELD-1', x: 645, y: 371, active: false, targetEmpIndex: 0 },
      { id: 's4b', label: 'SHIELD-2', x: 1235, y: 296, active: false, targetEmpIndex: 1 },
      { id: 's4c', label: 'SHIELD-3', x: 1815, y: 376, active: false, targetEmpIndex: 2 },
    ],
    spikes: [
      { x: 1270, y: 310, w: 34, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 585, y: 220, radius: 46, armCount: 3, angularSpeed: 2.2 },
      { x: 1180, y: 185, radius: 48, armCount: 4, angularSpeed: -2.4, cyclic: true, warningDuration: 1.0 },
      { x: 1715, y: 235, radius: 46, armCount: 3, angularSpeed: 2.3 },
    ],
    emps: [
      {
        x: 750,
        y: 300,
        maxRadius: 122,
        period: 6.8,
        minPeriod: 3.6,
        periodStep: 0.55,
        phase: 1.4,
        warningDuration: 1.35,
        shutdownDuration: 2.6,
        shutdownRadius: 210,
      },
      {
        x: 1365,
        y: 225,
        maxRadius: 128,
        period: 7.2,
        minPeriod: 3.8,
        periodStep: 0.55,
        phase: 3.1,
        warningDuration: 1.35,
        shutdownDuration: 2.6,
        shutdownRadius: 210,
      },
      {
        x: 2095,
        y: 260,
        maxRadius: 132,
        period: 6.6,
        minPeriod: 3.5,
        periodStep: 0.55,
        phase: 0.5,
        warningDuration: 1.35,
        shutdownDuration: 2.6,
        shutdownRadius: 215,
      },
    ],
    rechargePoints: [
      { id: 'rc4a', label: 'RECHARGE-1', x: 690, y: 381, amount: 28, cooldown: 16 },
      { id: 'rc4b', label: 'RECHARGE-2', x: 1360, y: 306, amount: 28, cooldown: 16 },
      { id: 'rc4c', label: 'RECHARGE-3', x: 1855, y: 386, amount: 28, cooldown: 16 },
    ],
    cores: [],
    goal: null,
  },
  {
    id: 5,
    name: 'The Ultimate Cryo Core',
    difficulty: 'Very Hard',
    environmentLabel: 'CENTRAL CRYOGENIC POWER CORE',
    description: 'Conquer extreme wind shear and activate the central cryogenic power core to restore the facility.',
    objectiveText: 'Stabilize all 6 towers and activate the Central Power Core.',
    backdropTheme: 'power_core',
    requiresCoreActivation: true,
    timeLimitSeconds: 240,
    width: 2920,
    height: 580,
    spawn: { x: 52, y: 440 },
    ambientWind: { x: 45, y: 0 },
    initialRuleId: 'prime',
    requiredCores: 0,
    checkpoints: [],
    platforms: [
      { x: 0, y: 500, w: 330, h: 80, kind: 'solid' },
      { x: 380, y: 275, w: 300, h: 22, kind: 'solid' },
      { x: 430, y: 445, w: 175, h: 22, kind: 'crumble', moveRangeX: 60, moveRangeY: 0, moveSpeed: 1.5, movePhase: 0 },
      { x: 715, y: 415, w: 310, h: 24, kind: 'ice' },
      { x: 1038, y: 365, w: 165, h: 22, kind: 'crumble', moveRangeX: 38, moveRangeY: 22, moveSpeed: 1.65, movePhase: 1.2 },
      { x: 1220, y: 320, w: 310, h: 26, kind: 'solid' },
      { x: 1555, y: 365, w: 175, h: 22, kind: 'crumble', moveRangeX: 46, moveRangeY: 0, moveSpeed: 1.7, movePhase: 2.1 },
      { x: 1760, y: 405, w: 325, h: 24, kind: 'ice' },
      { x: 2190, y: 350, w: 320, h: 24, kind: 'solid' },
      { x: 2495, y: 315, w: 160, h: 22, kind: 'crumble', moveRangeX: 34, moveRangeY: 24, moveSpeed: 1.75, movePhase: 0.7 },
      { x: 2600, y: 280, w: 320, h: 300, kind: 'solid' },
    ],
    windZones: [
      {
        x: 330,
        y: 180,
        w: 95,
        h: 315,
        forceX: 165,
        forceY: -1620,
        altForceX: -140,
        altForceY: -1750,
        shiftPeriod: 3.8,
        shiftPhase: 0,
      },
      {
        x: 1525,
        y: 165,
        w: 110,
        h: 320,
        forceX: 240,
        forceY: -1580,
        altForceX: -220,
        altForceY: -1720,
        shiftPeriod: 3.5,
        shiftPhase: 1.1,
      },
      {
        x: 2085,
        y: 175,
        w: 100,
        h: 300,
        forceX: 210,
        forceY: -1560,
        altForceX: -195,
        altForceY: -1650,
        shiftPeriod: 3.6,
        shiftPhase: 0.5,
      },
    ],
    windPathways: [
      {
        id: 'wp5_1',
        label: 'CORE-FEED-1',
        points: [
          { x: 125, y: 484 },
          { x: 200, y: 490 },
          { x: 286, y: 486 },
          { x: 485, y: 380 },
        ],
        rotorIndex: 0,
        feedValveIndex: 0,
        towerIndex: 0,
      },
      {
        id: 'wp5_2',
        label: 'CORE-FEED-2',
        points: [
          { x: 475, y: 259 },
          { x: 548, y: 265 },
          { x: 632, y: 261 },
        ],
        rotorIndex: 1,
        feedValveIndex: 1,
        towerIndex: 1,
      },
      {
        id: 'wp5_3',
        label: 'CORE-FEED-3',
        points: [
          { x: 785, y: 399 },
          { x: 865, y: 405 },
          { x: 964, y: 401 },
        ],
        rotorIndex: 2,
        feedValveIndex: 2,
        towerIndex: 2,
      },
      {
        id: 'wp5_4',
        label: 'CORE-FEED-4',
        points: [
          { x: 1830, y: 389 },
          { x: 1910, y: 395 },
          { x: 1994, y: 391 },
        ],
        rotorIndex: 3,
        feedValveIndex: 3,
        towerIndex: 3,
      },
      {
        id: 'wp5_5',
        label: 'CORE-FEED-5',
        points: [
          { x: 2260, y: 334 },
          { x: 2340, y: 340 },
          { x: 2434, y: 336 },
        ],
        rotorIndex: 4,
        feedValveIndex: 4,
        towerIndex: 4,
      },
      {
        id: 'wp5_6',
        label: 'CORE-FEED-6',
        points: [
          { x: 2670, y: 264 },
          { x: 2750, y: 270 },
          { x: 2844, y: 266 },
        ],
        rotorIndex: 5,
        feedValveIndex: 5,
        towerIndex: 5,
      },
    ],
    rotors: [
      { id: 'r5a', label: 'ROTOR-1', x: 125, y: 466, rotorAngle: 95, windDirection: 215, windStrength: 1.22, windResistance: 0.15, windFluctuationAmp: 9, windFluctuationSpeed: 1.35, windFluctuationPhase: 0, windStrengthFluctuation: 0.05 },
      { id: 'r5b', label: 'ROTOR-2', x: 475, y: 241, rotorAngle: 20, windDirection: 150, windStrength: 1.22, windResistance: 0.15, windFluctuationAmp: 9, windFluctuationSpeed: 1.4, windFluctuationPhase: 1.0, windStrengthFluctuation: 0.05 },
      { id: 'r5c', label: 'ROTOR-3', x: 785, y: 381, rotorAngle: 260, windDirection: 45, windStrength: 1.22, windResistance: 0.15, windFluctuationAmp: 9, windFluctuationSpeed: 1.3, windFluctuationPhase: 2.0, windStrengthFluctuation: 0.05 },
      { id: 'r5d', label: 'ROTOR-4', x: 1830, y: 371, rotorAngle: 15, windDirection: 230, windStrength: 1.22, windResistance: 0.15, windFluctuationAmp: 9, windFluctuationSpeed: 1.45, windFluctuationPhase: 0.6, windStrengthFluctuation: 0.05 },
      { id: 'r5e', label: 'ROTOR-5', x: 2260, y: 316, rotorAngle: 145, windDirection: 315, windStrength: 1.22, windResistance: 0.15, windFluctuationAmp: 9, windFluctuationSpeed: 1.35, windFluctuationPhase: 1.7, windStrengthFluctuation: 0.05 },
      { id: 'r5f', label: 'ROTOR-6', x: 2670, y: 246, rotorAngle: 35, windDirection: 180, windStrength: 1.22, windResistance: 0.15, windFluctuationAmp: 9, windFluctuationSpeed: 1.5, windFluctuationPhase: 2.5, windStrengthFluctuation: 0.05 },
    ],
    valves: [
      { id: 'v5a', label: 'ADV-1', x: 200, y: 478, openness: 0.36, advanced: true },
      { id: 'v5b', label: 'ADV-2', x: 548, y: 253, openness: 0.96, advanced: true },
      { id: 'v5c', label: 'ADV-3', x: 865, y: 393, openness: 0.34, advanced: true },
      { id: 'v5d', label: 'ADV-4', x: 1910, y: 383, openness: 0.97, advanced: true },
      { id: 'v5e', label: 'ADV-5', x: 2340, y: 328, openness: 0.38, advanced: true },
      { id: 'v5f', label: 'ADV-6', x: 2750, y: 258, openness: 0.95, advanced: true },
    ],
    towers: [
      { id: 't5a', label: 'TOWER-1', x: 262, y: 408, rotorIndex: 0, valveIndex: 0, targetMin: 58, targetMax: 84 },
      { id: 't5b', label: 'TOWER-2', x: 608, y: 183, rotorIndex: 1, valveIndex: 1, targetMin: 58, targetMax: 84 },
      { id: 't5c', label: 'TOWER-3', x: 940, y: 323, rotorIndex: 2, valveIndex: 2, targetMin: 58, targetMax: 84 },
      { id: 't5d', label: 'TOWER-4', x: 1970, y: 313, rotorIndex: 3, valveIndex: 3, targetMin: 58, targetMax: 84 },
      { id: 't5e', label: 'TOWER-5', x: 2410, y: 258, rotorIndex: 4, valveIndex: 4, targetMin: 58, targetMax: 84 },
      { id: 't5f', label: 'TOWER-6', x: 2820, y: 188, rotorIndex: 5, valveIndex: 5, targetMin: 58, targetMax: 84 },
    ],
    centralCore: { id: 'core-main', label: 'CRYO CORE', x: 1335, y: 205 },
    switches: [
      { id: 's5a', label: 'SHIELD-1', x: 405, y: 241, active: false, targetEmpIndex: 0 },
      { id: 's5b', label: 'CORE-SHIELD', x: 1255, y: 286, active: false, targetEmpIndex: 1 },
      { id: 's5c', label: 'SHIELD-3', x: 2035, y: 371, active: false, targetEmpIndex: 2 },
    ],
    spikes: [
      { x: 740, y: 395, w: 36, h: 20, orientation: 'up' },
      { x: 2210, y: 330, w: 36, h: 20, orientation: 'up' },
    ],
    anemometers: [
      { x: 685, y: 215, radius: 46, armCount: 4, angularSpeed: 2.5 },
      { x: 1175, y: 185, radius: 48, armCount: 4, angularSpeed: -2.6, cyclic: true, warningDuration: 1.0 },
      { x: 1685, y: 225, radius: 48, armCount: 4, angularSpeed: 2.8, cyclic: true, warningDuration: 1.0 },
      { x: 2555, y: 190, radius: 44, armCount: 3, angularSpeed: -2.8 },
    ],
    emps: [
      { x: 560, y: 215, maxRadius: 118, period: 4.4, minPeriod: 2.6, periodStep: 0.45, phase: 0.8, warningDuration: 0.95 },
      { x: 1375, y: 195, maxRadius: 132, period: 4.6, minPeriod: 2.8, periodStep: 0.45, phase: 2.1, warningDuration: 0.95 },
      { x: 2040, y: 310, maxRadius: 122, period: 4.2, minPeriod: 2.6, periodStep: 0.45, phase: 0.2, warningDuration: 0.95 },
    ],
    rechargePoints: [
      { id: 'rc5a', label: 'RECHARGE-1', x: 902, y: 391, amount: 28, cooldown: 16 },
      { id: 'rc5b', label: 'RECHARGE-2', x: 1470, y: 296, amount: 28, cooldown: 16 },
      { id: 'rc5c', label: 'RECHARGE-3', x: 2300, y: 326, amount: 28, cooldown: 16 },
    ],
    cores: [],
    goal: null,
  },
];

/**
 * Verifies that a 5x5 tutorial layout has a valid sequential path across all 3 stages:
 * START(4,0) ->[even] CP2(3,1) ->[odd] CP3(2,3) ->[mult3] EXIT(0,4).
 */
function validateTutorialBoard(layout) {
  if (!Array.isArray(layout) || layout.length !== 5 || layout.some((r) => !Array.isArray(r) || r.length !== 5)) {
    return false;
  }
  if (layout[4][0] !== 'START' || layout[0][4] !== 'EXIT') return false;

  const canReach = (startR, startC, goalR, goalC, ruleFn, allowExit = false) => {
    const visited = new Set([`${startR},${startC}`]);
    const queue = [[startR, startC]];
    const dirs = [[0, 1], [-1, 0], [1, 0], [0, -1]];
    while (queue.length > 0) {
      const [r, c] = queue.shift();
      if (r === goalR && c === goalC) return true;
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5) continue;
        const key = `${nr},${nc}`;
        if (visited.has(key)) continue;
        const val = layout[nr][nc];
        const ok =
          val === 'START' ||
          (val === 'EXIT' ? allowExit : typeof val === 'number' && ruleFn(val));
        if (!ok) continue;
        visited.add(key);
        queue.push([nr, nc]);
      }
    }
    return false;
  };

  const evenFn = getArithmeticRule('even').test;
  const oddFn = getArithmeticRule('odd').test;
  const mult3Fn = getArithmeticRule('mult3').test;

  return (
    canReach(4, 0, 3, 1, evenFn, false) &&
    canReach(3, 1, 2, 3, oddFn, false) &&
    canReach(2, 3, 0, 4, mult3Fn, true)
  );
}

class TutorialGridLevel {
  constructor(def, index = 0) {
    this.index = index;
    this.name = `Level ${index + 1}: ${def.name}`;
    this.isTutorialGrid = true;
    this.unlimitedTime = true;
    this.width = 960;
    this.height = 540;
    this.ambientWind = { x: 18, y: 0 };

    this.rows = 5;
    this.cols = 5;
    this.boardX = 56;
    this.boardY = 74;
    this.cellSize = 72;
    this.gap = 6;

    const candidate = def.gridLayout || DEFAULT_GRID_LAYOUT;
    this.layout = validateTutorialBoard(candidate) ? candidate : DEFAULT_GRID_LAYOUT;

    this.stage = 1;
    this.totalStages = 3;
    this.activeRule = getArithmeticRule('even');

    this.playerRow = 4;
    this.playerCol = 0;
    const startCenter = this.getCellCenter(4, 0);
    this.visualX = startCenter.x;
    this.visualY = startCenter.y;
    this.spinnerAngle = 0;

    this.moves = 0;
    this.wrongMoves = 0;
    this.time = 0;
    this.checkpoint2Done = false;
    this.checkpoint3Done = false;
    this.reachedExit = false;
    this.successTimer = 0;
    this.feedbackText = '';
    this.feedbackTimer = 0;

    this.cores = [];
    this.towers = [];
    this.rotors = [];
    this.valves = [];
    this.switches = [];
    this.interactables = [];
    this.checkpoints = [];
    this.spikes = [];
    this.anemometers = [];
    this.emps = [];

    this.grid = this.layout.map((rowArr, r) =>
      rowArr.map((val, c) => ({
        r,
        c,
        value: val,
        visited: r === 4 && c === 0,
        newlyValidTimer: 0,
        wrongFlashTimer: 0,
      }))
    );

    this._refreshValidHighlights(false);
  }

  get collectedCores() {
    return this.stage;
  }

  get totalCores() {
    return this.totalStages;
  }

  get balancedTowers() {
    return this.reachedExit ? 1 : 0;
  }

  get totalTowers() {
    return 1;
  }

  get averageWindPercent() {
    return this.reachedExit ? 100 : Math.round((this.stage / this.totalStages) * 75);
  }

  getCellRect(r, c) {
    const stride = this.cellSize + this.gap;
    return {
      x: this.boardX + c * stride,
      y: this.boardY + r * stride,
      w: this.cellSize,
      h: this.cellSize,
    };
  }

  getCellCenter(r, c) {
    const rect = this.getCellRect(r, c);
    return { x: rect.x + rect.w * 0.5, y: rect.y + rect.h * 0.5 };
  }

  getCellAtWorld(wx, wy) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const rect = this.getCellRect(r, c);
        if (wx >= rect.x && wx <= rect.x + rect.w && wy >= rect.y && wy <= rect.y + rect.h) {
          return this.grid[r][c];
        }
      }
    }
    return null;
  }

  isCellValid(r, c) {
    if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) return false;
    const cell = this.grid[r][c];
    if (cell.value === 'START' || cell.visited) return true;
    if (cell.value === 'EXIT') return this.stage >= 3;
    return this.activeRule.test(cell.value);
  }

  _refreshValidHighlights(pulseNew = true) {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (typeof cell.value === 'number' && this.activeRule.test(cell.value) && !cell.visited) {
          if (pulseNew) cell.newlyValidTimer = 2.6;
        }
      }
    }
  }

  applyRule(ruleId, stage, animateHighlight = true) {
    this.stage = stage;
    this.activeRule = getArithmeticRule(ruleId);
    this._refreshValidHighlights(animateHighlight);
    return this.activeRule;
  }

  tryMove(dc, dr) {
    return this.tryMoveTo(this.playerRow + dr, this.playerCol + dc);
  }

  tryMoveTo(targetR, targetC) {
    if (this.reachedExit) return { moved: false };
    if (targetR < 0 || targetR >= this.rows || targetC < 0 || targetC >= this.cols) {
      return { moved: false };
    }
    const dist = Math.abs(targetR - this.playerRow) + Math.abs(targetC - this.playerCol);
    if (dist !== 1) return { moved: false };

    const cell = this.grid[targetR][targetC];
    if (!this.isCellValid(targetR, targetC)) {
      this.wrongMoves += 1;
      cell.wrongFlashTimer = 0.6;
      this.feedbackTimer = 2.0;
      this.feedbackText = cell.value === 'EXIT'
        ? 'Reach Checkpoint 3 first to unlock EXIT!'
        : `Tile ${cell.value} is invalid! Rule: ${this.activeRule.title}.`;
      return { moved: false, invalid: true, cell };
    }

    this.playerRow = targetR;
    this.playerCol = targetC;
    cell.visited = true;
    this.moves += 1;
    this.feedbackTimer = 0;

    let ruleChanged = null;
    if (targetR === 3 && targetC === 1 && !this.checkpoint2Done) {
      this.checkpoint2Done = true;
      ruleChanged = { stage: 2, ruleId: 'odd' };
    } else if (targetR === 2 && targetC === 3 && !this.checkpoint3Done) {
      this.checkpoint3Done = true;
      ruleChanged = { stage: 3, ruleId: 'mult3' };
    }

    const reachedExit = cell.value === 'EXIT';
    if (reachedExit) {
      this.reachedExit = true;
      this.successTimer = 1.5;
    }

    return { moved: true, cell, ruleChanged, reachedExit };
  }

  getNextHintStep() {
    if (this.reachedExit) return null;
    const goal = TUTORIAL_STAGE_META[this.stage].target;
    if (this.playerRow === goal.r && this.playerCol === goal.c) return null;

    const queue = [[this.playerRow, this.playerCol, null]];
    const seen = new Set([`${this.playerRow},${this.playerCol}`]);
    const dirs = [[0, 1], [-1, 0], [1, 0], [0, -1]];

    while (queue.length > 0) {
      const [r, c, firstStep] = queue.shift();
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        const key = `${nr},${nc}`;
        if (seen.has(key) || !this.isCellValid(nr, nc)) continue;
        const step = firstStep || { r: nr, c: nc };
        if (nr === goal.r && nc === goal.c) {
          return { fromR: this.playerRow, fromC: this.playerCol, toR: step.r, toC: step.c };
        }
        seen.add(key);
        queue.push([nr, nc, step]);
      }
    }
    return null;
  }

  update(dt) {
    this.time += dt;
    this.spinnerAngle += 4.5 * dt;

    const target = this.getCellCenter(this.playerRow, this.playerCol);
    this.visualX = lerp(this.visualX, target.x, clamp(14 * dt, 0, 1));
    this.visualY = lerp(this.visualY, target.y, clamp(14 * dt, 0, 1));

    if (this.feedbackTimer > 0) this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
    if (this.successTimer > 0) this.successTimer = Math.max(0, this.successTimer - dt);

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.newlyValidTimer > 0) cell.newlyValidTimer = Math.max(0, cell.newlyValidTimer - dt);
        if (cell.wrongFlashTimer > 0) cell.wrongFlashTimer = Math.max(0, cell.wrongFlashTimer - dt);
      }
    }
  }

  draw(ctx, hoveredCell = null) {
    const totalSize = this.cols * this.cellSize + (this.cols - 1) * this.gap;
    const pulse = 0.55 + 0.45 * Math.sin(this.time * 4);
    const hint = this.getNextHintStep();

    ctx.save();
    ctx.fillStyle = 'rgba(5, 16, 30, 0.86)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(this.boardX - 14, this.boardY - 14, totalSize + 28, totalSize + 28, 16);
    ctx.fill();
    ctx.stroke();

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        const rect = this.getCellRect(r, c);
        const isStart = cell.value === 'START';
        const isExit = cell.value === 'EXIT';
        const isRuleMatch = typeof cell.value === 'number' && this.activeRule.test(cell.value);
        const isNextHint = hint && hint.toR === r && hint.toC === c;
        const isAdjacent = Math.abs(r - this.playerRow) + Math.abs(c - this.playerCol) === 1;
        const isHovered = hoveredCell === cell && isAdjacent;

        let fill = '#0b1829';
        let stroke = '#334155';
        let textColor = '#64748b';

        if (cell.wrongFlashTimer > 0) {
          fill = '#450a0a';
          stroke = '#ef4444';
          textColor = '#fecaca';
        } else if (isStart) {
          fill = '#0c2d48';
          stroke = '#38bdf8';
          textColor = '#e0f2fe';
        } else if (isExit) {
          fill = this.stage >= 3 ? '#064e3b' : '#172536';
          stroke = this.stage >= 3 ? '#22c55e' : '#64748b';
          textColor = this.stage >= 3 ? '#bbf7d0' : '#94a3b8';
        } else if (cell.visited) {
          fill = '#0a2e36';
          stroke = 'rgba(94, 234, 212, 0.5)';
          textColor = '#99f6e4';
        } else if (isRuleMatch) {
          fill = '#073b2f';
          stroke = cell.newlyValidTimer > 0 ? '#facc15' : '#22c55e';
          textColor = '#f0fdfa';
        }

        ctx.fillStyle = fill;
        ctx.strokeStyle = isHovered ? '#facc15' : stroke;
        ctx.lineWidth = isRuleMatch || isStart || isExit || isHovered ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 10);
        ctx.fill();
        ctx.stroke();

        if (cell.newlyValidTimer > 0 && isRuleMatch && !cell.visited) {
          ctx.strokeStyle = `rgba(250, 204, 21, ${0.4 + 0.5 * pulse})`;
          ctx.lineWidth = 2;
          ctx.strokeRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4);
        }

        if (isNextHint && !this.reachedExit) {
          ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + 0.45 * pulse})`;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(rect.x + 4, rect.y + 4, rect.w - 8, rect.h - 8);
          ctx.setLineDash([]);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = textColor;
        ctx.font = isStart || isExit ? '800 13px monospace' : '800 20px monospace';
        ctx.fillText(String(cell.value), rect.x + rect.w * 0.5, rect.y + rect.h * 0.5);

        if (r === 3 && c === 1) {
          ctx.font = '700 9px monospace';
          ctx.fillStyle = this.checkpoint2Done ? '#5eead4' : '#facc15';
          ctx.fillText(this.checkpoint2Done ? 'CP-2 ✓' : 'CP-2', rect.x + rect.w * 0.5, rect.y + rect.h - 10);
        } else if (r === 2 && c === 3) {
          ctx.font = '700 9px monospace';
          ctx.fillStyle = this.checkpoint3Done ? '#5eead4' : '#facc15';
          ctx.fillText(this.checkpoint3Done ? 'CP-3 ✓' : 'CP-3', rect.x + rect.w * 0.5, rect.y + rect.h - 10);
        }
      }
    }

    if (hint && !this.reachedExit) {
      const from = this.getCellCenter(hint.fromR, hint.fromC);
      const to = this.getCellCenter(hint.toR, hint.toC);
      const angle = Math.atan2(to.y - from.y, to.x - from.x);
      const bob = Math.sin(this.time * 6) * 4;
      const ax = (from.x + to.x) * 0.5 + Math.cos(angle) * bob;
      const ay = (from.y + to.y) * 0.5 + Math.sin(angle) * bob;

      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(angle);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#041322';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-1, -4);
      ctx.lineTo(-13, -4);
      ctx.lineTo(-13, 4);
      ctx.lineTo(-1, 4);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    this._drawGridProbe(ctx);
    this._drawTutorialPanel(ctx);

    if (this.reachedExit) {
      const exitCenter = this.getCellCenter(0, 4);
      const progress = clamp(1 - this.successTimer / 1.5, 0, 1);
      const ringR = 16 + progress * 140;
      ctx.strokeStyle = `rgba(94, 234, 212, ${1 - progress * 0.7})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(exitCenter.x, exitCenter.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(4, 18, 34, 0.9)';
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(110, 225, 290, 74, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#22c55e';
      ctx.font = '800 18px "Segoe UI", sans-serif';
      ctx.fillText('EXIT REACHED!', 255, 254);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '600 12px monospace';
      ctx.fillText(`Completed in ${this.moves} moves`, 255, 278);
    }

    ctx.restore();
  }

  _drawGridProbe(ctx) {
    const x = this.visualX;
    const y = this.visualY;
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f2942';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(x - 13, y - 12, 26, 26, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 5, 12, 6, 3);
    ctx.fill();

    const cupOff = Math.cos(this.spinnerAngle) * 9;
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y - 12);
    ctx.lineTo(x, y - 19);
    ctx.moveTo(x - cupOff, y - 19);
    ctx.lineTo(x + cupOff, y - 19);
    ctx.stroke();
    ctx.restore();
  }

  _drawTutorialPanel(ctx) {
    const px = 472;
    const py = 60;
    const pw = 442;
    const ph = 412;
    const stageMeta = TUTORIAL_STAGE_META[this.stage];

    ctx.save();
    ctx.fillStyle = 'rgba(6, 19, 34, 0.9)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(34, 197, 94, 0.16)';
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(px + 20, py + 18, 250, 24, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = '700 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('LEVEL 1 TUTORIAL • EASY • TIME: ∞', px + 34, py + 34);

    ctx.fillStyle = '#f0f9ff';
    ctx.font = '800 18px "Segoe UI", sans-serif';
    ctx.fillText('Reach EXIT at Top-Right', px + 20, py + 70);

    ctx.fillStyle = 'rgba(15, 35, 58, 0.8)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.roundRect(px + 20, py + 86, pw - 40, 74, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 11px monospace';
    ctx.fillText('HOW TO MOVE', px + 32, py + 106);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '500 13px "Segoe UI", sans-serif';
    ctx.fillText('• Press Arrow Keys or W / A / S / D to step 1 tile.', px + 32, py + 128);
    ctx.fillText('• Or click any adjacent glowing green tile directly.', px + 32, py + 148);

    ctx.fillStyle = 'rgba(14, 38, 62, 0.9)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(px + 20, py + 174, pw - 40, 108, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.font = '800 14px monospace';
    ctx.fillText(stageMeta.headline, px + 32, py + 200);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '500 13px "Segoe UI", sans-serif';
    this._drawWrappedText(ctx, stageMeta.explanation, px + 32, py + 224, pw - 64, 19);

    const steps = [
      { s: 1, label: 'Stage 1: Even' },
      { s: 2, label: 'Stage 2: Odd' },
      { s: 3, label: 'Stage 3: ×3 → EXIT' },
    ];
    steps.forEach((st, idx) => {
      const sy = py + 306 + idx * 24;
      const done = this.stage > st.s || (st.s === 3 && this.reachedExit);
      const active = this.stage === st.s && !this.reachedExit;
      ctx.fillStyle = done ? '#22c55e' : active ? '#facc15' : '#475569';
      ctx.beginPath();
      ctx.arc(px + 32, sy - 4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = done ? '#86efac' : active ? '#fde047' : '#94a3b8';
      ctx.font = active ? '700 12px monospace' : '600 12px monospace';
      ctx.fillText(st.label, px + 46, sy);
    });

    ctx.fillStyle = this.feedbackTimer > 0 ? '#fca5a5' : '#94a3b8';
    ctx.font = '700 12px monospace';
    const footerMsg = this.feedbackTimer > 0
      ? this.feedbackText
      : `MOVES: ${this.moves}   •   GREEN TILES = VALID   •   NO TIME LIMIT`;
    ctx.fillText(footerMsg, px + 20, py + ph - 16);
    ctx.restore();
  }

  _drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }
}

class Level {
  constructor(def, index) {
    this.index = index;
    this.name = `Level ${index + 1}: ${def.name}`;
    this.isTutorialGrid = false;
    this.isTrainingRoom = Boolean(def.isTrainingRoom);
    this.hasHoldObjective = Boolean(def.isTrainingRoom || def.hasHoldObjective);
    this.hasSimultaneousObjective = Boolean(def.hasSimultaneousObjective);
    this.requiresCoreActivation = Boolean(def.requiresCoreActivation);
    this.coreSequenceActive = false;
    this.coreSequenceTimer = 0;
    this.coreSequenceDuration = 3.6;
    this.hasEnergyLimit = Boolean(def.hasEnergyLimit);
    this.energyMaxSeconds = def.energyMaxSeconds ?? 120;
    this.timeLimitSeconds = Number.isFinite(def.timeLimitSeconds) && def.timeLimitSeconds > 0
      ? def.timeLimitSeconds
      : null;
    this.energyMax = def.energyMax ?? 100;
    this.energy = this.energyMax;
    this.hasEnergyBar = true;
    this.leakDrainRate = def.leakDrainRate ?? 1.45;
    this.startHint = def.startHint || '';
    this.passiveDrainPerSec = def.isTrainingRoom
      ? 0
      : this.hasEnergyLimit
        ? 100 / this.energyMaxSeconds
        : this.requiresCoreActivation
          ? 0.25
          : 0.14;
    this.lastEnergyFeedback = '';
    this.lastEnergyFeedbackTimer = 0;
    this.environmentLabel = def.environmentLabel || (def.isTrainingRoom ? 'TRAINING ROOM' : 'CRYO FACILITY');
    this.backdropTheme = def.backdropTheme || 'default';
    this.requiredHoldSeconds = def.requiredHoldSeconds ?? 3.0;
    this.stabilityTimer = 0;
    this.width = def.width;
    this.height = def.height;
    this.spawn = { ...def.spawn };
    this.ambientWind = { ...def.ambientWind };

    this.platforms = def.platforms.map((p) => new Platform(p));
    this.windZones = def.windZones.map((w) => new WindZone(w));
    this.windVents = (def.windVents || []).map((v) => new RotatingAirVent(v));
    this.windBarriers = (def.windBarriers || []).map((b) => new MovingWindBarrier(b));
    this.windPathways = (def.windPathways || []).map((wp) => new WindPathway(wp));
    this.spikes = (def.spikes || []).map((s) => new CryoSpike(s));
    this.anemometers = (def.anemometers || []).map((a) => new RotatingAnemometer(a));
    this.emps = (def.emps || []).map((e) => new EMPPulse(e));
    this.rotors = (def.rotors || []).map((r) => new CupRotor(r));
    this.valves = (def.valves || []).map((v) => new FrostValve(v));
    this.towers = (def.towers || []).map((t) => new AnemometerTower(t));
    this.towerPrevBalanced = this.towers.map((t) => t.isBalanced);
    this.towerRecoveryCooldowns = this.towers.map(() => 0);
    this.centralCore = def.centralCore ? new CentralPowerCore(def.centralCore) : null;
    this.rechargePoints = (def.rechargePoints || []).map((rp) => new EnergyRechargePoint(rp));
    this.switches = (def.switches || []).map((s) => new CryoSwitch(s));
    this.checkpoints = (def.checkpoints || []).map((cp) => new RuleCheckpoint(cp));
    this.cores = def.cores.map((c) => new CryoCore(c));
    this.goal = def.goal ? new BeaconGoal(def.goal) : null;

    // Reusable declarative obstacle factory & unified obstacle manager
    this.obstacleManager = new ObstacleManager();
    for (const cfg of def.obstacles || []) {
      const obs = createObstacle(cfg);
      if (cfg.type === 'frost_fracture') this.platforms.push(obs);
      else if (cfg.type === 'ice_barrier') this.windBarriers.push(obs);
      else if (cfg.type === 'wind_blocker' || cfg.type === 'anemometer') this.anemometers.push(obs);
      else if (cfg.type === 'emp_zone' || cfg.type === 'emp') this.emps.push(obs);
      else if (cfg.type === 'unstable_wind') this.windZones.push(obs);
      else if (cfg.type === 'spike') this.spikes.push(obs);
      this.obstacleManager.add(obs);
    }

    this.obstacleManager.addMany(this.spikes);
    this.obstacleManager.addMany(this.anemometers);
    this.obstacleManager.addMany(this.emps);
    this.obstacleManager.addMany(this.windBarriers);
    this.obstacleManager.addMany(this.windZones);
    this.obstacleManager.addMany(this.platforms.filter((p) => p.kind === 'crumble'));

    this.requiredCores = def.requiredCores ?? Math.max(0, Math.floor(this.cores.length * 0.5));
    this.stage = 1;
    this.totalStages = 1 + this.checkpoints.length;
    this.activeRule = getArithmeticRule(def.initialRuleId || 'even');
    this._syncTileValidity(false);
  }

  _syncTileValidity(animateHighlight = true) {
    for (const core of this.cores) {
      core.setValid(this.activeRule.test(core.value), animateHighlight);
    }
  }

  applyRule(ruleId, stage, animateHighlight = true) {
    this.stage = stage;
    this.activeRule = getArithmeticRule(ruleId);
    this._syncTileValidity(animateHighlight);
    return this.activeRule;
  }

  get interactables() {
    return [
      ...this.rotors,
      ...this.valves,
      ...this.switches,
      ...(this.centralCore ? [this.centralCore] : []),
    ];
  }

  get collectedCores() {
    return this.cores.filter((c) => c.collected).length;
  }

  get totalCores() {
    return this.requiredCores;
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

  get collisionSolids() {
    return this.windBarriers.length > 0
      ? [...this.platforms, ...this.windBarriers]
      : this.platforms;
  }

  get energyPercent() {
    if (this.energyMax <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round((this.energy / this.energyMax) * 100)));
  }

  get energySeconds() {
    return (this.energy / Math.max(1, this.energyMax)) * this.energyMaxSeconds;
  }

  consumeEnergy(amount, reason = '') {
    if (this.isTrainingRoom || this.coreSequenceActive || amount <= 0) return 0;
    const prev = this.energy;
    this.energy = Math.max(0, this.energy - amount);
    const delta = prev - this.energy;
    if (reason && delta > 0.25) {
      this.lastEnergyFeedback = `-${Math.round(delta)}% ENERGY (${reason})`;
      this.lastEnergyFeedbackTimer = 1.6;
    }
    return delta;
  }

  recoverEnergy(amount, reason = '') {
    if (this.coreSequenceActive || amount <= 0) return 0;
    const prev = this.energy;
    this.energy = Math.min(this.energyMax, this.energy + amount);
    const gained = this.energy - prev;
    if (reason && gained > 0.25) {
      this.lastEnergyFeedback = `+${Math.round(gained)}% ENERGY (${reason})`;
      this.lastEnergyFeedbackTimer = 1.6;
    }
    return gained;
  }

  get coreSequenceProgress() {
    if (!this.coreSequenceActive || this.coreSequenceDuration <= 0) return 0;
    return clamp(this.coreSequenceTimer / this.coreSequenceDuration, 0, 1);
  }

  get isTowerOnlyLevel() {
    return this.hasHoldObjective || this.hasSimultaneousObjective || this.requiresCoreActivation;
  }

  get isBeaconUnlocked() {
    if (this.isTowerOnlyLevel) return false;
    return this.collectedCores >= this.totalCores && this.areTowersBalanced;
  }

  get isHoldComplete() {
    return this.hasHoldObjective && this.stabilityTimer >= this.requiredHoldSeconds;
  }

  get isSimultaneousComplete() {
    return (
      this.hasSimultaneousObjective &&
      this.towers.length > 0 &&
      this.areTowersBalanced &&
      (!this.hasEnergyLimit || this.energySeconds > 0)
    );
  }

  get isCoreActivationComplete() {
    return (
      this.requiresCoreActivation &&
      Boolean(this.centralCore?.activated) &&
      this.coreSequenceTimer >= this.coreSequenceDuration
    );
  }

  get isObjectiveComplete() {
    return this.isHoldComplete || this.isSimultaneousComplete || this.isCoreActivationComplete;
  }

  get isTrainingComplete() {
    return this.isHoldComplete;
  }

  getTrainingTutorialStep() {
    const t1 = this.towers[0];
    const t2 = this.towers[1];
    if (t1 && !t1.isBalanced) {
      if (t1.alignment < 0.72) {
        return {
          stepNum: 1,
          title: 'STEP 1: ROTATE CUP ROTOR-1',
          text: 'Move to ROTOR-1 and press [SPACE] (or click/drag it). Use [A/D] or buttons below to point its vane toward the blue wind arrow.',
        };
      }
      return {
        stepNum: 2,
        title: 'STEP 2: ADJUST FROST VALVE-1',
        text: 'Use VALVE-1 ([W/S], click, or Open/Close buttons) to adjust airflow until TOWER-1’s gauge turns GREEN (60%–82%).',
      };
    }
    if (t2 && !t2.isBalanced) {
      return {
        stepNum: 3,
        title: 'STEP 3: CALIBRATE STATION 2',
        text: 'Ride the central updraft to the upper catwalk (or click ROTOR-2 & VALVE-2). Balance TOWER-2 into the GREEN zone (60%–82%).',
      };
    }
    return {
      stepNum: 4,
      title: 'STEP 4: HOLD BOTH TOWERS BALANCED',
      text: `Great! Keep BOTH wind-speed gauges in the GREEN target zone for 3 continuous seconds (${this.stabilityTimer.toFixed(1)}s / ${this.requiredHoldSeconds.toFixed(1)}s).`,
    };
  }

  update(dt) {
    if (this.lastEnergyFeedbackTimer > 0) {
      this.lastEnergyFeedbackTimer = Math.max(0, this.lastEnergyFeedbackTimer - dt);
    }

    if (this.passiveDrainPerSec > 0 && !this.coreSequenceActive && this.energy > 0) {
      this.energy = Math.max(0, this.energy - this.passiveDrainPerSec * dt);
    }

    for (const vent of this.windVents) {
      const linkedRotor = vent.rotorIndex !== null ? this.rotors[vent.rotorIndex] || null : null;
      vent.update(dt, linkedRotor);
    }

    for (const barrier of this.windBarriers) barrier.update(dt);
    for (const r of this.rotors) r.update(dt);
    for (const v of this.valves) v.update(dt);

    const towerEfficiency = {};
    let wastedWindDrain = 0;
    for (const wp of this.windPathways) {
      const tower = this.towers[wp.towerIndex];
      const eff = wp.evaluate(dt, {
        valves: this.valves,
        barriers: this.windBarriers,
        towerWindRatio: tower ? tower.windRatio : 0.5,
      });
      towerEfficiency[wp.towerIndex] = eff;
      if (wp.leakOpenness > 0.12) {
        wastedWindDrain += this.leakDrainRate * wp.leakOpenness;
      }
    }

    for (let i = 0; i < this.towers.length; i++) {
      const t = this.towers[i];
      const rotor = this.rotors[t.rotorIndex] || null;
      const valve = t.valveIndex !== null ? this.valves[t.valveIndex] || null : null;
      const eff = towerEfficiency[i] ?? 1.0;
      t.update(dt, rotor, valve, eff);

      if (this.towerRecoveryCooldowns[i] > 0) {
        this.towerRecoveryCooldowns[i] = Math.max(0, this.towerRecoveryCooldowns[i] - dt);
      }

      if (!this.towerPrevBalanced[i] && t.isBalanced && this.towerRecoveryCooldowns[i] <= 0) {
        this.towerRecoveryCooldowns[i] = 16.0;
        this.recoverEnergy(12, `${t.label} BALANCED`);
      }
      this.towerPrevBalanced[i] = t.isBalanced;

      if (t.windPercent > t.targetMax + 8) {
        wastedWindDrain += 0.65;
      }
    }

    if (!this.isTrainingRoom && !this.coreSequenceActive && wastedWindDrain > 0) {
      this.energy = Math.max(0, this.energy - wastedWindDrain * dt);
    }

    if (!this.coreSequenceActive && this.towers.length > 0 && this.areTowersBalanced && this.energy > 0) {
      this.energy = Math.min(this.energyMax, this.energy + 1.4 * dt);
    }

    if (this.hasHoldObjective) {
      if (this.areTowersBalanced) {
        this.stabilityTimer = Math.min(this.requiredHoldSeconds, this.stabilityTimer + dt);
      } else {
        this.stabilityTimer = 0;
      }
    }

    for (const s of this.switches) {
      s.update(dt);
      if (s.targetEmpIndex !== null && this.emps[s.targetEmpIndex]) {
        this.emps[s.targetEmpIndex].disabled = s.active || this.coreSequenceActive;
      }
    }

    if (this.centralCore) {
      if (this.coreSequenceActive) {
        this.coreSequenceTimer = Math.min(this.coreSequenceDuration, this.coreSequenceTimer + dt);
        this.centralCore.activationProgress = this.coreSequenceProgress;
      }
      this.centralCore.update(dt, this.areTowersBalanced);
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
    for (const rp of this.rechargePoints) rp.update(dt);
    for (const cp of this.checkpoints) cp.update(dt);
    for (const core of this.cores) core.update(dt);
    if (this.goal) {
      this.goal.update(dt, this.isBeaconUnlocked);
    }
  }

  draw(ctx, interactionState = {}) {
    const { nearest = null, hovered = null, engaged = null } = interactionState;
    for (const wz of this.windZones) wz.draw(ctx);
    if (this.centralCore) {
      this.centralCore.drawConduits(ctx, this.towers);
    }
    for (const wp of this.windPathways) {
      wp.draw(ctx, { towers: this.towers, valves: this.valves });
    }
    if (this.windPathways.length === 0) {
      for (const t of this.towers) {
        const valve = t.valveIndex !== null ? this.valves[t.valveIndex] : null;
        t.drawConduit(ctx, this.rotors[t.rotorIndex], valve);
      }
    }
    for (const vent of this.windVents) vent.draw(ctx);
    for (const plat of this.platforms) plat.draw(ctx);
    for (const barrier of this.windBarriers) barrier.draw(ctx);
    for (const cp of this.checkpoints) cp.draw(ctx);
    for (const t of this.towers) t.draw(ctx);
    for (const rp of this.rechargePoints) rp.draw(ctx);
    for (const spike of this.spikes) spike.draw(ctx);
    for (const item of this.interactables) {
      if (item === this.centralCore) {
        item.draw(ctx, {
          isNear: item === nearest,
          isHovered: item === hovered,
          balancedTowers: this.balancedTowers,
          totalTowers: this.totalTowers,
        });
      } else {
        item.draw(ctx, {
          isNear: item === nearest,
          isHovered: item === hovered,
          isEngaged: item === engaged,
        });
      }
    }
    for (const anem of this.anemometers) anem.draw(ctx);
    for (const emp of this.emps) emp.draw(ctx);
    for (const core of this.cores) core.draw(ctx);
    if (this.goal) {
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

  drawScreenOverlay(ctx) {
    if (this.isTrainingRoom) {
      this._drawTrainingOverlay(ctx);
    } else if (this.requiresCoreActivation) {
      this._drawPowerCoreOverlay(ctx);
    } else if (this.backdropTheme === 'high_security') {
      this._drawHighSecurityOverlay(ctx);
    } else if (this.hasHoldObjective) {
      this._drawVaultObjectiveOverlay(ctx);
    } else if (this.hasSimultaneousObjective) {
      this._drawTunnelObjectiveOverlay(ctx);
    }
  }

  _drawPowerCoreOverlay(ctx) {
    const p = this.coreSequenceProgress;
    ctx.save();

    if (this.coreSequenceActive) {
      // Bright lighting wash as facility power & lights come online
      const flashAlpha = p < 0.25 ? p * 1.4 : 0.28 + 0.14 * Math.sin(p * 12);
      ctx.fillStyle = `rgba(224, 252, 255, ${Math.min(0.45, flashAlpha)})`;
      ctx.fillRect(0, 0, 960, 540);

      // Center Restoration Headline Banner
      if (p >= 0.35) {
        const bannerAlpha = clamp((p - 0.35) / 0.25, 0, 1);
        ctx.globalAlpha = bannerAlpha;
        ctx.fillStyle = 'rgba(4, 22, 42, 0.9)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(195, 200, 570, 112, 16);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#5eead4';
        ctx.font = '700 12px monospace';
        ctx.fillText('CENTRAL CRYOGENIC POWER CORE ONLINE', 480, 228);

        ctx.fillStyle = '#fde047';
        ctx.font = '900 30px "Segoe UI", sans-serif';
        ctx.fillText('CRYO FACILITY RESTORED!', 480, 268);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = '600 13px "Segoe UI", sans-serif';
        ctx.fillText('All 6 wind towers synchronized • Facility lighting operational', 480, 294);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
      return;
    }

    // Power Core Chamber HUD Header & 6-Tower Balance Tracker
    ctx.fillStyle = 'rgba(6, 18, 36, 0.92)';
    ctx.strokeStyle = this.areTowersBalanced ? '#22c55e' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(24, 18, 520, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.environmentLabel} • DIFFICULTY: VERY HARD`, 38, 36);

    ctx.fillStyle = this.areTowersBalanced ? '#4ade80' : '#e0f2fe';
    ctx.font = '800 12px monospace';
    ctx.fillText(
      this.areTowersBalanced
        ? 'ALL 6 TOWERS BALANCED — ACTIVATE THE CENTRAL CRYO CORE!'
        : `BALANCE ALL 6 TOWERS (${this.balancedTowers}/${this.totalTowers}) • DIAL ADV VALVES ~72%`,
      38,
      56
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "Segoe UI", sans-serif';
    ctx.fillText(
      'Watch strong wind fluctuations & fast EMPs. Opening ADV valves to 100% triggers RED gale!',
      38,
      76
    );

    // Tower Sync Pill Top-Right
    ctx.fillStyle = 'rgba(6, 18, 36, 0.92)';
    ctx.strokeStyle = this.areTowersBalanced ? '#fde047' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(566, 18, 370, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px monospace';
    ctx.fillText('CENTRAL CORE SYNC:', 582, 38);

    ctx.fillStyle = this.areTowersBalanced ? '#4ade80' : '#38bdf8';
    ctx.font = '800 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.balancedTowers} / ${this.totalTowers} GREEN`, 920, 38);
    ctx.textAlign = 'left';

    for (let i = 0; i < this.totalTowers; i++) {
      const tower = this.towers[i];
      const cellW = 50;
      const cx = 582 + i * 58;
      const st = tower ? tower.getIndicatorState() : { color: '#475569' };
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.roundRect(cx, 50, cellW, 24, 6);
      ctx.fill();

      ctx.fillStyle = '#040c17';
      ctx.font = '800 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`T${i + 1}`, cx + cellW * 0.5, 66);
    }

    ctx.restore();
  }

  _drawHighSecurityOverlay(ctx) {
    const holdRatio = clamp(this.stabilityTimer / this.requiredHoldSeconds, 0, 1);
    const energyRatio = this.energyMaxSeconds > 0 ? clamp(this.energySeconds / this.energyMaxSeconds, 0, 1) : 1;
    const activeEmps = this.emps.filter((e) => !e.disabled);
    const nextEmp = activeEmps.reduce(
      (best, e) => (!best || e.secondsToNextPulse < best.secondsToNextPulse ? e : best),
      null
    );
    const anyShutdown = [...this.rotors, ...this.valves].find((c) => c.shutdownTimer > 0) || null;
    const lockedSwitch = this.switches.find((s) => s.lockoutTimer > 0) || null;

    ctx.save();

    // Left High-Security Chamber EMP Countdown & System Shutdown Card
    ctx.fillStyle = 'rgba(10, 12, 26, 0.92)';
    ctx.strokeStyle = nextEmp && nextEmp.isWarning
      ? '#fbbf24'
      : anyShutdown || lockedSwitch
        ? '#fb7185'
        : this.areTowersBalanced
          ? '#22c55e'
          : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(24, 18, 502, 86, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.environmentLabel} • DIFFICULTY: HARD`, 38, 36);

    const empCountdownText = nextEmp
      ? `NEXT EMP SURGE: ${nextEmp.secondsToNextPulse.toFixed(1)}s (INTERVAL ${nextEmp.period.toFixed(1)}s)`
      : 'ALL EMP EMITTERS SHIELDED';
    ctx.fillStyle = nextEmp && nextEmp.isWarning ? '#fde047' : nextEmp ? '#38bdf8' : '#4ade80';
    ctx.font = '800 12px monospace';
    ctx.fillText(empCountdownText, 38, 56);

    ctx.fillStyle = anyShutdown || lockedSwitch ? '#fda4af' : '#94a3b8';
    ctx.font = '600 11px monospace';
    const subStatus = anyShutdown
      ? `SYS SHUTDOWN: ${anyShutdown.label} (${anyShutdown.shutdownTimer.toFixed(1)}s) — OTHER CONTROLS ONLINE`
      : lockedSwitch
        ? `LOCKED SWITCH: ${lockedSwitch.label} (${lockedSwitch.lockoutTimer.toFixed(1)}s) — PLAN ROTOR ORDER`
        : 'Strong EMPs speed up & lock the last used switch + local control.';
    ctx.fillText(subStatus, 38, 76);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 10px "Segoe UI", sans-serif';
    ctx.fillText('Balance all 5 wind towers into GREEN for 5 continuous seconds before energy depletes.', 38, 94);

    // Right 5-Second Hold + Energy Meter Card
    const energyColor = energyRatio > 0.4 ? '#22c55e' : energyRatio > 0.2 ? '#facc15' : '#ef4444';
    ctx.fillStyle = 'rgba(10, 12, 26, 0.92)';
    ctx.strokeStyle = this.areTowersBalanced ? '#22c55e' : energyColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(546, 18, 390, 86, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px monospace';
    ctx.fillText(`5-TOWER HOLD (${this.balancedTowers}/${this.totalTowers}):`, 562, 36);
    ctx.fillStyle = this.areTowersBalanced ? '#4ade80' : '#38bdf8';
    ctx.font = '800 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.stabilityTimer.toFixed(1)}s / ${this.requiredHoldSeconds.toFixed(1)}s`, 920, 36);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.roundRect(562, 44, 358, 12, 6);
    ctx.fill();
    if (holdRatio > 0) {
      ctx.fillStyle = holdRatio >= 1 ? '#22c55e' : '#5eead4';
      ctx.beginPath();
      ctx.roundRect(562, 44, Math.max(8, 358 * holdRatio), 12, 6);
      ctx.fill();
    }

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px monospace';
    ctx.fillText('CHAMBER ENERGY:', 562, 72);
    ctx.fillStyle = energyColor;
    ctx.font = '800 11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.energyPercent}% (${Math.ceil(this.energySeconds)}s)`, 920, 72);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.roundRect(562, 80, 358, 10, 5);
    ctx.fill();
    if (energyRatio > 0) {
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.roundRect(562, 80, Math.max(6, 358 * energyRatio), 10, 5);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawTunnelObjectiveOverlay(ctx) {
    const energyRatio = this.energyMaxSeconds > 0 ? clamp(this.energySeconds / this.energyMaxSeconds, 0, 1) : 1;
    const activeLeaks = this.valves.filter(
      (v, idx) => v.openness > 0.12 && this.windPathways.some((wp) => wp.bleedValveIndices.includes(idx))
    ).length;

    ctx.save();

    // Underground Wind Tunnel header & routing status (top-left)
    ctx.fillStyle = 'rgba(6, 20, 36, 0.9)';
    ctx.strokeStyle = activeLeaks > 0
      ? '#f59e0b'
      : this.areTowersBalanced
        ? '#22c55e'
        : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(24, 18, 500, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.environmentLabel} • DIFFICULTY: MEDIUM-HARD`, 38, 36);

    ctx.fillStyle = activeLeaks > 0 ? '#fde047' : '#e0f2fe';
    ctx.font = '800 12px monospace';
    ctx.fillText(
      activeLeaks > 0
        ? `EFFICIENCY LOSS: CLOSE ${activeLeaks} WRONG BYPASS VALVE(S) + ALIGN 1–4`
        : 'ALL BYPASSES SEALED — ALIGN ROTORS 1–4 & OPEN VALVES 1–4',
      38,
      56
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "Segoe UI", sans-serif';
    ctx.fillText(
      'Follow duct arrows. Match all 4 towers into GREEN simultaneously before energy hits 0%.',
      38,
      76
    );

    // Energy Meter & Simultaneous Tower Count (top-right)
    const energyColor = energyRatio > 0.4 ? '#22c55e' : energyRatio > 0.2 ? '#facc15' : '#ef4444';
    ctx.fillStyle = 'rgba(6, 20, 36, 0.9)';
    ctx.strokeStyle = energyColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(546, 18, 390, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px monospace';
    ctx.fillText(`TOWERS BALANCED: ${this.balancedTowers}/${this.totalTowers}`, 562, 37);

    ctx.fillStyle = energyColor;
    ctx.font = '800 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`ENERGY: ${this.energyPercent}% (${Math.ceil(this.energySeconds)}s)`, 920, 37);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.roundRect(562, 50, 358, 16, 8);
    ctx.fill();

    if (energyRatio > 0) {
      ctx.fillStyle = energyColor;
      ctx.beginPath();
      ctx.roundRect(562, 50, Math.max(8, 358 * energyRatio), 16, 8);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawVaultObjectiveOverlay(ctx) {
    const holdRatio = clamp(this.stabilityTimer / this.requiredHoldSeconds, 0, 1);
    const anyEmpWarning = this.emps.some((e) => !e.disabled && e.isWarning);
    const anyLockedSwitch = this.switches.some((s) => s.lockoutTimer > 0);

    ctx.save();

    // Objective & Vault hazard banner (top-left, screen space so it stays readable while scrolling)
    ctx.fillStyle = 'rgba(6, 20, 36, 0.9)';
    ctx.strokeStyle = anyEmpWarning
      ? '#fbbf24'
      : anyLockedSwitch
        ? '#fb7185'
        : this.areTowersBalanced
          ? '#22c55e'
          : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(24, 18, 490, 74, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${this.environmentLabel} • DIFFICULTY: MEDIUM`, 38, 36);

    ctx.fillStyle = anyEmpWarning ? '#fde047' : anyLockedSwitch ? '#fda4af' : '#e0f2fe';
    ctx.font = '800 12px monospace';
    const statusHeadline = anyEmpWarning
      ? 'WARNING: EMP PULSE CHARGING — DASH OR SHIELD!'
      : anyLockedSwitch
        ? 'EMP SURGE: LAST USED SWITCH TEMPORARILY LOCKED'
        : 'BALANCE ALL 3 WIND TOWERS WHILE DODGING FROST FRACTURES';
    ctx.fillText(statusHeadline, 38, 56);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 11px "Segoe UI", sans-serif';
    ctx.fillText('Move across brittle moving fractures & balance ROTOR/VALVE 1–3. Switches pause nearby EMPs.', 38, 76);

    // 5-Second Continuous Hold Meter (top-right, screen space)
    ctx.fillStyle = 'rgba(6, 20, 36, 0.9)';
    ctx.strokeStyle = this.areTowersBalanced ? '#22c55e' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(540, 18, 396, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px monospace';
    ctx.fillText(`ALL TOWERS GREEN HOLD (${this.balancedTowers}/${this.totalTowers}):`, 556, 38);

    ctx.fillStyle = this.areTowersBalanced ? '#4ade80' : '#38bdf8';
    ctx.font = '800 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.stabilityTimer.toFixed(1)}s / ${this.requiredHoldSeconds.toFixed(1)}s`, 920, 38);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.roundRect(556, 50, 364, 16, 8);
    ctx.fill();

    if (holdRatio > 0) {
      ctx.fillStyle = holdRatio >= 1 ? '#22c55e' : '#5eead4';
      ctx.beginPath();
      ctx.roundRect(556, 50, Math.max(12, 364 * holdRatio), 16, 8);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawTrainingOverlay(ctx) {
    const info = this.getTrainingTutorialStep();
    const holdRatio = clamp(this.stabilityTimer / this.requiredHoldSeconds, 0, 1);

    ctx.save();

    // Training Room header & step-by-step tutorial box
    ctx.fillStyle = 'rgba(6, 20, 36, 0.9)';
    ctx.strokeStyle = this.areTowersBalanced ? '#22c55e' : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(24, 18, 520, 96, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5eead4';
    ctx.font = '700 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TRAINING ROOM • DIFFICULTY: EASY • NO HAZARDS', 38, 36);

    ctx.fillStyle = this.areTowersBalanced ? '#4ade80' : '#facc15';
    ctx.font = '800 13px monospace';
    ctx.fillText(info.title, 38, 56);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = '500 12px "Segoe UI", sans-serif';
    this._drawWrappedTrainingText(ctx, info.text, 38, 76, 492, 16);

    // 3-Second Continuous Balance Stability Meter (top-right)
    ctx.fillStyle = 'rgba(6, 20, 36, 0.9)';
    ctx.strokeStyle = this.areTowersBalanced ? '#22c55e' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(566, 18, 370, 68, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px monospace';
    ctx.fillText(`TARGET HOLD (BOTH TOWERS GREEN): ${this.balancedTowers}/2`, 582, 38);

    ctx.fillStyle = this.areTowersBalanced ? '#4ade80' : '#38bdf8';
    ctx.font = '800 13px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${this.stabilityTimer.toFixed(1)}s / ${this.requiredHoldSeconds.toFixed(1)}s`, 920, 38);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.roundRect(582, 50, 338, 16, 8);
    ctx.fill();

    if (holdRatio > 0) {
      ctx.fillStyle = holdRatio >= 1 ? '#22c55e' : '#5eead4';
      ctx.beginPath();
      ctx.roundRect(582, 50, Math.max(12, 338 * holdRatio), 16, 8);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawWrappedTrainingText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let cy = y;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        line = word;
        cy += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }
}

function createLevel(index) {
  const safeIndex = Math.max(0, Math.min(LEVEL_DEFINITIONS.length - 1, index));
  const def = LEVEL_DEFINITIONS[safeIndex];
  if (def.isTutorialGrid) {
    return new TutorialGridLevel(def, safeIndex);
  }
  return new Level(def, safeIndex);
}
