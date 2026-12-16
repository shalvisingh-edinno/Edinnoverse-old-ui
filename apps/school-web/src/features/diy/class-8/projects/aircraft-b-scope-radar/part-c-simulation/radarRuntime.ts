/** Layout, camera, and scan math for the regional airfield sim. */

export type RadarCameraMode =
  | 'front'
  | 'side'
  | 'tower'
  | 'cockpit1'
  | 'cockpit2'
  | 'follow1'
  | 'follow2';
/** idle → fly / alert / cleared (clouds are independent). */
export type RadarStoryStep = 'idle' | 'clouds' | 'fly' | 'alert' | 'cleared';

/** Where to place the cloud field when Add Cloud is on. */
export type CloudDirection = 'top' | 'left' | 'right';

/** Learner flight controls (fixed-wing — no hover / reverse). */
export type PilotManeuver =
  | 'left-turn'
  | 'right-turn'
  | 'climb'
  | 'descent'
  | 'pitch-up'
  | 'pitch-down'
  | 'yaw-left'
  | 'yaw-right'
  | 'bank-left'
  | 'bank-right'
  | 'level'
  | null;

export const MODEL_FIT = {
  /** airport_model.glb footprint — fills Class 7/8 front frame. */
  airfield: 38,
  /** Extra Y stretch so the terminal reads taller / bigger. */
  airfieldHeightScale: 2.35,
  controlTower: 4.8,
  aircraft: 3.2,
  /** Cessna 172 on the road (Aeroplane 1 / 2). */
  aircraftCessna: 4.8,
  aircraftCrj900: 4.6,
  /** Large banks high behind the terminal. */
  dubaiClouds: 48,
  /** High puffs behind the terminal. */
  cloudTest: 16,
  /** One avenue tile — stacked along Z for the left vertical road. */
  road: 16,
  /** Star Wars X-Wing cockpit interior (first-seat view). */
  xwingCockpit: 4.35,
  /** Standing pilot / staff height (m). */
  pilotHeight: 1.72,
} as const;

/**
 * Class 7/8 front establishing shot — low 3D angle, not bird’s-eye.
 * New airport is flatter on y≈0 with a long +Z apron.
 */
export const RADAR_FRONT_CAMERA = {
  position: [0, 7.2, 20] as [number, number, number],
  /** Closer establishing shot — terminal fills the frame, sky still in view. */
  target: [0, 5.5, -2] as [number, number, number],
  fov: 42,
  minDistance: 5,
  maxDistance: 80,
};

/** Side orbit — walk around the airfield. */
export const RADAR_SIDE_CAMERA = {
  position: [-18, 6.5, 4] as [number, number, number],
  target: [0, 2, 0] as [number, number, number],
  fov: 42,
  minDistance: 5,
  maxDistance: 80,
};

/** Closer tower / terminal view. */
export const RADAR_TOWER_CAMERA = {
  position: [-3, 4.5, 4] as [number, number, number],
  target: [-6, 2.5, -10] as [number, number, number],
  fov: 44,
  minDistance: 3,
  maxDistance: 60,
};

/** @deprecated use RADAR_FRONT_CAMERA */
export const RADAR_RUNWAY_CAMERA = RADAR_FRONT_CAMERA;

/** Place sun/moon in the far sky ahead of the front camera (color-sort pattern). */
function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = RADAR_FRONT_CAMERA.position;
  const tgt = RADAR_FRONT_CAMERA.target;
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
    tgt[1] + height + fy * distance * 0.15,
    tgt[2] + fz * distance + (rz / rLen) * side,
  ];
}

/** Real sun GLB — far in the sky behind the terminal (color-sort style). */
export const RADAR_SKY_SUN_POS = skyCelestial(145, 48, 22);
export const RADAR_SKY_SUN_SIZE = 5.8;

/** Invisible scan origin beside the control tower (no dish GLB). */
export const RADAR_SENSOR_POS = [-7.2, 0.02, -11.5] as [number, number, number];

/**
 * Control tower against the terminal building — behind the apron jets.
 */
export const CONTROL_TOWER_POS = [-7.8, 0.02, -12.5] as [number, number, number];

/**
 * Vertical road on the LEFT side of the airport (runs along Z / north–south).
 * Road GLB is long on Z — rotationY 0 so tiles stack into a long “infinite” strip.
 * End tiles fade so the road softens into the horizon.
 */
export const SIDE_ROAD = {
  /** Close to the airfield’s left edge (near the terminal). */
  x: -16.5,
  y: 0.28,
  rotationY: 0,
  spacing: 15.5,
  /** Shorter strip along Z (ground length only). */
  count: 6,
  widthScale: 1.4,
  fadeTiles: 2,
} as const;

