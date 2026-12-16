import type { SceneryPlacement } from '@/features/diy/shared/simulation/environment';

export type FloodCameraMode = 'front' | 'canal' | 'sensor' | 'lifeguard';
export type FloodTimeOfDay = 'day' | 'night';
export type FloodStage = 'safe' | 'caution' | 'critical';

/** Ultrasonics read distance-to-water (cm). Lower = higher water. */
export const FLOOD_DISTANCE_MIN = 5;
export const FLOOD_DISTANCE_MAX = 100;
/** Start at lowest water (max ultrasonic distance). */
export const FLOOD_DISTANCE_START = 100;

/** Yellow / Warning settle target for Low Wave (mid of yellow band). */
export function floodWarningSettleCm(threshold: number) {
  return threshold + 10;
}

/** Ease-in-out for flood coverage ramp (Phase 4). */
export function floodEaseInOut(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/** Guard reaction driven by LED stage — not by which tool was pressed. */
export type FloodGuardMode = 'patrol' | 'warning' | 'critical' | 'evac' | 'safeReturn';

/** Critical alert timeline (seconds from Red LED / buzzer). */
export const FLOOD_ALERT_TIMELINE = {
  signalSeconds: 5.5,
  guardLeaveAfterClearSeconds: 2.5,
  emptyBeachPauseSeconds: 2.2,
  floodCoverSeconds: 3.0,
} as const;

export const FLOOD_FRONT_CAMERA = {
  /**
   * Beach corridor with enough sky band for far sun/moon (same idea as
   * color-sort / engine — look toward the horizon, not straight at the sand).
   */
  position: [6.0, 6.2, 13.8] as [number, number, number],
  target: [7.0, 3.4, -6] as [number, number, number],
  fov: 42,
  minDistance: 5,
  /** Allow this opening pull-back; still clamps before a far bird’s-eye. */
  maxDistance: 18,
  minPolarAngle: 0.72,
  maxPolarAngle: Math.PI / 2 - 0.08,
} as const;

export const FLOOD_CANAL_CAMERA = {
  position: [8, 3.4, 8] as [number, number, number],
  target: [5, 1.2, 2] as [number, number, number],
  fov: 40,
  minDistance: 2.5,
  maxDistance: 16,
  minPolarAngle: 0.45,
  maxPolarAngle: Math.PI / 2 - 0.06,
} as const;

/** Close-up of the ultrasonic enclosure on the distribution pole. */
export const FLOOD_SENSOR_CAMERA = {
  position: [-1.4, 3.35, 6.4] as [number, number, number],
  target: [-3.85, 3.1, 4.65] as [number, number, number],
  fov: 36,
  minDistance: 1.2,
  maxDistance: 8,
  minPolarAngle: 0.35,
  maxPolarAngle: Math.PI / 2 - 0.05,
} as const;

/** Close-up of the beach lifeguard (whistle / patrol). */
export const FLOOD_LIFEGUARD_CAMERA = {
  position: [9.6, 2.15, 9.8] as [number, number, number],
  target: [7.2, 1.25, 6.5] as [number, number, number],
  fov: 34,
  minDistance: 1.4,
  maxDistance: 10,
  minPolarAngle: 0.4,
  maxPolarAngle: Math.PI / 2 - 0.05,
} as const;

/**
 * Far sky disc placement — same formula as color-sort / engine.
 * `side > 0` pushes over the sea (left of shore) in the front view.
 */
function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = FLOOD_FRONT_CAMERA.position;
  const tgt = FLOOD_FRONT_CAMERA.target;
  const vx = tgt[0] - cam[0];
  const vy = tgt[1] - cam[1];
  const vz = tgt[2] - cam[2];
  const len = Math.hypot(vx, vy, vz) || 1;
  const fx = vx / len;
  const fy = vy / len;
  const fz = vz / len;
  const rx = fz;
  const rz = -fx;
  const rLen = Math.hypot(rx, rz) || 1;
  return [
    tgt[0] + fx * distance + (rx / rLen) * side,
    tgt[1] + height + fy * distance * 0.12,
    tgt[2] + fz * distance + (rz / rLen) * side,
  ];
}

