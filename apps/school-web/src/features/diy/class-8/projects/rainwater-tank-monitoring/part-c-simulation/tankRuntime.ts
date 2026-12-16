export type TankCameraMode = 'front' | 'tank';
export type TankTimeOfDay = 'day' | 'night';

/** Ultrasonic distance to water (cm). Lower = fuller tank. */
export const TANK_DISTANCE_MIN = 5;
export const TANK_DISTANCE_MAX = 100;
export const TANK_DISTANCE_START = 72;

/** Long corridor — continues past mid-view so the street reads continuous. */
export const ROAD_LENGTH = 200;
export const ROAD_WIDTH = 11;
export const ROAD_GROUP_X = -2;

/** Dustbin corner pad (same spot as automatic-dustbin). */
export const DUSTBIN_ORIGIN: [number, number, number] = [4.2, 0, -8];

/**
 * Default / reload shot — street-level down the road (buildings visible on both sides).
 */
export const TANK_FRONT_CAMERA = {
  position: [-2, 4.2, 13] as [number, number, number],
  target: [-2, 1.8, -6] as [number, number, number],
  fov: 52,
  minDistance: 1.2,
  maxDistance: 28,
  minPolarAngle: Math.PI / 10,
  maxPolarAngle: Math.PI / 2.12,
} as const;

/** Roof tank close-up (brick house @ [15,0,-12]). */
export const TANK_CLOSE_CAMERA = {
  position: [10.5, 7.6, -7.5] as [number, number, number],
  target: [15, 5.4, -12.0] as [number, number, number],
  fov: 40,
  minDistance: 2.5,
  maxDistance: 16,
  minPolarAngle: Math.PI / 10,
  maxPolarAngle: Math.PI / 2.08,
} as const;

function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = TANK_FRONT_CAMERA.position;
  const tgt = TANK_FRONT_CAMERA.target;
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

export const TANK_SKY_SUN_POS = skyCelestial(78, 26, -14);
export const TANK_SKY_MOON_POS = skyCelestial(86, 30, 10);
export const TANK_SKY_SUN_SIZE = 2.8;
export const TANK_SKY_MOON_SIZE = 2.15;

/** Gentle distance fade only — no hard wall. Mid-street stays clear. */
export const TANK_FOG_NEAR = 58;
export const TANK_FOG_FAR = 150;

export function distanceToTankFill(distanceCm: number): number {
  const t =
    1 -
    (Math.min(TANK_DISTANCE_MAX, Math.max(TANK_DISTANCE_MIN, distanceCm)) -
      TANK_DISTANCE_MIN) /
      (TANK_DISTANCE_MAX - TANK_DISTANCE_MIN);
  return t;
}

/**
 * Hero brick house + roof tank — right curb, next to the dustbin block.
 * (Moved from z=1 so the tank sits on this house instead of the street-front brick.)
 */
export const BRICK_HOUSE = {
  position: [15, 0, -12] as [number, number, number],
  /** Opposite 90° from prior (−π/2 → −π). */
  rotationY: -Math.PI,
  size: 9.0,
  /** Roof deck under the tank (below house bbox top so the tank sits flush). */
  roofY: 4.64,
} as const;

export const ROOF_TANK = {
  position: [0.05, BRICK_HOUSE.roofY, -0.15] as [number, number, number],
  rotationY: 0,
  size: 2.05,
  /** Extra sink so the cylinder base kisses the roof tiles. */
  sinkY: 0.08,
} as const;

const APT = {
  luxury: '/models/automatic-dustbin/modern_luxury_apartment_building.glb',
} as const;

/** Same mall + snack shop as hospital / color-sort (temperature-monitor folder). */
export const STREET_SHOP_MODELS = {
  mall: '/models/temperature-monitor/shopping_mall.glb',
  shop: '/models/temperature-monitor/dagashiya_shop.glb',
} as const;

/**
 * Shops / malls on the SAME curb lines as houses (x=−16 / x=15), facing the road.
 * Slots sit in gaps between houses / apartments / bricks.
 */
