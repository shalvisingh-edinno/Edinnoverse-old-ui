import { ENV_MODELS } from '@/features/diy/shared/simulation/environment/gltfFit';


export type PackageColor = 'red' | 'green' | 'blue';

export type ColorSortStoryStep =
  | 'idle'
  | 'feeding'
  | 'sensing'
  | 'sorting'
  | 'dropped';

/** Stations in travel order: machine → belt end. */
export const PACKAGE_COLORS: PackageColor[] = ['red', 'green', 'blue'];

export const COLOR_HEX: Record<PackageColor, string> = {
  red: '#ef4444',
  green: '#22c55e',
  blue: '#3b82f6',
};

export const BIN_ANGLES: Record<PackageColor, number> = {
  red: 40,
  green: 90,
  blue: 140,
};

export const COLOR_LABEL: Record<PackageColor, string> = {
  red: 'RED',
  green: 'GREEN',
  blue: 'BLUE',
};

/** Light poles around the factory yard — lamps glow only at night. */
export const LIGHT_POLE_SPOTS = [
  { x: -9.5, y: 0, z: -11, yaw: Math.PI * 0.15 },
  { x: 9.5, y: 0, z: -11, yaw: -Math.PI * 0.15 },
  { x: -11, y: 0, z: 2, yaw: Math.PI * 0.5 },
  { x: 11, y: 0, z: 2, yaw: -Math.PI * 0.5 },
] as const;

/**
 * Yard trees — same layout as before, pushed farther out for more space.
 */
export const FACTORY_YARD_TREES = {
  stylized: [
    { position: [-16, 0, -10] as [number, number, number], rotationY: 0.3, size: 6.5 },
    { position: [16, 0, -9] as [number, number, number], rotationY: -0.5, size: 7 },
    { position: [-17.5, 0, 7] as [number, number, number], rotationY: 1.0, size: 6.2 },
    { position: [17.5, 0, 9] as [number, number, number], rotationY: -0.8, size: 6.8 },
    { position: [-12, 0, 23] as [number, number, number], rotationY: 0.5, size: 6.4 },
    { position: [12, 0, 24] as [number, number, number], rotationY: -0.35, size: 6.6 },
  ],
  mango: [
    { position: [-19, 0, 0] as [number, number, number], rotationY: 0.6, size: 7.5 },
    { position: [19, 0, -2] as [number, number, number], rotationY: -1.0, size: 8 },
    { position: [-15.5, 0, 14] as [number, number, number], rotationY: 0.2, size: 7.2 },
    { position: [16, 0, 15] as [number, number, number], rotationY: -0.4, size: 7.6 },
    { position: [-10, 0, 27] as [number, number, number], rotationY: 0.9, size: 7.4 },
    { position: [10.5, 0, 28] as [number, number, number], rotationY: -0.7, size: 7.8 },
  ],
  monstera: [
    { position: [-14, 0, -15] as [number, number, number], rotationY: -0.4, size: 4 },
    { position: [14.5, 0, -15.5] as [number, number, number], rotationY: 0.7, size: 4.2 },
    { position: [0, 0, 17] as [number, number, number], rotationY: 0.15, size: 3.9 },
    { position: [-5.5, 0, 25] as [number, number, number], rotationY: -0.5, size: 4.1 },
    { position: [6, 0, 25.5] as [number, number, number], rotationY: 0.4, size: 4 },
  ],
  animate: [
    { position: [15.5, 0, 3] as [number, number, number], rotationY: 0.4, size: 5.5 },
    { position: [-16, 0, 2.5] as [number, number, number], rotationY: -0.6, size: 5.2 },
    { position: [0, 0, 30] as [number, number, number], rotationY: 0.2, size: 5.6 },
  ],
} as const;

/**
 * Realistic common-API trees — original spots with more breathing room.
 */
export const FACTORY_YARD_REAL_TREES = [
  { url: ENV_MODELS.realTree, position: [-19, 0, 17] as [number, number, number], height: 4.2, yaw: 0.3 },
  { url: ENV_MODELS.realTree, position: [19.5, 0, 18] as [number, number, number], height: 4.5, yaw: -0.5 },
  { url: ENV_MODELS.realTree, position: [-8, 0, 31] as [number, number, number], height: 4.0, yaw: 0.8 },
  { url: ENV_MODELS.realTree, position: [8.5, 0, 32] as [number, number, number], height: 4.3, yaw: -0.2 },
  { url: ENV_MODELS.realTreeDetail, position: [-21, 0, 10] as [number, number, number], height: 3.4, yaw: 0.5 },
  { url: ENV_MODELS.realTreeDetail, position: [21, 0, 11] as [number, number, number], height: 3.6, yaw: -0.7 },
  { url: ENV_MODELS.realTreeDetail, position: [-2.5, 0, 29] as [number, number, number], height: 3.2, yaw: 1.1 },
  { url: ENV_MODELS.palmTree, position: [-16.5, 0, 24] as [number, number, number], height: 4.6, yaw: 0.2 },
  { url: ENV_MODELS.palmTree, position: [17, 0, 25] as [number, number, number], height: 4.2, yaw: -0.4 },
  { url: ENV_MODELS.treeGrove, position: [0, 0, 36] as [number, number, number], height: 3.8, yaw: 0.15 },
] as const;

