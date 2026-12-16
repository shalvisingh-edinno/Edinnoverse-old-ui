/**
 * Smart Drainage — layout matches story mockup (looking down the street):
 *   [shops / houses] → [road + cars + people] → [brick | dirty water | brick]
 * Lower ultrasonic distance = higher dirty water in the drain.
 *
 * Model URLs are logical `/models/…` paths — ProjectModelsGate + LMS
 * `GET /lms/projects/files?folder=smart-drainage-monitoring` (and alsoFolders)
 * rewrite them to `/cdn-models/…` after S3 sync.
 */
import { DRAIN_MODELS } from './drainAssets';

export type DrainCameraMode = 'front' | 'drain';
export type DrainTimeOfDay = 'day' | 'night';

export const DRAIN_DISTANCE_MIN = 5;
export const DRAIN_DISTANCE_MAX = 100;
/** Start with a lower (emptier) nala so rain rise is obvious. */
export const DRAIN_DISTANCE_START = 58;

export const ROAD_LENGTH = 220;
export const ROAD_WIDTH = 9;
export const ROAD_GROUP_X = 0;

/**
 * Nala to the RIGHT of the road.
 * Two continuous brick walls with dirty water between them.
 * Long enough that fog hides the ends → reads as an infinite drain.
 */
export const NALA_CENTER_X = 7.0;
export const NALA_WIDTH = 3.4;
export const NALA_LENGTH = 220;
export const NALA_LEFT_WALL_X = NALA_CENTER_X - NALA_WIDTH / 2 - 0.2;
export const NALA_RIGHT_WALL_X = NALA_CENTER_X + NALA_WIDTH / 2 + 0.2;
export const NALA_WALL_HEIGHT = 2.15;
export const NALA_WALL_THICKNESS = 0.72;
export const NALA_BED_Y = -0.95;
/**
 * Water Y range. Full flood still below the raised wall circuit
 * (enclosure ≈ postHeight * 0.82 ≈ 1.64).
 */
export const NALA_WATER_Y_EMPTY = -0.42;
export const NALA_WATER_Y_FULL = 1.22;

export const DRAIN_FRONT_CAMERA = {
  position: [0.5, 5.6, 20] as [number, number, number],
  /** Slightly higher look so sun/moon stay in the upper sky (other Class 8 sims). */
  target: [-1.5, 2.4, -6] as [number, number, number],
  fov: 50,
  minDistance: 2,
  maxDistance: 40,
  minPolarAngle: Math.PI / 10,
  maxPolarAngle: Math.PI / 2.15,
} as const;

export const DRAIN_CLOSE_CAMERA = {
  position: [3.5, 3.6, 6] as [number, number, number],
  target: [7.0, 0.75, 0.5] as [number, number, number],
  fov: 40,
  minDistance: 1.5,
  maxDistance: 14,
  minPolarAngle: Math.PI / 12,
  maxPolarAngle: Math.PI / 2.05,
} as const;

export const DRAIN_FOG_NEAR = 55;
export const DRAIN_FOG_FAR = 160;

/** Place sun/moon ahead of Front View, above the far skyline (same helper as tank/flood/engine). */
function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = DRAIN_FRONT_CAMERA.position;
  const tgt = DRAIN_FRONT_CAMERA.target;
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

export const DRAIN_SKY_SUN_POS = skyCelestial(72, 24, -28);
export const DRAIN_SKY_MOON_POS = skyCelestial(80, 28, 26);
export const DRAIN_SKY_SUN_SIZE = 3.2;
export const DRAIN_SKY_MOON_SIZE = 2.4;

export const DRAIN_SENSOR = {
  position: [NALA_RIGHT_WALL_X - 0.1, 0, 0.8] as [number, number, number],
  postHeight: 2.0,
  armLength: 1.45,
} as const;