/** @deprecated prefer SIDE_ROAD */
export const FRONT_ROAD = SIDE_ROAD;

export const SIDE_ROAD_SEGMENTS = Array.from({ length: SIDE_ROAD.count }, (_, i) => {
  const offset = (i - (SIDE_ROAD.count - 1) / 2) * SIDE_ROAD.spacing;
  const fromEnd = Math.min(i, SIDE_ROAD.count - 1 - i);
  const opacity =
    fromEnd < SIDE_ROAD.fadeTiles
      ? 0.2 + (fromEnd / SIDE_ROAD.fadeTiles) * 0.8
      : 1;
  return {
    key: `road-${i}`,
    position: [SIDE_ROAD.x, SIDE_ROAD.y, offset] as [number, number, number],
    opacity,
  };
});

/** @deprecated */
export const FRONT_ROAD_SEGMENTS = SIDE_ROAD_SEGMENTS;

/**
 * Common-API trees around the airfield / side road
 * (`/models/common/environment` — same assets as color-sort / hospital).
 * Road spans ~X −22.5…−10.5 — keep every trunk clear of the pavement.
 */
export const AIRFIELD_TREES = {
  stylized: [
    // West of road (outer verge)
    { position: [-28.5, 0, 14] as [number, number, number], rotationY: 0.25, size: 6.2 },
    { position: [-29, 0, -2] as [number, number, number], rotationY: -0.5, size: 6.6 },
    { position: [-28, 0, -20] as [number, number, number], rotationY: 0.9, size: 6.0 },
    // East of airfield (far from road)
    { position: [22, 0, 12] as [number, number, number], rotationY: -0.35, size: 6.4 },
    { position: [23.5, 0, -8] as [number, number, number], rotationY: 0.55, size: 6.8 },
    { position: [21.5, 0, -28] as [number, number, number], rotationY: -0.7, size: 6.3 },
  ],
  mango: [
    { position: [-30.5, 0, 8] as [number, number, number], rotationY: 0.6, size: 7.4 },
    { position: [-31, 0, -12] as [number, number, number], rotationY: -0.9, size: 7.8 },
    { position: [25, 0, 4] as [number, number, number], rotationY: -0.4, size: 7.6 },
    { position: [24, 0, -18] as [number, number, number], rotationY: 1.1, size: 7.2 },
    // South of apron — not on road
    { position: [-6, 0, 26] as [number, number, number], rotationY: 0.3, size: 7.0 },
    { position: [10, 0, 28] as [number, number, number], rotationY: -0.55, size: 7.3 },
  ],
  monstera: [
    { position: [-27.5, 0, 18] as [number, number, number], rotationY: -0.4, size: 3.9 },
    { position: [-28, 0, -28] as [number, number, number], rotationY: 0.7, size: 4.1 },
    { position: [20, 0, 18] as [number, number, number], rotationY: 0.2, size: 4.0 },
    { position: [19.5, 0, -36] as [number, number, number], rotationY: -0.6, size: 4.2 },
    { position: [2, 0, 28] as [number, number, number], rotationY: 0.15, size: 3.8 },
  ],
  animate: [
    { position: [-29.5, 0, 2] as [number, number, number], rotationY: 0.4, size: 5.4 },
    { position: [22.5, 0, -2] as [number, number, number], rotationY: -0.55, size: 5.6 },
    { position: [-27, 0, -38] as [number, number, number], rotationY: 0.8, size: 5.2 },
    { position: [8, 0, -42] as [number, number, number], rotationY: -0.25, size: 5.5 },
  ],
} as const;

/** City buildings framing the airfield (common API GLBs). */
export const AIRFIELD_BUILDINGS = [
  { position: [-34, 0, 10] as [number, number, number], rotationY: Math.PI / 2, size: 16 },
  { position: [-35, 0, -8] as [number, number, number], rotationY: Math.PI / 2 + 0.06, size: 14 },
  { position: [-34.5, 0, -28] as [number, number, number], rotationY: Math.PI / 2 - 0.05, size: 17 },
  { position: [32, 0, 8] as [number, number, number], rotationY: -Math.PI / 2, size: 15 },
  { position: [33, 0, -10] as [number, number, number], rotationY: -Math.PI / 2 + 0.08, size: 14 },
  { position: [32.5, 0, -30] as [number, number, number], rotationY: -Math.PI / 2, size: 16 },
] as const;