export const STREET_SHOPS = [
  // Right curb (with houses) — x=15
  { key: 'r-mall-1', url: STREET_SHOP_MODELS.mall, targetHeight: 5.0, maxLongest: 7.5, position: [15, 0, -34] as [number, number, number], rotationY: -Math.PI / 2 },
  { key: 'r-shop-1', url: STREET_SHOP_MODELS.shop, targetHeight: 3.3, maxLongest: 5.5, position: [15, 0, 19] as [number, number, number], rotationY: -Math.PI / 2 },
  { key: 'r-shop-2', url: STREET_SHOP_MODELS.shop, targetHeight: 3.2, maxLongest: 5.4, position: [15, 0, 36] as [number, number, number], rotationY: -Math.PI / 2 },
  // Left curb (with houses) — x=-16
  { key: 'l-shop-1', url: STREET_SHOP_MODELS.shop, targetHeight: 3.3, maxLongest: 5.5, position: [-16, 0, -34] as [number, number, number], rotationY: Math.PI / 2 },
  { key: 'l-mall-1', url: STREET_SHOP_MODELS.mall, targetHeight: 5.0, maxLongest: 7.5, position: [-16, 0, 9] as [number, number, number], rotationY: Math.PI / 2 },
  { key: 'l-shop-2', url: STREET_SHOP_MODELS.shop, targetHeight: 3.2, maxLongest: 5.4, position: [-16, 0, 26] as [number, number, number], rotationY: Math.PI / 2 },
] as const;

/** Photogrammetry stones — same GLB as flood / smart-rainwater. */
export const STREET_STONE_URL = '/models/smart-rainwater-conservation/rock_photogrammetry_scan.glb';

/**
 * Garden stones on grass only — clear of road, sidewalks, dustbin, buildings.
 */
export const STREET_STONES = [
  { position: [-10.2, 0, 12] as [number, number, number], size: 0.55, rotationY: 0.4 },
  { position: [-9.6, 0, 11.2] as [number, number, number], size: 0.32, rotationY: 1.2 },
  { position: [-10.8, 0, -2] as [number, number, number], size: 0.7, rotationY: -0.6 },
  { position: [-9.8, 0, -18] as [number, number, number], size: 0.45, rotationY: 2.1 },
  { position: [-10.4, 0, -19] as [number, number, number], size: 0.28, rotationY: 0.2 },
  { position: [9.8, 0, 14] as [number, number, number], size: 0.6, rotationY: -1.0 },
  { position: [10.5, 0, 13.2] as [number, number, number], size: 0.35, rotationY: 0.8 },
  { position: [10.0, 0, -2.5] as [number, number, number], size: 0.75, rotationY: 1.5 },
  { position: [9.5, 0, -20] as [number, number, number], size: 0.5, rotationY: -0.3 },
  { position: [10.6, 0, -21] as [number, number, number], size: 0.3, rotationY: 2.4 },
  { position: [-13.0, 0, 24] as [number, number, number], size: 0.52, rotationY: 0.9 },
  { position: [12.8, 0, -28] as [number, number, number], size: 0.55, rotationY: -0.7 },
] as const;

/**
 * Street L/R curb lines (x=-16 / x=15), spaced ~8–10m — continuous block look.
 * Right z=-12 = hero brick + tank (see BRICK_HOUSE).
 */
export const STREET_APARTMENTS = [
  { position: [-16, 0, -42] as [number, number, number], rotationY: Math.PI / 2, modelUrl: APT.luxury, targetHeight: 12, maxFootprint: 9.5 },
  { position: [-16, 0, -23] as [number, number, number], rotationY: Math.PI / 2, modelUrl: APT.luxury, targetHeight: 12, maxFootprint: 9.5 },
  { position: [-16, 0, 34] as [number, number, number], rotationY: Math.PI / 2, modelUrl: APT.luxury, targetHeight: 12, maxFootprint: 9.5 },
  { position: [15, 0, -42] as [number, number, number], rotationY: -Math.PI / 2, modelUrl: APT.luxury, targetHeight: 12, maxFootprint: 9.5 },
  { position: [15, 0, 28] as [number, number, number], rotationY: -Math.PI / 2, modelUrl: APT.luxury, targetHeight: 12, maxFootprint: 9.5 },
  { position: [15, 0, 44] as [number, number, number], rotationY: -Math.PI / 2, modelUrl: APT.luxury, targetHeight: 12, maxFootprint: 9.5 },
] as const;