export function distanceToNalaWaterY(distanceCm: number): number {
  const t =
    (DRAIN_DISTANCE_MAX - Math.min(DRAIN_DISTANCE_MAX, Math.max(DRAIN_DISTANCE_MIN, distanceCm))) /
    (DRAIN_DISTANCE_MAX - DRAIN_DISTANCE_MIN);
  return NALA_WATER_Y_EMPTY + t * (NALA_WATER_Y_FULL - NALA_WATER_Y_EMPTY);
}

/** Single curb line — every shop / house shares this X. */
export const BUILDING_LINE_X = -11.5;
/** Second row behind the curb shops (fills depth on the left of the canal street). */
export const BUILDING_BACK_X = BUILDING_LINE_X - 7.2;
/**
 * Opposite (far) bank of the nala — one straight building line, well clear of the canal.
 * All face the nala / road (−X).
 */
export const OPPOSITE_BUILDING_X = NALA_RIGHT_WALL_X + 12.5;

export const DRAIN_SHOPS = [
  {
    key: 'shop-a',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X, 0, 22] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.6,
    maxLongest: 7,
  },
  {
    key: 'shop-b',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X, 0, 14] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.6,
    maxLongest: 7,
  },
  {
    key: 'snack-1',
    url: DRAIN_MODELS.snackShop,
    position: [BUILDING_LINE_X, 0, 6] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.9,
    maxLongest: 7.5,
  },
  {
    key: 'shop-c',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X, 0, -2] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.5,
    maxLongest: 6.8,
  },
  {
    key: 'mall-1',
    url: DRAIN_MODELS.mall,
    position: [BUILDING_LINE_X, 0, -12] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 6.5,
    maxLongest: 12,
  },
  {
    key: 'shop-d',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X, 0, -24] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.5,
    maxLongest: 6.8,
  },
  // Extra curb shops at uneven Z so the left side of the canal street feels filled
  {
    key: 'shop-e',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X, 0, 34] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.4,
    maxLongest: 6.5,
  },
  {
    key: 'snack-2',
    url: DRAIN_MODELS.snackShop,
    position: [BUILDING_LINE_X, 0, -18] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.7,
    maxLongest: 7.2,
  },
  {
    key: 'shop-f',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X, 0, -38] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.55,
    maxLongest: 6.9,
  },
  {
    key: 'shop-g',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_LINE_X + 0.4, 0, 9] as [number, number, number],
    rotationY: Math.PI / 2 + 0.04,
    targetHeight: 3.3,
    maxLongest: 6.4,
  },
  // Back-row buildings (random-ish stagger behind the curb line)
  {
    key: 'back-shop-1',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_BACK_X, 0, 18] as [number, number, number],
    rotationY: Math.PI / 2 - 0.06,
    targetHeight: 3.8,
    maxLongest: 7.2,
  },
  {
    key: 'back-snack-1',
    url: DRAIN_MODELS.snackShop,
    position: [BUILDING_BACK_X - 0.5, 0, 1] as [number, number, number],
    rotationY: Math.PI / 2 + 0.08,
    targetHeight: 4.1,
    maxLongest: 7.8,
  },
  {
    key: 'back-shop-2',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_BACK_X, 0, -8] as [number, number, number],
    rotationY: Math.PI / 2,
    targetHeight: 3.45,
    maxLongest: 6.6,
  },
  {
    key: 'back-mall-1',
    url: DRAIN_MODELS.mall,
    position: [BUILDING_BACK_X - 1.2, 0, -28] as [number, number, number],
    rotationY: Math.PI / 2 - 0.05,
    targetHeight: 7.2,
    maxLongest: 13,
  },
  {
    key: 'back-shop-3',
    url: DRAIN_MODELS.shop,
    position: [BUILDING_BACK_X + 0.3, 0, 28] as [number, number, number],
    rotationY: Math.PI / 2 + 0.1,
    targetHeight: 3.7,
    maxLongest: 7,
  },
] as const;