export const AIRFIELD_OLD_BUILDINGS = [
  { position: [-36, 0, 24] as [number, number, number], rotationY: Math.PI / 2, size: 13 },
  { position: [34, 0, 22] as [number, number, number], rotationY: -Math.PI / 2, size: 12 },
  /** Behind airfield — facade toward front camera */
  { position: [-28, 0, -46] as [number, number, number], rotationY: -Math.PI / 2, size: 14 },
] as const;

export const AIRFIELD_ABANDONED_BUILDINGS = [
  { position: [-10, 0, -48] as [number, number, number], rotationY: -Math.PI / 2, size: 15 },
  { position: [12, 0, -50] as [number, number, number], rotationY: -Math.PI / 2, size: 14 },
  { position: [28, 0, -44] as [number, number, number], rotationY: -Math.PI / 2 + 0.12, size: 13 },
] as const;

/** Open grey apron on the airport model (empty pad in front of the terminal). */
const APRON_Y = 0.12;
/** Noses face +X — neat side-by-side lineup across the pad. */
const APRON_YAW = Math.PI / 2;

/**
 * Road aircraft — two Cessnas; Aeroplane 2 launches after Aeroplane 1 is airborne.
 */
export const PARKED_PLANES = [
  {
    key: 'plane-1',
    kind: 'cessna' as const,
    position: [SIDE_ROAD.x, SIDE_ROAD.y + 0.02, 10] as [number, number, number],
    yaw: Math.PI,
    size: MODEL_FIT.aircraftCessna,
  },
  {
    key: 'plane-2',
    kind: 'cessna' as const,
    position: [SIDE_ROAD.x, SIDE_ROAD.y + 0.02, 18] as [number, number, number],
    yaw: Math.PI,
    size: MODEL_FIT.aircraftCessna * 0.92,
  },
] as const;

/** White fighters — short apron lineup (kept light for classroom GPUs). */
export const WHITE_ALIGNED_PLANES = [
  {
    key: 'white-a',
    position: [-6, APRON_Y, 5.5] as [number, number, number],
    yaw: APRON_YAW,
    size: 4.6,
  },
  {
    key: 'white-b',
    position: [2, APRON_Y, 5.5] as [number, number, number],
    yaw: APRON_YAW,
    size: 4.6,
  },
  {
    key: 'white-c',
    position: [10, APRON_Y, 5.5] as [number, number, number],
    yaw: APRON_YAW,
    size: 4.6,
  },
] as const;

/** CRJ-900 CityJets — two parked near the terminal. */
export const CRJ900_LINE = [
  {
    key: 'crj-b',
    position: [-4, APRON_Y, 0.8] as [number, number, number],
    yaw: APRON_YAW,
  },
  {
    key: 'crj-c',
    position: [6, APRON_Y, 0.8] as [number, number, number],
    yaw: APRON_YAW,
  },
] as const;

/**
 * Low-poly pilots (ps1low_poly_pilot.glb) — airport plaza / apron only, not on the road.
 */
export const AIRPORT_PEOPLE = [
  { id: 'pilot-a', position: [-3.2, 0.02, 12.2] as [number, number, number], yaw: Math.PI * 0.2, height: 1.7 },
  { id: 'pilot-b', position: [1.0, 0.02, 11.6] as [number, number, number], yaw: -Math.PI * 0.35, height: 1.68 },
  { id: 'pilot-c', position: [4.2, 0.02, 12.8] as [number, number, number], yaw: Math.PI * 0.85, height: 1.72 },
  { id: 'pilot-d', position: [-6.0, 0.02, 11.0] as [number, number, number], yaw: 0.4, height: 1.66 },
  { id: 'pilot-e', position: [2.5, APRON_Y, 6.5] as [number, number, number], yaw: -Math.PI * 0.5, height: 1.7 },
] as const;

/**
 * Travellers — same animated GLBs as parking / dustbin / color-sort (5 only, airport plaza).
 */
export const AIRPORT_VISITOR_MODELS = {
  sophia: '/models/automatic-dustbin/sophia_animated_003_-_animated_3d_woman.glb',
  pair: '/models/automatic-dustbin/two_people_met.glb',
  gentleman: '/models/automatic-dustbin/gentleman_reading_news_paper.glb',
  girl: '/models/automatic-dustbin/low_poly_business_girl_002.glb',
  kid: '/models/automatic-dustbin/kid_maps_people_omg.glb',
} as const;