/** Compact far-sky sun over the sea — matches color-sort / engine scale. */
export const FLOOD_SKY_SUN_POS = skyCelestial(64, 18, 12);
/** Compact far-sky moon over the sea. */
export const FLOOD_SKY_MOON_POS = skyCelestial(72, 22, 10);
export const FLOOD_SKY_SUN_SIZE = 2.6;
export const FLOOD_SKY_MOON_SIZE = 2.0;

/** Map ultrasonic cm → flood water height (sea rises against the shore). */
export function distanceToWaterSurfaceY(distanceCm: number): number {
  const t =
    1 -
    (Math.min(FLOOD_DISTANCE_MAX, Math.max(FLOOD_DISTANCE_MIN, distanceCm)) -
      FLOOD_DISTANCE_MIN) /
      (FLOOD_DISTANCE_MAX - FLOOD_DISTANCE_MIN);
  // Calm sea is already visible; critical reads as heavy flood against the shore.
  return 0.28 + t * 0.72;
}

/** @deprecated use distanceToWaterSurfaceY */
export const distanceToWaterY = distanceToWaterSurfaceY;

/** River corridor half-width (water edge). Banks sit just outside this. */
export const CANAL_HALF_WIDTH = 2.0;
/** Extend past the front camera so the river reads as continuing forward. */
export const CANAL_Z_START = 38;
export const CANAL_Z_END = -72;

/** Water fill — bank to bank inside the corridor. */
export const CANAL_WATER_WIDTH = CANAL_HALF_WIDTH * 1.88;
export const CANAL_WATER_LENGTH = Math.abs(CANAL_Z_START - CANAL_Z_END) + 1.5;

/**
 * Beach shoreline — single stone wall.
 * Sea is on the LEFT (x < 0); town / trees / people on the RIGHT (x > 0).
 */
export const SHORE_X = 0;
export const BEACH_X_START = SHORE_X + 1.1;
/** Land ends before open far-right; sea is the opposite side of the stones. */
export const SEA_X_START = SHORE_X - 0.35;
/** Wide enough to cover the sand disc on the open-sea side (no bare ground behind water). */
export const SEA_WIDTH = 130;
export const SEA_SURFACE_Y = 0.22;
/** Midpoint of the sandy town strip (right of stones). */
export const COAST_X = BEACH_X_START + 7;

export type RiverBankSpot = {
  position: [number, number, number];
  rotationY: number;
  size: number;
};