export const DRAIN_APARTMENTS = [
  {
    position: [BUILDING_LINE_X, 0, 42] as [number, number, number],
    rotationY: Math.PI / 2,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 11,
    maxFootprint: 10,
  },
  {
    position: [BUILDING_LINE_X, 0, 30] as [number, number, number],
    rotationY: Math.PI / 2 + 0.03,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 10.2,
    maxFootprint: 9.5,
  },
  {
    position: [BUILDING_LINE_X, 0, -32] as [number, number, number],
    rotationY: Math.PI / 2 - 0.04,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 11,
    maxFootprint: 10,
  },
  {
    position: [BUILDING_BACK_X - 0.8, 0, 12] as [number, number, number],
    rotationY: Math.PI / 2 + 0.07,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 9.5,
    maxFootprint: 9,
  },
  {
    position: [BUILDING_BACK_X - 1.5, 0, -16] as [number, number, number],
    rotationY: Math.PI / 2,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 12,
    maxFootprint: 11,
  },
  {
    position: [BUILDING_LINE_X - 0.6, 0, -46] as [number, number, number],
    rotationY: Math.PI / 2 + 0.05,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 10.5,
    maxFootprint: 9.8,
  },
] as const;

/**
 * Far bank — single aligned row, farther from the canal (same X + same facing).
 * Even Z spacing so it reads as one street line.
 */
export const DRAIN_OPPOSITE_SHOPS = [
  {
    key: 'opp-shop-a',
    url: DRAIN_MODELS.shop,
    position: [OPPOSITE_BUILDING_X, 0, 36] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.5,
    maxLongest: 6.8,
  },
  {
    key: 'opp-shop-b',
    url: DRAIN_MODELS.shop,
    position: [OPPOSITE_BUILDING_X, 0, 26] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.6,
    maxLongest: 7,
  },
  {
    key: 'opp-snack-1',
    url: DRAIN_MODELS.snackShop,
    position: [OPPOSITE_BUILDING_X, 0, 16] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.9,
    maxLongest: 7.4,
  },
  {
    key: 'opp-shop-c',
    url: DRAIN_MODELS.shop,
    position: [OPPOSITE_BUILDING_X, 0, 6] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.45,
    maxLongest: 6.6,
  },
  {
    key: 'opp-mall-1',
    url: DRAIN_MODELS.mall,
    position: [OPPOSITE_BUILDING_X, 0, -6] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 6.5,
    maxLongest: 11,
  },
  {
    key: 'opp-shop-d',
    url: DRAIN_MODELS.shop,
    position: [OPPOSITE_BUILDING_X, 0, -18] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.55,
    maxLongest: 6.8,
  },
  {
    key: 'opp-snack-2',
    url: DRAIN_MODELS.snackShop,
    position: [OPPOSITE_BUILDING_X, 0, -28] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.8,
    maxLongest: 7.2,
  },
  {
    key: 'opp-shop-e',
    url: DRAIN_MODELS.shop,
    position: [OPPOSITE_BUILDING_X, 0, -38] as [number, number, number],
    rotationY: -Math.PI / 2,
    targetHeight: 3.5,
    maxLongest: 6.7,
  },
] as const;

export const DRAIN_OPPOSITE_APARTMENTS = [
  {
    position: [OPPOSITE_BUILDING_X, 0, 46] as [number, number, number],
    rotationY: -Math.PI / 2,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 10.5,
    maxFootprint: 9.5,
  },
  {
    position: [OPPOSITE_BUILDING_X, 0, -48] as [number, number, number],
    rotationY: -Math.PI / 2,
    modelUrl: DRAIN_MODELS.apartment,
    targetHeight: 11,
    maxFootprint: 10,
  },
] as const;

const DUST = '/models/automatic-dustbin';