/** White houses — same curb x as shops; slots left open for mall/shop. */
export const STREET_HOUSES = [
  // Left line (shop @ -33, mall @ 9, shop @ 26)
  { position: [-16, 0, 17] as [number, number, number], rotationY: Math.PI / 2, size: 6.8 },
  { position: [-16, 0, 1] as [number, number, number], rotationY: Math.PI / 2, size: 6.8 },
  { position: [-16, 0, -15] as [number, number, number], rotationY: Math.PI / 2, size: 6.8 },
  // Right line (mall @ -34, shop @ 19, shop @ 36; hero brick+tank @ z=-12)
  { position: [15, 0, -20] as [number, number, number], rotationY: -Math.PI / 2, size: 6.8 },
  { position: [15, 0, -4] as [number, number, number], rotationY: -Math.PI / 2, size: 6.8 },
  { position: [15, 0, 12] as [number, number, number], rotationY: -Math.PI / 2, size: 6.8 },
] as const;

/** Extra brick houses — same GLB as hero, NO roof tank. */
export const STREET_BRICK_HOUSES = [
  /** Former hero spot — bare brick now that the tank moved to z=-12. */
  { position: [15, 0, 1] as [number, number, number], rotationY: -Math.PI, size: 7.0 },
  { position: [-16, 0, -7] as [number, number, number], rotationY: 0, size: 7.0 },
] as const;

/** Street lamps along both curbs for the longer road. */
export const STREET_LIGHT_POLES = [
  { x: -7.6, y: 0, z: 22, yaw: 0 },
  { x: -7.6, y: 0, z: 14, yaw: 0 },
  { x: -7.6, y: 0, z: 8, yaw: 0 },
  { x: -7.6, y: 0, z: 2, yaw: 0 },
  { x: -7.6, y: 0, z: -4, yaw: 0 },
  { x: -7.6, y: 0, z: -12, yaw: 0 },
  { x: -7.6, y: 0, z: -20, yaw: 0 },
  { x: -7.6, y: 0, z: -28, yaw: 0 },
  { x: 4.8, y: 0, z: 22, yaw: Math.PI },
  { x: 5.2, y: 0, z: 14, yaw: Math.PI },
  { x: 4.8, y: 0, z: 8, yaw: Math.PI },
  { x: 5.5, y: 0, z: 1, yaw: Math.PI },
  { x: 6.2, y: 0, z: -5, yaw: Math.PI },
  { x: 5.5, y: 0, z: -14, yaw: Math.PI },
  { x: 5.8, y: 0, z: -22, yaw: Math.PI },
  { x: 5.5, y: 0, z: -30, yaw: Math.PI },
] as const;

/**
 * Trees in clear yard strips — `tree.glb` only (one unique GLB for faster load).
 */