/** Side neighbor buildings (common `building_06`) — fronts face the factory yard. */
export const FACTORY_YARD_BUILDINGS = [
  { position: [-22, 0, -6] as [number, number, number], rotationY: Math.PI / 2, size: 14 },
  { position: [-23, 0, 8] as [number, number, number], rotationY: Math.PI / 2 + 0.08, size: 13 },
  { position: [22, 0, -4] as [number, number, number], rotationY: -Math.PI / 2, size: 15 },
  { position: [23, 0, 10] as [number, number, number], rotationY: -Math.PI / 2, size: 14 },
] as const;

export const FACTORY_YARD_OLD_BUILDINGS = [
  { position: [-24, 0, -16] as [number, number, number], rotationY: Math.PI / 2, size: 12 },
  { position: [24, 0, -14] as [number, number, number], rotationY: -Math.PI / 2, size: 11 },
] as const;

/** Exactly 3 gray abandoned buildings behind the factory — front faces camera (90°). */
export const FACTORY_YARD_ABANDONED_BUILDINGS = [
  { position: [-14, 0, 34] as [number, number, number], rotationY: Math.PI / 2, size: 13 },
  { position: [0, 0, 36] as [number, number, number], rotationY: Math.PI / 2, size: 15 },
  { position: [14, 0, 34] as [number, number, number], rotationY: Math.PI / 2, size: 13 },
] as const;

/** Same mall + snack shop GLBs as the hospital exterior (temperature-monitor API). */
export const HOSPITAL_SHOP_MODELS = {
  mall: '/models/temperature-monitor/shopping_mall.glb',
  shop: '/models/temperature-monitor/dagashiya_shop.glb',
} as const;

export const FACTORY_YARD_SHOPS = [
  {
    key: 'mall',
    url: HOSPITAL_SHOP_MODELS.mall,
    targetHeight: 5.8,
    maxLongest: 11,
    position: [16.5, 0, -1.5] as [number, number, number],
    rotationY: -Math.PI / 2,
  },
  {
    key: 'shop',
    url: HOSPITAL_SHOP_MODELS.shop,
    targetHeight: 3.4,
    maxLongest: 5.5,
    position: [-15.5, 0, -2.5] as [number, number, number],
    rotationY: Math.PI / 2,
  },
] as const;

/**
 * Outdoor yard people — same animated GLBs as parking / dustbin sims
 * (`automatic-dustbin` LMS folder). Clear of factory, shops, poles, trees.
 */
export const FACTORY_YARD_PEOPLE_MODELS = {
  sophia: '/models/automatic-dustbin/sophia_animated_003_-_animated_3d_woman.glb',
  pair: '/models/automatic-dustbin/two_people_met.glb',
  gentleman: '/models/automatic-dustbin/gentleman_reading_news_paper.glb',
  girl: '/models/automatic-dustbin/low_poly_business_girl_002.glb',
} as const;

export const FACTORY_YARD_PEOPLE = [
  // Snack shop (left) — tucked by the storefront, not in the open plaza
  {
    id: 'shop-girl',
    url: FACTORY_YARD_PEOPLE_MODELS.girl,
    position: [-13.8, 0, -3.2] as [number, number, number],
    yaw: Math.PI * 0.5,
    height: 1.58,
  },
  // Shopping mall (right)
  {
    id: 'mall-sophia',
    url: FACTORY_YARD_PEOPLE_MODELS.sophia,
    position: [14.2, 0, -3.5] as [number, number, number],
    yaw: -Math.PI * 0.45,
    height: 1.62,
  },
  {
    id: 'mall-pair',
    url: FACTORY_YARD_PEOPLE_MODELS.pair,
    position: [14.8, 0, -0.8] as [number, number, number],
    yaw: -Math.PI * 0.55,
    height: 1.7,
    keepPositions: true,
  },
  // Factory front corner near the mall side
  {
    id: 'factory-gentleman',
    url: FACTORY_YARD_PEOPLE_MODELS.gentleman,
    position: [10.5, 0, -8.5] as [number, number, number],
    yaw: -Math.PI * 0.25,
    height: 1.68,
  },
] as const;