export const AIRPORT_VISITORS = [
  {
    id: 'visitor-sophia',
    url: AIRPORT_VISITOR_MODELS.sophia,
    position: [-1.5, 0, 13.5] as [number, number, number],
    yaw: Math.PI * 0.15,
    height: 1.62,
  },
  {
    id: 'visitor-girl',
    url: AIRPORT_VISITOR_MODELS.girl,
    position: [5.5, 0, 12.2] as [number, number, number],
    yaw: -Math.PI * 0.45,
    height: 1.58,
  },
  {
    id: 'visitor-gentleman',
    url: AIRPORT_VISITOR_MODELS.gentleman,
    position: [7.8, 0, 13.8] as [number, number, number],
    yaw: Math.PI * 0.9,
    height: 1.68,
  },
  {
    id: 'visitor-pair',
    url: AIRPORT_VISITOR_MODELS.pair,
    position: [-7.5, 0, 12.8] as [number, number, number],
    yaw: 0.5,
    height: 1.7,
    keepPositions: true,
  },
  {
    id: 'visitor-kid',
    url: AIRPORT_VISITOR_MODELS.kid,
    position: [3.0, 0, 14.2] as [number, number, number],
    yaw: -0.4,
    height: 1.12,
  },
] as const;

/** Sweep: 0° = −X (left runway), 90° = −Z (down runway), 180° = +X. */
export const SWEEP_MIN_DEG = 0;
export const SWEEP_MAX_DEG = 180;
export const SWEEP_PERIOD_SEC = 4.2;
export const BEAM_HALF_WIDTH_DEG = 12;
export const MAX_RANGE_M = 28;
export const FAR_DISTANCE_CM = 100;

/** Cockpit radar warns when aircraft are this close (m). */
export const CONFLICT_WARN_M = 22;

/**
 * Meet corridor centre (flight map marker) — legacy name kept for the map panel.
 */
export const SKY_ENCOUNTER = {
  meetX: SIDE_ROAD.x,
  meetY: 22,
  meetZ: -26,
} as const;

export type Vec3 = [number, number, number];

export type PlaneKind = 'cessna' | 'fighter';

export type PlanePhase =
  | 'parked'
  | 'taxi'
  | 'climb'
  | 'weave'
  | 'converge'
  | 'avoid'
  | 'cruise';

export type PlanePose = {
  key: string;
  kind: PlaneKind;
  position: Vec3;
  yaw: number;
  pitch: number;
  /** Roll for left/right turns. */
  bank: number;
  active: boolean;
  airborne: boolean;
  phase: PlanePhase;
  /** Seconds since this plane left the ground (0 if still on road). */
  airborneForSec: number;
  /** Height above ground (m) — shown in Simulation Tools. */
  altitudeM: number;
  /** Distance to the other aeroplane (m) when both airborne. */
  separationM: number | null;
  /** Cockpit ultrasonic / LED alert — planes too close. */
  cockpitAlert: boolean;
};

export function cloudFieldOffset(dir: CloudDirection): [number, number, number] {
  if (dir === 'left') return [-20, 2, 0];
  if (dir === 'right') return [20, 2, 0];
  return [0, 10, 4]; // top — higher / a bit toward camera
}

/** Free-flight pose while a Simulation Tools direction is held. */
export type PilotPoseState = {
  position: Vec3;
  yaw: number;
  pitch: number;
  bank: number;
};

/** Slow cruise while the learner holds a flight-control tool (m/s). */
export const PILOT_CRUISE_MPS = 2.4;

/**
 * Keep aeroplanes over the soil disc (not into empty sky).
 * Matches RadarEnvironment SoilGround core (~88) with a safe inner margin.
 */
export const FLIGHT_BOUNDS = {
  centerX: 0,
  centerZ: 0,
  /** Max horizontal radius from origin — stay on solid soil. */
  radius: 70,
  minAlt: 2.8,
  maxAlt: 36,
} as const;