function bankHash(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Scatter props along +Z on a fixed X shore line (deterministic jitter). */
function buildShoreLine(
  xBase: number,
  step: number,
  sizeBase: number,
  sizeSpread: number,
  seed: number,
  xJitter = 0.28,
): RiverBankSpot[] {
  const spots: RiverBankSpot[] = [];
  let i = 0;
  for (let z = CANAL_Z_START; z >= CANAL_Z_END - 0.01; z -= step) {
    const j = bankHash(i * 7.1 + seed * 19);
    const j2 = bankHash(i * 11.3 + seed * 5);
    spots.push({
      position: [
        xBase + (j - 0.5) * xJitter,
        0,
        z + (j2 - 0.5) * 0.28,
      ],
      rotationY: j * Math.PI * 2,
      size: sizeBase * (0.72 + j * sizeSpread),
    });
    i += 1;
  }
  return spots;
}

function clamp01(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * Natural rock scatter near the sea — clumps of big stones, sparse small ones,
 * not a straight seawall line.
 */
function buildSeaRocks(count: number, seed: number): RiverBankSpot[] {
  const spots: RiverBankSpot[] = [];
  const zSpan = CANAL_Z_START - CANAL_Z_END;

  for (let i = 0; i < count; i++) {
    const a = bankHash(i * 3.7 + seed * 13.1);
    const b = bankHash(i * 9.2 + seed * 4.4);
    const c = bankHash(i * 5.5 + seed * 8.8);
    const d = bankHash(i * 11.9 + seed * 2.1);
    const e = bankHash(i * 17.3 + seed * 6.6);

    // Bias Z into a few denser "headland" clusters.
    const cluster = Math.floor(a * 5);
    const clusterCenters = [0.12, 0.32, 0.48, 0.68, 0.86];
    const centerT = clusterCenters[cluster] ?? 0.5;
    const zT = clamp01(centerT + (b - 0.5) * 0.22 + (c - 0.5) * 0.08, 0.02, 0.98);
    const z = CANAL_Z_START - zT * zSpan;

    // Near sea: mostly water-side + a little on wet sand (not a single X line).
    const towardSea = d < 0.72;
    const x = towardSea
      ? SHORE_X - (0.4 + e * 4.8 + b * 1.6)
      : SHORE_X + (0.3 + e * 1.8 + c * 0.9);

    // Heavy piles in clusters; smaller pebbles when sparse / far into water.
    const inPile = Math.abs(zT - centerT) < 0.07 && a > 0.35;
    const farInWater = x < SHORE_X - 3.2;
    let size: number;
    if (inPile && !farInWater) {
      size = 1.7 + c * 1.5; // heavy stones
    } else if (farInWater || d > 0.78) {
      size = 0.45 + e * 0.7; // small stones
    } else {
      size = 0.85 + b * 1.1; // medium mix
    }

    // Skip some so density is uneven (gaps between clumps).
    if (a < 0.12 && !inPile) continue;

    spots.push({
      position: [x, 0, z + (c - 0.5) * 1.4],
      rotationY: a * Math.PI * 2,
      size,
    });
  }
  return spots;
}

/**
 * Stones near the sea — irregular clumps (heavy + small), not a straight line.
 */
export const RIVER_ROCKS: RiverBankSpot[] = [
  ...buildSeaRocks(95, 1),
  ...buildSeaRocks(55, 7),
];
/** Clover / flowers only on the land side of the stones. */
export const RIVER_CLOVER: RiverBankSpot[] = [
  ...buildShoreLine(SHORE_X + 1.6, 1.4, 0.95, 0.18, 5, 0.35),
  ...buildShoreLine(COAST_X - 1.5, 1.8, 0.9, 0.16, 6, 0.4),
];

export const RIVER_FLOWERS: RiverBankSpot[] = [
  ...buildShoreLine(SHORE_X + 2.4, 2.2, 0.8, 0.22, 9, 0.4),
  ...buildShoreLine(COAST_X + 0.5, 2.5, 0.75, 0.2, 10, 0.45),
];

export function stageFromLeds(green: boolean, yellow: boolean, red: boolean): FloodStage {
  if (red) return 'critical';
  if (yellow) return 'caution';
  if (green) return 'safe';
  return 'safe';
}

/** Scattered beach trees — kept clear of the lifeguard truck pad. */
export const FLOOD_TREES = {
  stylized: [
    { position: [31.0, 0, 6], rotationY: -0.4, size: 5.6 },
    { position: [22.5, 0, -42], rotationY: 0.9, size: 5.9 },
    { position: [4.8, 0, -38], rotationY: -0.2, size: 5.4 },
    { position: [9.8, 0, -55], rotationY: 0.55, size: 5.7 },
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    { position: [24.0, 0, -48], rotationY: -0.7, size: 6.2 },
    { position: [7.0, 0, -48], rotationY: -1.1, size: 6.4 },
    { position: [21.5, 0, -3], rotationY: 0.45, size: 5.8 },
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    // Cleared — large leafy plants blocked the shore / guard view.
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    { position: [26.0, 0, 16], rotationY: -0.25, size: 4.8 },
    { position: [6.5, 0, -28], rotationY: 0.7, size: 5.0 },
  ] as const satisfies readonly SceneryPlacement[],
} as const;

/**
 * Beach palms + coastal trees — irregular scatter on the sand.
 */
export type FloodRiverTreeSpot = {
  url: string;
  position: [number, number, number];
  size: number;
  rotationY: number;
};

export const FLOOD_RIVER_TREES: FloodRiverTreeSpot[] = [
  { url: 'palmTree', position: [29.5, 0, -12], size: 5.5, rotationY: 0.3 },
  { url: 'palmTree', position: [23.5, 0, 6], size: 5.7, rotationY: -1.0 },
  { url: 'palmTree', position: [7.2, 0, -52], size: 5.2, rotationY: -0.8 },
  { url: 'palmTree', position: [11.0, 0, -40], size: 5.3, rotationY: -0.2 },
  { url: 'palmTree', position: [6.8, 0, -58], size: 5.6, rotationY: 0.5 },
  { url: 'realTree', position: [24.5, 0, -50], size: 4.9, rotationY: -0.55 },
  { url: 'realTree', position: [27.0, 0, -36], size: 5.1, rotationY: 0.25 },
  { url: 'realTree', position: [10.2, 0, -50], size: 5.0, rotationY: -0.4 },
  { url: 'realTreeDetail', position: [14.0, 0, -44], size: 4.1, rotationY: -0.95 },
  { url: 'treeGrove', position: [28.0, 0, -26], size: 4.4, rotationY: 0.4 },
  { url: 'treeGrove', position: [7.2, 0, -35], size: 4.6, rotationY: -0.3 },
];

/**
 * Lifeguard trucks (canal-fence.glb is the truck model) — aligned pad, clear of people/trees.
 */
export const FLOOD_LIFEGUARD_TRUCKS = [
  { position: [15.5, 0, 5.5] as [number, number, number], rotationY: Math.PI / 2, size: 5.8 },
  { position: [15.5, 0, -2.5] as [number, number, number], rotationY: Math.PI / 2, size: 5.8 },
] as const;

/**
 * PSX beach-pack props (loungers / chairs) — CDN via LMS files API.
 * Palms inside the pack are hidden in BeachPackProps so they don't block the shore.
 */
export type FloodBeachPackSpot = {
  position: [number, number, number];
  rotationY: number;
  size: number;
};

export const FLOOD_BEACH_PACKS: readonly FloodBeachPackSpot[] = [
  { position: [9.2, 0, -6.5], rotationY: 0.55, size: 5.4 },
  { position: [19.8, 0, -8.5], rotationY: -0.85, size: 5.8 },
];

/**
 * Apartment buildings — mid-beach + inland cluster.
 */
export const FLOOD_BUILDINGS = [
  { position: [26.5, 0, -5], rotationY: -Math.PI / 2 + 0.1, size: 10.2 },
  { position: [30.0, 0, 5], rotationY: -Math.PI / 2 - 0.08, size: 9.8 },
  { position: [44, 0, -8], rotationY: -Math.PI / 2 - 0.12, size: 11.5 },
  { position: [46.5, 0, -20], rotationY: -Math.PI / 2 + 0.08, size: 12.2 },
] as const satisfies readonly SceneryPlacement[];

/** Houses — mid-beach + far inland. */
export const FLOOD_OLD_BUILDINGS = [
  { position: [28.5, 0, -14], rotationY: -Math.PI / 2 + 0.06, size: 8.6 },
  { position: [45, 0, -32], rotationY: -Math.PI / 2 - 0.05, size: 9.2 },
] as const satisfies readonly SceneryPlacement[];

/**
 * Monitoring station — lifeguard patrol on open sand near the shore.
 */
export const FLOOD_STATION = {
  /** Lifeguard start — mid beach so Coastal Overview frames them clearly. */
  officer: [7.2, 0, 6.5] as [number, number, number],
  officerYaw: Math.PI * 0.35,
  /** Second patrol point along the beach. */
  officerPatrolEnd: [6.0, 0, -2.5] as [number, number, number],
  /** Inland shelter when evacuating (last to leave). */
  officerShelter: [42.0, 0, -6] as [number, number, number],
} as const;

/** Distribution pole + weatherproof circuit box standing in the sea. */
export const FLOOD_POLE = {
  position: [-4.2, 0, 4.5] as [number, number, number],
  rotationY: 0.35,
  size: 9.2,
  /** Enclosure mount — a bit lower on the shaft so Coastal Overview reads it clearly. */
  boxY: 2.75,
  /** Pull flush against the pole (was floating out at 0.42). */
  boxX: 0.26,
  boxZ: 0,
  /**
   * Open front faces shore / camera (+X in pole space).
   * Enclosure local +Z is the circuit face.
   */
  boxRotationY: Math.PI / 2,
} as const;

/**
 * Walking beach people — patrol the coast; flee inland to houses on rain / critical.
 */
export const FLOOD_RIVER_PEOPLE_MODELS = {
  walkerA: '/models/visitor-counter/walking_2.glb?v=walk-1',
  walkerB: '/models/visitor-counter/brandon_walking.glb?v=walk-restore-1',
  walkerC: '/models/visitor-counter/nathan_walking_man.glb?v=walk-restore-1',
} as const;

export type FloodRiverPersonSpot = {
  id: string;
  url: string;
  height: number;
  /** Bank patrol start. */
  home: [number, number, number];
  /** Bank patrol end. */
  patrolEnd: [number, number, number];
  /** Shelter near a building when fleeing rain / flood. */
  shelter: [number, number, number];
};

export const FLOOD_RIVER_PEOPLE: FloodRiverPersonSpot[] = [
  {
    id: 'p1',
    url: FLOOD_RIVER_PEOPLE_MODELS.walkerA,
    height: 1.62,
    home: [5.5, 0, 14],
    patrolEnd: [8.2, 0, 9],
    shelter: [42.5, 0, -8],
  },
  {
    id: 'p2',
    url: FLOOD_RIVER_PEOPLE_MODELS.walkerB,
    height: 1.68,
    // Clear of lifeguard trucks — patrols open sand toward the shore.
    home: [9.2, 0, 12],
    patrolEnd: [11.0, 0, 7.5],
    shelter: [45.0, 0, -19],
  },
  {
    id: 'p3',
    url: FLOOD_RIVER_PEOPLE_MODELS.walkerC,
    height: 1.64,
    home: [4.9, 0, -8],
    patrolEnd: [8.5, 0, -14],
    shelter: [43.0, 0, -9],
  },
  {
    id: 'p4',
    url: FLOOD_RIVER_PEOPLE_MODELS.walkerA,
    height: 1.6,
    home: [8.2, 0, -18],
    patrolEnd: [6.4, 0, -26],
    shelter: [44.0, 0, -31],
  },
  {
    id: 'p5',
    url: FLOOD_RIVER_PEOPLE_MODELS.walkerB,
    height: 1.66,
    home: [7.8, 0, -28],
    patrolEnd: [10.0, 0, -32],
    shelter: [45.5, 0, -21],
  },
  {
    id: 'p6',
    url: FLOOD_RIVER_PEOPLE_MODELS.walkerC,
    height: 1.63,
    home: [5.8, 0, -30],
    patrolEnd: [7.2, 0, -36],
    shelter: [44.2, 0, -32],
  },
];
/** Fewer lights dotted across the beach. */
export const FLOOD_LIGHT_POLES = [
  { x: 22.0, y: 0, z: 14, yaw: Math.PI },
  { x: 10.5, y: 0, z: -16, yaw: Math.PI },
  { x: 9.0, y: 0, z: -30, yaw: Math.PI },
] as const;