export const STREET_TREES = [
  { position: [-11.8, 0, 26] as [number, number, number], scale: 1 },
  { position: [-12.0, 0, 18] as [number, number, number], scale: 0.95 },
  { position: [-11.6, 0, 12] as [number, number, number], scale: 1.05 },
  { position: [-12.2, 0, 3] as [number, number, number], scale: 0.9 },
  { position: [-11.5, 0, -11] as [number, number, number], scale: 1.05 },
  { position: [-12.0, 0, -20] as [number, number, number], scale: 0.95 },
  { position: [-11.5, 0, -30] as [number, number, number], scale: 1 },
  { position: [11.4, 0, 30] as [number, number, number], scale: 0.95 },
  { position: [11.8, 0, 17] as [number, number, number], scale: 1 },
  { position: [11.2, 0, 8] as [number, number, number], scale: 1.05 },
  { position: [11.6, 0, -1] as [number, number, number], scale: 0.9 },
  { position: [11.2, 0, -16] as [number, number, number], scale: 1 },
  { position: [11.6, 0, -28] as [number, number, number], scale: 0.95 },
  { position: [-20.5, 0, 20] as [number, number, number], scale: 1.1 },
  { position: [-20.0, 0, 0] as [number, number, number], scale: 1 },
  { position: [-20.5, 0, -24] as [number, number, number], scale: 1.15 },
  { position: [20.5, 0, 20] as [number, number, number], scale: 1.1 },
  { position: [20.0, 0, -4] as [number, number, number], scale: 1 },
  { position: [20.5, 0, -28] as [number, number, number], scale: 1.15 },
  { position: [-10.0, 0, 42] as [number, number, number], scale: 1.2 },
  { position: [10.0, 0, 42] as [number, number, number], scale: 1.15 },
  { position: [-10.0, 0, -42] as [number, number, number], scale: 1.2 },
  { position: [10.0, 0, -42] as [number, number, number], scale: 1.1 },
] as const;

export const DRIVING_CARS = [
  { laneX: -3.4, startZ: -18, speed: 4.2, direction: 1 as const, modelUrl: '/models/automatic-dustbin/1965_ford_mustang_coupe_289.glb' },
  { laneX: -3.4, startZ: 14, speed: 3.6, direction: 1 as const, modelUrl: '/models/automatic-dustbin/1967_ford_mustang_shelby_cobra_gt500.glb' },
  { laneX: -0.6, startZ: 20, speed: 4.8, direction: -1 as const, modelUrl: '/models/automatic-dustbin/1965_ford_mustang_coupe_289.glb' },
  { laneX: -0.6, startZ: -12, speed: 3.9, direction: -1 as const, modelUrl: '/models/automatic-dustbin/1967_ford_mustang_shelby_cobra_gt500.glb' },
] as const;

const BY = '/models/automatic-dustbin';
const SOPHIA = `${BY}/sophia_animated_003_-_animated_3d_woman.glb`;
const PAIR = `${BY}/two_people_met.glb`;
const GENTLEMAN = `${BY}/gentleman_reading_news_paper.glb`;
const GIRL = `${BY}/low_poly_business_girl_002.glb`;

/** Sparse sidewalk crowd — few unique GLBs for faster deferred load. */
export const STREET_PEOPLE = [
  // Right sidewalk
  { id: 'sophia-1', url: SOPHIA, position: [8.9, 0, 10.8] as [number, number, number], yaw: -0.4, height: 1.62 },
  { id: 'gentleman-1', url: GENTLEMAN, position: [8.9, 0, 6.4] as [number, number, number], yaw: Math.PI * 0.75, height: 1.68 },
  { id: 'girl-1', url: GIRL, position: [7.6, 0, -0.2] as [number, number, number], yaw: -Math.PI / 2, height: 1.58 },
  { id: 'pair-1', url: PAIR, position: [8.8, 0, -9.2] as [number, number, number], yaw: -0.8, height: 1.7, keepPositions: true },
  // Left sidewalk
  { id: 'sophia-2', url: SOPHIA, position: [-9.6, 0, 6.8] as [number, number, number], yaw: Math.PI / 2, height: 1.62 },
  { id: 'gentleman-2', url: GENTLEMAN, position: [-8.5, 0, -6.2] as [number, number, number], yaw: Math.PI * 0.15, height: 1.68 },
  { id: 'girl-2', url: GIRL, position: [-8.5, 0, -3.8] as [number, number, number], yaw: Math.PI / 2, height: 1.58 },
  { id: 'pair-2', url: PAIR, position: [-9.6, 0, 13.4] as [number, number, number], yaw: 0.2, height: 1.7, keepPositions: true },
] as const;