export const DRAIN_PEOPLE = [
  {
    id: 'verma',
    url: `${DUST}/gentleman_reading_news_paper.glb`,
    position: [-5.6, 0, 5] as [number, number, number],
    yaw: 0.15,
    height: 1.72,
    keepPositions: false,
  },
  {
    id: 'resident-a',
    url: `${DUST}/sophia_animated_003_-_animated_3d_woman.glb`,
    position: [-5.4, 0, -3] as [number, number, number],
    yaw: Math.PI + 0.2,
    height: 1.65,
    keepPositions: false,
  },
  {
    id: 'resident-b',
    url: `${DUST}/low_poly_business_girl_002.glb`,
    position: [-5.8, 0, 14] as [number, number, number],
    yaw: -0.1,
    height: 1.62,
    keepPositions: false,
  },
  {
    id: 'pair',
    url: `${DUST}/two_people_met.glb`,
    position: [-5.2, 0, -12] as [number, number, number],
    yaw: Math.PI / 2,
    height: 1.7,
    keepPositions: true,
  },
] as const;

export const DRAIN_DRIVING_CARS = [
  {
    laneX: -1.8,
    startZ: -16,
    speed: 4.0,
    direction: 1 as const,
    modelUrl: DRAIN_MODELS.car,
  },
  {
    laneX: 1.6,
    startZ: 18,
    speed: 3.6,
    direction: -1 as const,
    modelUrl: DRAIN_MODELS.carAlt,
  },
] as const;

export const DRAIN_STALLED_CAR = {
  position: [0.6, 0, -1] as [number, number, number],
  rotationY: Math.PI * 0.06,
  modelUrl: DRAIN_MODELS.car,
  size: 2.4,
} as const;

/** Green trees like the first drain-side row (realistic only). */
const GREEN_TREE_KINDS = [
  { url: DRAIN_MODELS.tree, height: 2.5 },
  { url: DRAIN_MODELS.treeDetail, height: 2.9 },
  { url: DRAIN_MODELS.mangoTree, height: 3.0 },
  { url: DRAIN_MODELS.palmTree, height: 3.4 },
] as const;

type DrainTreeSpot = {
  url: string;
  position: [number, number, number];
  height: number;
  scale: number;
};

function buildTreeRow(
  kinds: readonly { url: string; height: number }[],
  x: number,
  zStart: number,
  zEnd: number,
  spacing: number,
  phase = 0,
): DrainTreeSpot[] {
  const spots: DrainTreeSpot[] = [];
  let i = 0;
  for (let z = zStart; z <= zEnd; z += spacing) {
    const kind = kinds[(i + phase) % kinds.length]!;
    spots.push({
      url: kind.url,
      position: [x, 0, z],
      height: kind.height,
      scale: 0.95 + (i % 3) * 0.05,
    });
    i += 1;
  }
  return spots;
}

/** Keep trees inside fog so we don't clone dozens past the far plane. */
const TREE_SPAN = Math.min(NALA_LENGTH / 2 - 8, DRAIN_FOG_FAR * 0.55);

/**
 * Green trees along both drain banks.
 * Placed just outside the brick walls — not on the road center.
 */
export const DRAIN_TREES = [
  ...buildTreeRow(GREEN_TREE_KINDS, NALA_LEFT_WALL_X - 1.55, -TREE_SPAN, TREE_SPAN, 11, 0),
  // Trees along far bank, between canal wall and the distant building line
  ...buildTreeRow(GREEN_TREE_KINDS, NALA_RIGHT_WALL_X + 2.4, -TREE_SPAN + 4, TREE_SPAN, 12, 1),
  ...buildTreeRow(GREEN_TREE_KINDS, OPPOSITE_BUILDING_X - 3.2, -TREE_SPAN + 2, TREE_SPAN, 11, 0),
];

/** Behind shops / apartments (past the street-side back building row). */
export const DRAIN_BACKDROP_TREES = [
  ...buildTreeRow(GREEN_TREE_KINDS, BUILDING_BACK_X - 5.5, -TREE_SPAN, TREE_SPAN, 12, 2),
  ...buildTreeRow(GREEN_TREE_KINDS, OPPOSITE_BUILDING_X + 6.5, -TREE_SPAN + 3, TREE_SPAN, 13, 0),
];