/** Wall lights inside the factory — on at night, aimed into the work floor. */
export const WALL_LIGHT_SPOTS = [
  { x: -5.8, y: 3.4, z: -1.2, yaw: Math.PI * 0.5 },
  { x: -5.8, y: 3.4, z: 2.4, yaw: Math.PI * 0.5 },
  { x: 5.8, y: 3.4, z: -1.2, yaw: -Math.PI * 0.5 },
  { x: 5.8, y: 3.4, z: 2.4, yaw: -Math.PI * 0.5 },
  { x: -1.5, y: 3.5, z: -4.6, yaw: 0 },
  { x: 1.5, y: 3.5, z: -4.6, yaw: 0 },
] as const;

export const MODEL_FIT = {
  /** Larger shell so the belt / crates / worker sit inside with room to spare. */
  factoryLongest: 18,
  /** Slightly smaller teal machine + belt. */
  conveyorLongest: 3.55,
  crateLongest: 0.82,
  /** Belt packages — small enough that many stack in a crate. */
  packageLongest: 0.2,
  packageSettled: 0.14,
  sensorLongest: 0.14,
  workerHeight: 1.5,
  ambientWorkersHeight: 1.45,
  lightPoleHeight: 5.4,
  wallLightLongest: 0.55,
  /** Aperture truck + container pack — yard loading area. */
  truckLongest: 6.0,
  /** 20ft shipping container — exterior stacks. */
  containerOutsideLongest: 4.6,
  /** Compact containers — keep clear of workers-animated wooden frames. */
  containerInsideLongest: 2.0,
  /** Truck clear of workers-animated crews. */
  truckInsideLongest: 2.85,
} as const;

/**
 * Truck + shipping containers outside — pulled clear of the front facade
 * so nothing clips into doors / walls, and spaced so they don't overlap.
 */
export const FACTORY_YARD_TRUCKS = [
  {
    id: 'yard-truck',
    position: [8.8, 0, -15.5] as [number, number, number],
    rotationY: -Math.PI * 0.08,
    size: MODEL_FIT.truckLongest,
  },
] as const;

export const FACTORY_YARD_CONTAINERS = [
  {
    id: 'yard-c-left',
    position: [-9.2, 0, -15.2] as [number, number, number],
    rotationY: Math.PI * 0.06,
    size: MODEL_FIT.containerOutsideLongest,
  },
  {
    id: 'yard-c-right',
    position: [11.5, 0, -14.8] as [number, number, number],
    rotationY: -Math.PI * 0.1,
    size: MODEL_FIT.containerOutsideLongest,
  },
] as const;

/**
 * Interior cargo — deeper into the factory floor (toward the belt), well
 * clear of workers-animated wooden frames at ≈z 5.
 */
export const FACTORY_INTERIOR_TRUCKS = [
  {
    id: 'in-truck',
    position: [5.35, 0, 0.55] as [number, number, number],
    rotationY: -Math.PI * 0.08,
    size: MODEL_FIT.truckInsideLongest,
  },
] as const;

export const FACTORY_INTERIOR_CONTAINERS = [
  {
    id: 'in-c-left',
    position: [-5.35, 0, 0.55] as [number, number, number],
    rotationY: Math.PI * 0.08,
    size: MODEL_FIT.containerInsideLongest,
  },
] as const;

export const BELT_SURFACE_Y = 0.82;
export const PACKAGE_ON_BELT_Y = BELT_SURFACE_Y + MODEL_FIT.packageLongest * 0.5;

/**
 * After conveyor yaw π: machine on +X, belt runs toward −X.
 * Start is just outside the machine mouth so the package is visible.
 */
export const BELT = {
  start: { x: 0.95, y: PACKAGE_ON_BELT_Y, z: 0 },
  sensor: { x: -0.35, y: PACKAGE_ON_BELT_Y, z: 0 },
  divert: { x: -1.05, y: PACKAGE_ON_BELT_Y, z: 0 },
  y: PACKAGE_ON_BELT_Y,
} as const;

export const PAD_SPOTS: Record<PackageColor, { x: number; y: number; z: number }> = {
  red: { x: 0.05, y: BELT_SURFACE_Y, z: 0 },
  green: { x: -0.55, y: BELT_SURFACE_Y, z: 0 },
  blue: { x: -1.15, y: BELT_SURFACE_Y, z: 0 },
};

export const CRATE_SPOTS: Record<PackageColor, { x: number; y: number; z: number }> = {
  red: { x: 0.25, y: 0, z: 0.62 },
  green: { x: -0.7, y: 0, z: 0.62 },
  blue: { x: -1.65, y: 0, z: 0.62 },
};

