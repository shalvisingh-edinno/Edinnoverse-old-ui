import type { SceneryPlacement } from '@/features/diy/shared/simulation/environment';

export const MODEL_FIT = {
  car: 4.6,
  road: 32,
  personHeight: 1.7,
} as const;

/** Longer highway strip. */
export const ROAD_TILE_COUNT = 7;
export const ROAD_SPACING = 28;

export const ROAD_SEGMENTS = Array.from({ length: ROAD_TILE_COUNT }, (_, i) => {
  const z = -i * ROAD_SPACING;
  return {
    key: `road-${i}`,
    position: [0, 0.02, z] as [number, number, number],
  };
});

/** Parked / drive start — centre of first road tile. */
export const CAR_START = {
  position: [0, 0.08, 2] as [number, number, number],
  yaw: Math.PI,
} as const;

/** Driver stands by the passenger / curb side before entering. */
export const PERSON_OUTSIDE = {
  position: [1.55, 0.02, 2.2] as [number, number, number],
  yaw: -Math.PI * 0.55,
} as const;

export const ENGINE_FRONT_CAMERA = {
  position: [4.8, 3.6, 10] as [number, number, number],
  /** Look down the highway toward the horizon so sky (sun/moon) stays in frame. */
  target: [0, 2.4, -14] as [number, number, number],
  fov: 42,
  minDistance: 3,
  maxDistance: 28,
} as const;

export const ENGINE_DRIVE_CAMERA = {
  back: 7.5,
  up: 3.6,
  lookUp: 1.0,
  targetLerp: 0.14,
} as const;

export type EngineTimeOfDay = 'day' | 'night';

/** Place a celestial ahead of Front View, above the far skyline. */
function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = ENGINE_FRONT_CAMERA.position;
  const tgt = ENGINE_FRONT_CAMERA.target;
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

/** Far sky discs — high + distant so they read as sky, not near props. */
export const ENGINE_SKY_SUN_POS = skyCelestial(88, 28, 12);
export const ENGINE_SKY_MOON_POS = skyCelestial(96, 32, 10);
export const ENGINE_SKY_SUN_SIZE = 3.0;
/** Same compact disc size as color-sort (`COLOR_SORT_SKY_MOON_SIZE`). */
export const ENGINE_SKY_MOON_SIZE = 2.15;

/** Cold engine before Start Car (°C). Rises only while driving. */
export const ENGINE_TEMP_IDLE = 0;
export const ENGINE_TEMP_MAX = 72;
/** °C per second while driving. */
export const ENGINE_HEAT_RATE = 2.1;
/** °C dropped when Cool Engine is used. */
export const ENGINE_COOL_STEP = 12;

export type EngineStoryStep =
  | 'outside'
  | 'entering'
  | 'ready'
  | 'driving'
  | 'stopped'
  | 'exiting'
  | 'cooldown';

export type EngineCameraMode = 'front' | 'follow';

/** Road runs z=0 → −(tiles−1)*spacing — scenery must cover that full length. */
const ROAD_END_Z = -(ROAD_TILE_COUNT - 1) * ROAD_SPACING;

function roadsideRow(
  count: number,
  startZ: number,
  endZ: number,
  make: (i: number, z: number) => SceneryPlacement,
): SceneryPlacement[] {
  if (count <= 0) return [];
  const out: SceneryPlacement[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    const z = startZ + (endZ - startZ) * t;
    out.push(make(i, z));
  }
  return out;
}

const BUILDING_SIZES = [15, 14, 16, 13, 15, 14, 16, 15] as const;
const TREE_STYLIZED_SIZES = [6.4, 6.8, 6.2, 6.6, 6.5, 6.3] as const;
const TREE_MANGO_SIZES = [7.4, 7.6, 7.2, 7.5] as const;