function shortestYawDelta(from: number, to: number): number {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Clamp XZ/altitude to the airfield disc; turn nose inward if past the rim. */
export function clampInsideFlightBounds(
  pos: Vec3,
  yaw: number,
): { position: Vec3; yaw: number; bankBias: number } {
  const { centerX, centerZ, radius, minAlt, maxAlt } = FLIGHT_BOUNDS;
  const dx = pos[0] - centerX;
  const dz = pos[2] - centerZ;
  const r = Math.hypot(dx, dz);
  let x = pos[0];
  let z = pos[2];
  let outYaw = yaw;
  let bankBias = 0;

  if (r > radius && r > 1e-4) {
    const s = radius / r;
    x = centerX + dx * s;
    z = centerZ + dz * s;
    // Face back toward the airfield and keep moving forward
    const inwardYaw = Math.atan2(-dx, -dz);
    outYaw = inwardYaw;
    bankBias = Math.sign(shortestYawDelta(yaw, inwardYaw) || 1) * 0.4;
  } else if (r > radius * 0.88) {
    // Soft nudge before the hard rim
    const inwardYaw = Math.atan2(-dx, -dz);
    outYaw = yaw + shortestYawDelta(yaw, inwardYaw) * 0.12;
    bankBias = Math.sign(shortestYawDelta(yaw, inwardYaw) || 1) * 0.18;
  }

  const y = Math.min(maxAlt, Math.max(minAlt, pos[1]));
  return { position: [x, y, z], yaw: outYaw, bankBias };
}

export function seedPilotPose(plane: PlanePose): PilotPoseState {
  const clamped = clampInsideFlightBounds(
    [plane.position[0], plane.position[1], plane.position[2]],
    plane.yaw,
  );
  return {
    position: clamped.position,
    yaw: clamped.yaw,
    pitch: plane.pitch,
    bank: plane.bank,
  };
}

/**
 * Keep flying slowly nose-forward in the selected direction until the tool changes.
 * Fixed-wing rules: no hover, no reverse — always advance along the nose.
 */
export function stepPilotManeuver(
  state: PilotPoseState,
  maneuver: Exclude<PilotManeuver, null>,
  dt: number,
): PilotPoseState {
  let yaw = state.yaw;
  let pitch = state.pitch;
  let bank = state.bank;
  const pos: Vec3 = [state.position[0], state.position[1], state.position[2]];

  const turnRate = 0.28; // rad/s — gentle continuous turn
  const climbRate = 1.0; // m/s
  const descendRate = 0.85;

  switch (maneuver) {
    case 'left-turn':
      bank = 0.48;
      pitch = 0.06;
      yaw -= turnRate * dt;
      break;
    case 'right-turn':
      bank = -0.48;
      pitch = 0.06;
      yaw += turnRate * dt;
      break;
    case 'bank-left':
      bank = 0.62;
      pitch = 0.04;
      yaw -= turnRate * 0.55 * dt;
      break;
    case 'bank-right':
      bank = -0.62;
      pitch = 0.04;
      yaw += turnRate * 0.55 * dt;
      break;
    case 'climb':
      bank = 0;
      pitch = 0.32;
      pos[1] += climbRate * dt;
      break;
    case 'descent':
      bank = 0;
      pitch = -0.26;
      pos[1] -= descendRate * dt;
      break;
    case 'pitch-up':
      bank = 0;
      pitch = 0.38;
      pos[1] += climbRate * 0.7 * dt;
      break;
    case 'pitch-down':
      bank = 0;
      pitch = -0.32;
      pos[1] -= descendRate * 0.7 * dt;
      break;
    case 'yaw-left':
      bank = 0.18;
      pitch = 0.03;
      yaw -= turnRate * 0.85 * dt;
      break;
    case 'yaw-right':
      bank = -0.18;
      pitch = 0.03;
      yaw += turnRate * 0.85 * dt;
      break;
    case 'level':
    default:
      bank = 0;
      pitch = 0.03;
      break;
  }

  // Always move slowly forward along the nose (no hover / reverse)
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  pos[0] += fx * PILOT_CRUISE_MPS * dt;
  pos[2] += fz * PILOT_CRUISE_MPS * dt;

  const clamped = clampInsideFlightBounds(pos, yaw);
  const bankOut =
    Math.abs(clamped.bankBias) > 0.05
      ? clamped.bankBias
      : bank;

  return {
    position: clamped.position,
    yaw: clamped.yaw,
    pitch,
    bank: bankOut,
  };
}

export function mergePilotPose(plane: PlanePose, state: PilotPoseState): PlanePose {
  return {
    ...plane,
    position: state.position,
    yaw: state.yaw,
    pitch: state.pitch,
    bank: state.bank,
    altitudeM: Math.max(0, state.position[1]),
    phase: 'cruise',
  };
}

export type FlightPath = {
  key: string;
  kind: PlaneKind;
  startDelaySec: number;
  taxiStart: Vec3;
  taxiEnd: Vec3;
  taxiDurationSec: number;
  climbDurationSec: number;
  climbHeight: number;
  climbDistance: number;
  cruiseSpeedMps: number;
  /** Lateral weave amplitude while cruising (m). */
  weaveAmp: number;
  weaveFreq: number;
  weavePhase: number;
  /**
   * After climb, plane 2 reverses to fly toward plane 1 (face-to-face).
   * +1 = keep taxi heading, −1 = opposite (head-on).
   */
  skyHeadingSign: 1 | -1;
};

/** Both taxi −Z; climb and keep flying straight until tools change heading. */
export const FLIGHT_PATHS: FlightPath[] = [
  {
    key: 'plane-1',
    kind: 'cessna',
    startDelaySec: 0,
    taxiStart: [SIDE_ROAD.x, SIDE_ROAD.y + 0.02, 10],
    taxiEnd: [SIDE_ROAD.x, SIDE_ROAD.y + 0.02, -18],
    taxiDurationSec: 8,
    climbDurationSec: 10,
    climbHeight: 22,
    climbDistance: 18,
    cruiseSpeedMps: 4.5,
    weaveAmp: 6,
    weaveFreq: 0.7,
    weavePhase: 0,
    skyHeadingSign: 1,
  },
  {
    key: 'plane-2',
    kind: 'cessna',
    startDelaySec: 0,
    taxiStart: [SIDE_ROAD.x, SIDE_ROAD.y + 0.02, 18],
    taxiEnd: [SIDE_ROAD.x, SIDE_ROAD.y + 0.02, -12],
    taxiDurationSec: 7,
    climbDurationSec: 10,
    climbHeight: 22,
    climbDistance: 22,
    cruiseSpeedMps: 4.5,
    weaveAmp: 6,
    weaveFreq: 0.7,
    weavePhase: Math.PI,
    skyHeadingSign: 1,
  },
];

export function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  const u = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
}