export const SENSOR_SPOTS: Record<PackageColor, { x: number; y: number; z: number }> = {
  red: { x: 0.05, y: BELT_SURFACE_Y + 0.48, z: 0 },
  green: { x: -0.55, y: BELT_SURFACE_Y + 0.48, z: 0 },
  blue: { x: -1.15, y: BELT_SURFACE_Y + 0.48, z: 0 },
};

export const SENSOR_RAIL = {
  x: -0.55,
  y: BELT_SURFACE_Y + 0.52,
  z: 0,
  length: 1.55,
} as const;

export const CRATE_DROP_Y = 0.2;

export const PUSHER = {
  zHome: -0.24,
  zExtend: 0.38,
  y: PACKAGE_ON_BELT_Y,
} as const;

/** Primary worker — inside the factory, beside the machine mouth. */
export const WORKER_NEAR_MACHINE = { x: 1.15, y: 0, z: 1.35, yaw: -Math.PI * 0.72 };
/** Construction crews — open floor bays inside the factory (away from belt / crates). */
export const AMBIENT_WORKER_SPOTS = [
  { x: -4.2, y: 0, z: 5.2, yaw: Math.PI * 0.95 },
  { x: 4.5, y: 0, z: 5.0, yaw: -Math.PI * 0.9 },
] as const;

export type ColorSortCameraMode = 'exterior' | 'interior';
export type ColorSortTimeOfDay = 'day' | 'night';

/**
 * Default reload / center view — front gate facade, building centered.
 * Camera on −Z (do not orbit with factory yaw).
 */
export const COLOR_SORT_EXTERIOR_CAMERA = {
  position: [0, 10, -32] as [number, number, number],
  target: [0, 2.2, 0] as [number, number, number],
  fov: 36,
  minDistance: 16,
  maxDistance: 35,
};

/** Inside the factory — belt, pads, and crates. */
export const COLOR_SORT_INTERIOR_CAMERA = {
  position: [0.35, 2.15, 4.8] as [number, number, number],
  target: [-0.25, 0.7, 0.05] as [number, number, number],
  fov: 44,
  minDistance: 2.4,
  maxDistance: 14,
};

export const COLOR_SORT_CAMERA = COLOR_SORT_EXTERIOR_CAMERA;

/** Sun / moon sit in the far sky ahead of the default exterior camera. */
function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = COLOR_SORT_EXTERIOR_CAMERA.position;
  const tgt = COLOR_SORT_EXTERIOR_CAMERA.target;
  const vx = tgt[0] - cam[0];
  const vy = tgt[1] - cam[1];
  const vz = tgt[2] - cam[2];
  const len = Math.hypot(vx, vy, vz) || 1;
  const fx = vx / len;
  const fy = vy / len;
  const fz = vz / len;
  // right = forward × up
  const rx = fz;
  const rz = -fx;
  const rLen = Math.hypot(rx, rz) || 1;
  return [
    tgt[0] + fx * distance + (rx / rLen) * side,
    tgt[1] + height + fy * distance * 0.15,
    tgt[2] + fz * distance + (rz / rLen) * side,
  ];
}

/**
 * Sun from common `sun_with_2k_textures.glb` — far sky disc like the moon
 * (behind the back buildings, clear of rooftops), not a near prop.
 */
export const COLOR_SORT_SKY_SUN_POS = skyCelestial(92, 26, -11);
/**
 * Moon far above the skyline — high + distant so it reads as sky, not a
 * prop stuck to the gray buildings.
 */
export const COLOR_SORT_SKY_MOON_POS = skyCelestial(120, 38, -14);
/** Compact disc at long range so it reads as sky, not a scene prop. */
export const COLOR_SORT_SKY_SUN_SIZE = 3.2;
export const COLOR_SORT_SKY_MOON_SIZE = 2.15;

/** How many packages landed in each bucket (never decreases). */
export type BucketCounts = Record<PackageColor, number>;

export function createEmptyBucketCounts(): BucketCounts {
  return { red: 0, green: 0, blue: 0 };
}

export function allColorsSorted(counts: BucketCounts): boolean {
  return PACKAGE_COLORS.every((c) => counts[c] > 0);
}

export function sortedColorCount(counts: BucketCounts): number {
  return PACKAGE_COLORS.filter((c) => counts[c] > 0).length;
}

export function totalPackagesSorted(counts: BucketCounts): number {
  return PACKAGE_COLORS.reduce((sum, c) => sum + counts[c], 0);
}

/** @deprecated alias — prefer BucketCounts */
export type SortedSet = BucketCounts;
export const createEmptySortedSet = createEmptyBucketCounts;
export const sortedCount = sortedColorCount;