/** Buildings + trees along the long highway (both sides → road end). */
export const HIGHWAY_TREES = {
  stylized: [
    ...roadsideRow(10, 6, ROAD_END_Z + 4, (i, z) => ({
      position: [-14 - (i % 3) * 0.25, 0, z] as [number, number, number],
      rotationY: 0.2 + (i % 5) * 0.15,
      size: TREE_STYLIZED_SIZES[i % TREE_STYLIZED_SIZES.length]!,
    })),
    ...roadsideRow(10, 4, ROAD_END_Z + 2, (i, z) => ({
      position: [14.2 + (i % 3) * 0.3, 0, z] as [number, number, number],
      rotationY: -0.4 - (i % 4) * 0.12,
      size: TREE_STYLIZED_SIZES[(i + 2) % TREE_STYLIZED_SIZES.length]!,
    })),
  ] as const satisfies readonly SceneryPlacement[],
  mango: [
    ...roadsideRow(8, -2, ROAD_END_Z + 8, (i, z) => ({
      position: [-16 - (i % 2) * 0.4, 0, z] as [number, number, number],
      rotationY: 0.5 + (i % 3) * 0.2,
      size: TREE_MANGO_SIZES[i % TREE_MANGO_SIZES.length]!,
    })),
    ...roadsideRow(8, -6, ROAD_END_Z + 6, (i, z) => ({
      position: [16 + (i % 2) * 0.35, 0, z] as [number, number, number],
      rotationY: -0.6 - (i % 3) * 0.18,
      size: TREE_MANGO_SIZES[(i + 1) % TREE_MANGO_SIZES.length]!,
    })),
  ] as const satisfies readonly SceneryPlacement[],
  monstera: [
    ...roadsideRow(7, 8, ROAD_END_Z + 10, (i, z) => ({
      position: [(i % 2 === 0 ? 12.8 : -13) + (i % 3) * 0.15, 0, z] as [
        number,
        number,
        number,
      ],
      rotationY: (i % 2 === 0 ? 0.4 : -0.5) + i * 0.05,
      size: 3.9 + (i % 3) * 0.12,
    })),
  ] as const satisfies readonly SceneryPlacement[],
  animate: [
    ...roadsideRow(7, -8, ROAD_END_Z + 4, (i, z) => ({
      position: [(i % 2 === 0 ? -14.5 : 14.8) + (i % 2) * 0.2, 0, z] as [
        number,
        number,
        number,
      ],
      rotationY: (i % 2 === 0 ? 0.4 : -0.5) + i * 0.08,
      size: 5.3 + (i % 3) * 0.1,
    })),
  ] as const satisfies readonly SceneryPlacement[],
} as const;

/** Same apartment GLB repeated on both curbs until the last road tile. */
export const HIGHWAY_BUILDINGS = [
  ...roadsideRow(10, 4, ROAD_END_Z + 6, (i, z) => ({
    position: [-22 - (i % 3) * 0.4, 0, z] as [number, number, number],
    rotationY: Math.PI / 2 + ((i % 5) - 2) * 0.03,
    size: BUILDING_SIZES[i % BUILDING_SIZES.length]!,
  })),
  ...roadsideRow(10, 2, ROAD_END_Z + 4, (i, z) => ({
    position: [22 + (i % 3) * 0.4, 0, z] as [number, number, number],
    rotationY: -Math.PI / 2 + ((i % 5) - 2) * 0.03,
    size: BUILDING_SIZES[(i + 3) % BUILDING_SIZES.length]!,
  })),
] as const satisfies readonly SceneryPlacement[];

export const HIGHWAY_OLD_BUILDINGS = [
  ...roadsideRow(5, -12, ROAD_END_Z + 12, (i, z) => ({
    position: [(i % 2 === 0 ? -24 : 24) - (i % 2) * 0.2, 0, z] as [
      number,
      number,
      number,
    ],
    rotationY: i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2,
    size: 12,
  })),
] as const satisfies readonly SceneryPlacement[];

/** Street lights along both sides of the full highway. */
export const HIGHWAY_LIGHT_POLES = Array.from({ length: 18 }, (_, i) => {
  const z = 4 - i * 10;
  const left = i % 2 === 0;
  return {
    x: left ? -9 : 9,
    y: 0,
    z,
    yaw: left ? 0 : Math.PI,
  };
}).filter((p) => p.z >= ROAD_END_Z - 4);

/** Small CDN people (automatic-dustbin / common) — kept off the first load wave. */
export const HIGHWAY_PEOPLE_MODELS = {
  girl: '/models/automatic-dustbin/low_poly_business_girl_002.glb',
  gentleman: '/models/automatic-dustbin/gentleman_reading_news_paper.glb',
  bearded: '/models/common/bearded_man_-_low_poly_animated.glb',
} as const;

export const HIGHWAY_ROADSIDE_PEOPLE = [
  {
    id: 'left-girl',
    url: HIGHWAY_PEOPLE_MODELS.girl,
    position: [-18.5, 0, 2] as [number, number, number],
    yaw: Math.PI * 0.5,
    height: 1.55,
  },
  {
    id: 'left-gentleman',
    url: HIGHWAY_PEOPLE_MODELS.gentleman,
    position: [-19.2, 0, -14] as [number, number, number],
    yaw: Math.PI * 0.45,
    height: 1.65,
  },
  {
    id: 'right-bearded',
    url: HIGHWAY_PEOPLE_MODELS.bearded,
    position: [18.8, 0, -8] as [number, number, number],
    yaw: -Math.PI * 0.5,
    height: 1.62,
  },
  {
    id: 'right-girl',
    url: HIGHWAY_PEOPLE_MODELS.girl,
    position: [19.5, 0, -32] as [number, number, number],
    yaw: -Math.PI * 0.55,
    height: 1.55,
  },
  {
    id: 'left-bearded-far',
    url: HIGHWAY_PEOPLE_MODELS.bearded,
    position: [-19, 0, -48] as [number, number, number],
    yaw: Math.PI * 0.4,
    height: 1.6,
  },
  {
    id: 'right-gentleman-far',
    url: HIGHWAY_PEOPLE_MODELS.gentleman,
    position: [19.2, 0, -62] as [number, number, number],
    yaw: -Math.PI * 0.4,
    height: 1.65,
  },
] as const;