function easeInOut(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

/** Heading yaw from a → b (Three.js Y rotation). */
export function yawToward(a: Vec3, b: Vec3): number {
  return Math.atan2(b[0] - a[0], b[2] - a[2]);
}

function basePose(
  path: FlightPath,
  pos: Vec3,
  yaw: number,
  pitch: number,
  bank: number,
  phase: PlanePhase,
  airborne: boolean,
  airborneForSec = 0,
): PlanePose {
  return {
    key: path.key,
    kind: path.kind,
    position: pos,
    yaw,
    pitch,
    bank,
    active: true,
    airborne,
    phase,
    airborneForSec,
    altitudeM: Math.max(0, pos[1]),
    separationM: null,
    cockpitAlert: false,
  };
}

/**
 * Taxi → climb → keep flying straight & level.
 * Direction changes only via Simulation Tools (pilot overlay) — no auto meet / turn-back.
 */
export function planePoseForPath(path: FlightPath, scenarioElapsed: number, running: boolean): PlanePose {
  const taxiYaw = yawToward(path.taxiStart, path.taxiEnd);

  if (!running) {
    return basePose(path, path.taxiStart, taxiYaw, 0, 0, 'parked', false, 0);
  }

  const local = scenarioElapsed - path.startDelaySec;
  if (local < 0) {
    return basePose(path, path.taxiStart, taxiYaw, 0, 0, 'parked', false, 0);
  }

  if (local <= path.taxiDurationSec) {
    const t = easeInOut(local / path.taxiDurationSec);
    return basePose(path, lerp3(path.taxiStart, path.taxiEnd, t), taxiYaw, 0, 0, 'taxi', false, 0);
  }

  const afterTaxi = local - path.taxiDurationSec;
  const climbT = easeInOut(Math.min(1, afterTaxi / path.climbDurationSec));
  const climbAlong = path.climbDistance * climbT;
  const lift = path.climbHeight * climbT;

  const climbFwdX = Math.sin(taxiYaw);
  const climbFwdZ = Math.cos(taxiYaw);
  const airborne = lift > 0.35;
  const airborneForSec = airborne
    ? Math.max(0, afterTaxi - (0.35 / path.climbHeight) * path.climbDurationSec)
    : 0;

  if (afterTaxi < path.climbDurationSec) {
    const raw: Vec3 = [
      path.taxiEnd[0] + climbFwdX * climbAlong,
      path.taxiEnd[1] + lift,
      path.taxiEnd[2] + climbFwdZ * climbAlong,
    ];
    const clamped = clampInsideFlightBounds(raw, taxiYaw);
    return basePose(
      path,
      clamped.position,
      clamped.yaw,
      0.28 * Math.sin(climbT * Math.PI * 0.85),
      clamped.bankBias,
      'climb',
      airborne,
      airborneForSec,
    );
  }

  // Holding circle over the soil — never leaves the ground disc
  const cruiseTime = afterTaxi - path.climbDurationSec;
  const climbEnd: Vec3 = [
    path.taxiEnd[0] + climbFwdX * path.climbDistance,
    path.taxiEnd[1] + path.climbHeight,
    path.taxiEnd[2] + climbFwdZ * path.climbDistance,
  ];
  const holdSpeed = 3.2;
  const orbitR = path.key === 'plane-1' ? 34 : 28;
  const orbitCx = Math.max(
    -FLIGHT_BOUNDS.radius * 0.35,
    Math.min(FLIGHT_BOUNDS.radius * 0.35, climbEnd[0] * 0.35),
  );
  const orbitCz = Math.max(
    -FLIGHT_BOUNDS.radius * 0.45,
    Math.min(FLIGHT_BOUNDS.radius * 0.25, climbEnd[2] * 0.45 - 8),
  );
  const ang = taxiYaw + (cruiseTime * holdSpeed) / orbitR;
  const bob = Math.sin(cruiseTime * 0.45) * 0.25;
  const raw: Vec3 = [
    orbitCx + Math.sin(ang) * orbitR,
    climbEnd[1] + bob,
    orbitCz + Math.cos(ang) * orbitR,
  ];
  // Tangent heading along the circle (nose-forward)
  const tangentYaw = ang + Math.PI / 2;
  const rim = clampInsideFlightBounds(raw, tangentYaw);
  return basePose(
    path,
    rim.position,
    rim.yaw,
    0.03,
    rim.bankBias !== 0 ? rim.bankBias : 0.22,
    'cruise',
    true,
    airborneForSec,
  );
}

function distXZ(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

/**
 * Report separation / proximity only — does not rewrite flight paths.
 * Learners change heading with Simulation Tools, not an auto meet loop.
 */
export function applyConflictAvoidance(planes: PlanePose[]): {
  planes: PlanePose[];
  conflict: boolean;
  avoided: boolean;
  separationM: number | null;
} {
  const p1 = planes.find((p) => p.key === 'plane-1');
  const p2 = planes.find((p) => p.key === 'plane-2');
  if (!p1 || !p2 || !p1.airborne || !p2.airborne) {
    return { planes, conflict: false, avoided: false, separationM: null };
  }

  const sep = distXZ(p1.position, p2.position);
  const conflict = sep < CONFLICT_WARN_M;
  return {
    planes: planes.map((p) => ({
      ...p,
      separationM: sep,
      cockpitAlert: conflict,
    })),
    conflict,
    avoided: false,
    separationM: sep,
  };
}

/**
 * Plane poses for Simulation Tools + movers.
 * Always returns both planes (parked when not flying).
 */
export function allPlanePoses(
  elapsed1: number,
  flying1: boolean,
  elapsed2: number,
  flying2: boolean,
): PlanePose[] {
  const raw: PlanePose[] = [];
  const path1 = FLIGHT_PATHS.find((p) => p.key === 'plane-1');
  const path2 = FLIGHT_PATHS.find((p) => p.key === 'plane-2');
  if (path1) raw.push(planePoseForPath(path1, elapsed1, flying1));
  if (path2) raw.push(planePoseForPath(path2, elapsed2, flying2));
  return applyConflictAvoidance(raw).planes;
}

export function conflictStatus(
  elapsed1: number,
  flying1: boolean,
  elapsed2: number,
  flying2: boolean,
) {
  const raw: PlanePose[] = [];
  const path1 = FLIGHT_PATHS.find((p) => p.key === 'plane-1');
  const path2 = FLIGHT_PATHS.find((p) => p.key === 'plane-2');
  if (path1) raw.push(planePoseForPath(path1, elapsed1, flying1));
  if (path2) raw.push(planePoseForPath(path2, elapsed2, flying2));
  return applyConflictAvoidance(raw);
}

/** True once Aeroplane 1 has left the ground — unlocks Aeroplane 2. */
export function plane1IsInSky(pose: PlanePose | undefined): boolean {
  return Boolean(pose && pose.airborne && (pose.phase === 'climb' || pose.phase === 'weave' || pose.phase === 'cruise' || pose.phase === 'converge' || pose.phase === 'avoid'));
}

/** Local seat eye — pushed forward for a closer dash view. */
export const COCKPIT_SEAT_LOCAL = {
  forward: 0.55,
  up: 1.05,
  side: -0.1,
} as const;

/**
 * Left-pilot eye inside the Cessna cabin (X-Wing interior mounts around this point).
 */
export function cockpitCameraFor(plane: PlanePose): {
  position: Vec3;
  target: Vec3;
  fov: number;
  minDistance: number;
  maxDistance: number;
} {
  const fx = Math.sin(plane.yaw);
  const fz = Math.cos(plane.yaw);
  const rx = Math.cos(plane.yaw);
  const rz = -Math.sin(plane.yaw);
  // Seat inside Cessna fuselage — left of centerline, eye under the wing root
  const seatForward = COCKPIT_SEAT_LOCAL.forward;
  const seatUp = COCKPIT_SEAT_LOCAL.up;
  const seatSide = COCKPIT_SEAT_LOCAL.side;

  const position: Vec3 = [
    plane.position[0] + fx * seatForward + rx * seatSide,
    plane.position[1] + seatUp + plane.pitch * 0.4,
    plane.position[2] + fz * seatForward + rz * seatSide,
  ];
  // Look out the windshield over the nose
  const target: Vec3 = [
    plane.position[0] + fx * 22 + rx * seatSide * 0.1,
    plane.position[1] + seatUp * 0.7 + plane.pitch * 8,
    plane.position[2] + fz * 22 + rz * seatSide * 0.1,
  ];
  return { position, target, fov: 68, minDistance: 0.1, maxDistance: 2.5 };
}

/** Plane is in cockpit-capable flight (taxi / climb / sky). */
export function planeAllowsCockpit(pose: PlanePose | undefined): boolean {
  return Boolean(pose && pose.active && pose.phase !== 'parked');
}

/** Which plane mesh to hide while sitting in its cockpit. */
export function cockpitHidePlaneKey(mode: RadarCameraMode): string | null {
  if (mode === 'cockpit1') return 'plane-1';
  if (mode === 'cockpit2') return 'plane-2';
  return null;
}

/** Distance from radar sensor to a world point (m). */
export function flightRangeFromRadar(pos: Vec3): number {
  return worldDistanceM(pos, RADAR_SENSOR_POS);
}

/** Map servo degrees → world yaw (radians) for the radar dish. */
export function servoDegToYaw(deg: number): number {
  return ((90 - deg) * Math.PI) / 180;
}

/**
 * Continuous triangle sweep 0→180→0 over SWEEP_PERIOD_SEC.
 * Returns degrees.
 */
export function sweepAngleAt(timeSec: number): number {
  const half = SWEEP_PERIOD_SEC / 2;
  const cycle = ((timeSec % SWEEP_PERIOD_SEC) + SWEEP_PERIOD_SEC) % SWEEP_PERIOD_SEC;
  if (cycle <= half) {
    return SWEEP_MIN_DEG + (SWEEP_MAX_DEG - SWEEP_MIN_DEG) * (cycle / half);
  }
  return SWEEP_MAX_DEG - (SWEEP_MAX_DEG - SWEEP_MIN_DEG) * ((cycle - half) / half);
}

function angleDiffDeg(a: number, b: number): number {
  let d = Math.abs(a - b) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

/** World bearing from radar to a point, in the same degree space as the servo. */
export function bearingDegFromRadar(
  target: [number, number, number],
  radar = RADAR_SENSOR_POS,
): number {
  const dx = target[0] - radar[0];
  const dz = target[2] - radar[2];
  // yaw 0 = −Z in three.js after servoDegToYaw(90); invert for servo space
  const yaw = Math.atan2(dx, -dz);
  const degFromForward = (yaw * 180) / Math.PI;
  return 90 - degFromForward;
}

export function worldDistanceM(
  target: [number, number, number],
  radar = RADAR_SENSOR_POS,
): number {
  const dx = target[0] - radar[0];
  const dz = target[2] - radar[2];
  return Math.hypot(dx, dz);
}

/**
 * Simulated ultrasonic sample along the current sweep beam.
 * Maps meters → cm (scaled so runway distances fit the Part B threshold UI).
 */
export function sampleBeamDistanceCm(
  servoDeg: number,
  targets: Array<{ position: [number, number, number]; active: boolean }>,
): { distanceCm: number; hitLabel: string | null } {
  let bestM = Infinity;
  let hitLabel: string | null = null;

  for (const t of targets) {
    if (!t.active) continue;
    const bearing = bearingDegFromRadar(t.position);
    if (angleDiffDeg(bearing, servoDeg) > BEAM_HALF_WIDTH_DEG) continue;
    const dist = worldDistanceM(t.position);
    if (dist > MAX_RANGE_M) continue;
    if (dist < bestM) {
      bestM = dist;
      hitLabel = 'contact';
    }
  }

  if (!Number.isFinite(bestM)) {
    return { distanceCm: FAR_DISTANCE_CM, hitLabel: null };
  }

  // ~1 m world ≈ 4 cm on the student threshold scale (close contacts ~15–40 cm).
  const distanceCm = Math.min(FAR_DISTANCE_CM, Math.max(5, Math.round(bestM * 4)));
  return { distanceCm, hitLabel };
}
