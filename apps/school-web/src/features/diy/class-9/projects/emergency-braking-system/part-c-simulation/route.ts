/** Logistics route, obstacle generation, and delivery payment for the emergency-brake sim. */

export type RouteMode = 'easy';
export type DeliveryPhase = 'ready' | 'driving' | 'paused' | 'arrived' | 'shift-end';
export type ObstacleKind = 'pedestrian' | 'package' | 'rocks' | 'trolley' | 'barrier' | 'cone' | 'parked';
export type AlertState = 'idle' | 'safe' | 'brake';
export type MotorState = 'stopped' | 'forward' | 'reverse';

export const EXPECTED_TIME_S = 60;
export const ON_TIME_LIMIT_S = 75;
export const BRAKE_LOCK_S = 3;
export const LATE_RUPEE_PER_S = 10;
export const PACKAGES_PER_ORDER = 4;
export const SENSOR_MAX_CM = 400;
export const DEFAULT_DANGER_CM = 20;
/** World units from the cart origin to the nose. Sized for the larger street truck. */
const NOSE = 1.5;
/** How many centimetres one world unit represents in the ultrasonic reading. */
const CM_PER_UNIT = 32;
export const LANE_HALF = 1.05;
const HIT_HALF = 1.45;
/** Half-depth of each obstacle, so 20 cm is the gap to its near side, not its centre. */
const OBSTACLE_REACH: Record<ObstacleKind, number> = {
  rocks: 0.4,
  barrier: 0.5,
  package: 0.28,
  cone: 0.16,
  pedestrian: 0.32,
  trolley: 0.45,
  parked: 0.9,
};
/** Truck starts on the near end of the warehouse road and drives toward the far end. */
export const START_X = 0;
export const START_Z = 11;
export const START_YAW = Math.PI / 2;
/** Cobblestone street ends here. The house curve continues past this line. */
export const DEST_Z = -52.4;
const ROAD_LIMIT_X = 2.45;
const ROAD_LIMIT_Z = 40;
/** Centerline of the curve, from the street mouth to the end of the house road. */
export const CURVE_PATH: { x: number; z: number }[] = [
  { x: 0.47, z: -52.6 },
  { x: 0.47, z: -55.5 },
  { x: 0.5, z: -57.2 },
  { x: 1.05, z: -58.7 },
  { x: 2.05, z: -59.9 },
  { x: 3.6, z: -60.8 },
  { x: 5.2, z: -61.5 },
  { x: 6.35, z: -62.15 },
];

/** The four boxes from the truck bed, on the road at the foot of the house stairs. */
export const ROAD_BOXES: { x: number; z: number }[] = [
  { x: 7.15, z: -64.05 },
  { x: 7.75, z: -64.25 },
  { x: 7.2, z: -64.6 },
  { x: 7.8, z: -64.75 },
];

/** Aisle inside the warehouse: dock, straight run, crossing, curve, maintenance, destination. */
const PATH_POINTS = [
  { x: -6.2, z: 1.55 },
  { x: -6.2, z: -1.55 },
  { x: -2.0, z: -1.95 },
  { x: 2.0, z: -1.75 },
  { x: 6.2, z: -1.35 },
  { x: 6.2, z: 1.7 },
];

interface PathSeg {
  length: number;
  start: number;
  x: number;
  z: number;
  tx: number;
  tz: number;
}

function buildPath() {
  const segs: PathSeg[] = [];
  let cursor = 0;
  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const a = PATH_POINTS[i]!;
    const b = PATH_POINTS[i + 1]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz) || 1;
    segs.push({ length, start: cursor, x: a.x, z: a.z, tx: dx / length, tz: dz / length });
    cursor += length;
  }
  return { segs, length: cursor };
}

const PATH = buildPath();
export const PATH_LENGTH = PATH.length;
/** Forward is quick enough to drive the street. Reverse stays a little slower. */
export const DRIVE_SPEED = 4.2;
export const REVERSE_SPEED = 2.6;
export const STEER_SPEED = 1.35;

/** Distance along the path where the labelled zones sit, for scenery. */
export const ZONES = {
  straightEnd: PATH.segs[0]!.start + PATH.segs[0]!.length,
  crossing: PATH.segs[1]!.start + PATH.segs[1]!.length * 0.45,
  curve: PATH.segs[2]!.start,
  maintenance: PATH.segs[4]!.start + PATH.segs[4]!.length * 0.35,
  destination: PATH_LENGTH,
};

export interface Pose {
  x: number;
  z: number;
  tx: number;
  tz: number;
  rx: number;
  rz: number;
  yaw: number;
}

export function samplePath(distance: number): Pose {
  const s = Math.max(0, Math.min(PATH.length, distance));
  let seg = PATH.segs[PATH.segs.length - 1]!;
  for (const candidate of PATH.segs) {
    if (s <= candidate.start + candidate.length) {
      seg = candidate;
      break;
    }
  }
  const t = s - seg.start;
  const x = seg.x + seg.tx * t;
  const z = seg.z + seg.tz * t;
  return {
    x,
    z,
    tx: seg.tx,
    tz: seg.tz,
    rx: seg.tz,
    rz: -seg.tx,
    yaw: -Math.PI / 2 + Math.atan2(seg.tx, seg.tz),
  };
}

export function poseAt(distance: number, lateral: number): Pose {
  const pose = samplePath(distance);
  return { ...pose, x: pose.x + pose.rx * lateral, z: pose.z + pose.rz * lateral };
}

export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  s: number;
  lateral: number;
  homeLateral: number;
  x: number;
  z: number;
  sudden: boolean;
  triggered: boolean;
  y: number;
  braked: boolean;
  passed: boolean;
  latched: boolean;
  /** Without a sensor the truck drives through and the piece breaks apart. */
  broken: boolean;
}

export interface Runtime {
  phase: DeliveryPhase;
  mode: RouteMode;
  s: number;
  lateral: number;
  x: number;
  z: number;
  yaw: number;
  distanceCm: number;
  alert: AlertState;
  motors: MotorState;
  brakeLock: number;
  brakeCount: number;
  drivingTime: number;
  safePassed: number;
  obstacles: Obstacle[];
  programReady: boolean;
  dangerCm: number;
  clock: number;
  orderSeed: number;
  /** Distance along the house curve. Negative until the truck reaches that road. */
  curveDistance: number;
  /** Thumbs-up greeting at the curve end has finished. */
  missionReady: boolean;
  /** Walker crossing the road, or null when nobody is crossing. */
  crossing: Crossing | null;
  /** Ultrasonic circuit is mounted and distance detection is on. */
  sensorOn: boolean;
  /** Seconds until the next piece of debris appears ahead. */
  debrisIn: number;
  /** Seconds until the next person walks onto the road. */
  walkerIn: number;
  /** Bumper impacts. The hood dent shows once this is above zero. */
  dent: number;
  crashSeq: number;
  screamSeq: number;
  shards: RoadShard[];
  /** Where the struck walker fell. Null until a hit. */
  hitMan: HitMan | null;
  /** Forward stays locked after a crash until the driver releases accelerate. */
  crashHold: boolean;
}

export interface RoadShard {
  id: number;
  x: number;
  z: number;
}

export interface HitMan {
  x: number;
  z: number;
  yaw: number;
}

export interface Crossing {
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  /** 0 on the near side of the road, 1 on the far side. */
  progress: number;
  hit: boolean;
  latched: boolean;
}

export interface DriveInput {
  accelerate: boolean;
  reverse: boolean;
  steer: -1 | 0 | 1;
}

export interface ShiftStats {
  deliveries: number;
  packages: number;
  safePassed: number;
  brakes: number;
  onTime: number;
  delayed: number;
  totalTime: number;
  earnings: number;
}

export const EMPTY_SHIFT: ShiftStats = {
  deliveries: 0,
  packages: 0,
  safePassed: 0,
  brakes: 0,
  onTime: 0,
  delayed: 0,
  totalTime: 0,
  earnings: 0,
};

export interface PayResult {
  actualTime: number;
  lateTime: number;
  deduction: number;
  bonus: number;
  base: number;
  earnings: number;
  onTime: boolean;
  lostToDelay: boolean;
}

export function modePay(_mode: RouteMode) {
  return { base: 500, bonus: 100, label: 'Easy Mode' };
}

/** Final earnings. The 3s brake stop is already inside actualTime — do not add it again. */
export function computePay(mode: RouteMode, actualTime: number): PayResult {
  const { base, bonus } = modePay(mode);
  const lateTime = Math.max(0, actualTime - ON_TIME_LIMIT_S);
  const deduction = lateTime * LATE_RUPEE_PER_S;
  const onTime = actualTime <= ON_TIME_LIMIT_S;
  const appliedBonus = onTime ? bonus : 0;
  const earnings = Math.max(0, base + appliedBonus - deduction);
  return {
    actualTime,
    lateTime,
    deduction,
    bonus: appliedBonus,
    base,
    earnings,
    onTime,
    lostToDelay: earnings === 0 && lateTime > 0,
  };
}

export function actualDeliveryTime(runtime: Pick<Runtime, 'drivingTime' | 'brakeCount'>) {
  return runtime.drivingTime + runtime.brakeCount * BRAKE_LOCK_S;
}

/** The lane starts empty. Debris appears only from the Add buttons. */
export function generateObstacles(_mode: RouteMode, _seed: number): Obstacle[] {
  return [];
}

export function createRuntime(mode: RouteMode, orderSeed: number): Runtime {
  return {
    phase: 'ready',
    mode,
    s: 0,
    lateral: 0,
    x: START_X,
    z: START_Z,
    yaw: START_YAW,
    distanceCm: SENSOR_MAX_CM,
    alert: 'idle',
    motors: 'stopped',
    brakeLock: 0,
    brakeCount: 0,
    drivingTime: 0,
    safePassed: 0,
    obstacles: generateObstacles(mode, orderSeed),
    programReady: false,
    dangerCm: DEFAULT_DANGER_CM,
    clock: 0,
    orderSeed,
    curveDistance: -1,
    missionReady: false,
    crossing: null,
    sensorOn: true,
    debrisIn: 6,
    walkerIn: 3,
    dent: 0,
    crashSeq: 0,
    screamSeq: 0,
    shards: [],
    hitMan: null,
    crashHold: false,
  };
}

/** Sends a walker across the straight street, never onto the house curve. */
const STREET_WALKER_Z = DEST_Z + 1.8;

export function startPedestrianCrossing(runtime: Runtime) {
  if (runtime.curveDistance >= 0 || runtime.z <= STREET_WALKER_Z + 3.6) return false;
  const forward = headingOf(runtime.yaw);
  if (forward.z > -0.35) return false;
  let ahead = 4.2 + Math.random() * 4.2;
  const room = (runtime.z - STREET_WALKER_Z) / Math.max(0.35, -forward.z);
  ahead = Math.min(ahead, room - 0.5);
  if (ahead < 3.4) return false;
  const sideX = -forward.z;
  const sideZ = forward.x;
  const half = 2.2;
  const centerX = runtime.x + forward.x * ahead;
  const centerZ = runtime.z + forward.z * ahead;
  const sign = Math.random() < 0.5 ? -1 : 1;
  const fromX = centerX - sideX * half * sign;
  const fromZ = centerZ - sideZ * half * sign;
  const toX = centerX + sideX * half * sign;
  const toZ = centerZ + sideZ * half * sign;
  if (fromZ <= STREET_WALKER_Z || toZ <= STREET_WALKER_Z || centerZ <= STREET_WALKER_Z) return false;
  runtime.crossing = {
    fromX,
    fromZ,
    toX,
    toZ,
    progress: 0,
    hit: false,
    latched: false,
  };
  return true;
}

export function headingOf(yaw: number) {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

function nearestThreat(runtime: Runtime) {
  const forward = headingOf(runtime.yaw);
  const noseX = runtime.x + forward.x * NOSE;
  const noseZ = runtime.z + forward.z * NOSE;
  let best = SENSOR_MAX_CM;
  let threat: Obstacle | null = null;
  for (const obstacle of runtime.obstacles) {
    if (obstacle.broken || obstacle.y > 0.55) continue;
    const dx = obstacle.x - noseX;
    const dz = obstacle.z - noseZ;
    const ahead = dx * forward.x + dz * forward.z;
    const side = Math.abs(dx * forward.z - dz * forward.x);
    if (ahead <= -0.15 || side > HIT_HALF) continue;
    const gap = ahead - (OBSTACLE_REACH[obstacle.kind] ?? 0.3);
    const cm = Math.max(0, gap * CM_PER_UNIT);
    if (cm < best) {
      best = cm;
      threat = obstacle;
    }
  }
  return { cm: Math.round(best), threat };
}

const DEBRIS_KINDS = new Set<ObstacleKind>(['rocks', 'barrier', 'package', 'cone']);

/** Clear stones, barriers, boxes, and cones from the road. */
export function removeDebris(runtime: Runtime) {
  runtime.obstacles = runtime.obstacles.filter((obstacle) => !DEBRIS_KINDS.has(obstacle.kind));
}

/** Drop a stone, debris barrier, or box a short distance in front of the truck. */
export function placeInFront(runtime: Runtime, kind: 'rocks' | 'barrier' | 'package', ahead = 2.4) {
  const forward = headingOf(runtime.yaw);
  const id = runtime.obstacles.reduce((max, obstacle) => Math.max(max, obstacle.id), 0) + 1;
  const side = (Math.random() - 0.5) * 0.7;
  const rightX = -forward.z;
  const rightZ = forward.x;
  runtime.obstacles.push({
    id,
    kind,
    s: runtime.s,
    lateral: side,
    homeLateral: side,
    x: clamp(runtime.x + forward.x * (NOSE + ahead) + rightX * side, -ROAD_LIMIT_X, ROAD_LIMIT_X),
    z: clamp(runtime.z + forward.z * (NOSE + ahead) + rightZ * side, DEST_Z, ROAD_LIMIT_Z),
    sudden: false,
    triggered: true,
    y: 0,
    braked: false,
    passed: false,
    latched: false,
    broken: false,
  });
}

const DEBRIS_CHOICES = ['rocks', 'barrier', 'package'] as const;

function walkerPoint(runtime: Runtime) {
  const crossing = runtime.crossing;
  if (!crossing || crossing.hit) return null;
  const t = crossing.progress;
  return {
    x: crossing.fromX + (crossing.toX - crossing.fromX) * t,
    z: crossing.fromZ + (crossing.toZ - crossing.fromZ) * t,
  };
}

function gapToPoint(runtime: Runtime, x: number, z: number, reach: number) {
  const forward = headingOf(runtime.yaw);
  const noseX = runtime.x + forward.x * NOSE;
  const noseZ = runtime.z + forward.z * NOSE;
  const dx = x - noseX;
  const dz = z - noseZ;
  const ahead = dx * forward.x + dz * forward.z;
  const side = Math.abs(dx * forward.z - dz * forward.x);
  return { ahead, side, cm: Math.max(0, (ahead - reach) * CM_PER_UNIT) };
}

/** Distance to the person walking across, if they are still in the lane ahead. */
function walkerCm(runtime: Runtime) {
  const point = walkerPoint(runtime);
  if (!point || runtime.crossing!.progress >= 1) return null;
  const gap = gapToPoint(runtime, point.x, point.z, OBSTACLE_REACH.pedestrian);
  if (gap.ahead <= -0.15 || gap.side > HIT_HALF) return null;
  return gap.cm;
}

function liveDebris(runtime: Runtime) {
  return runtime.obstacles.filter((obstacle) => DEBRIS_KINDS.has(obstacle.kind) && !obstacle.broken && !obstacle.passed).length;
}

function spawnRoadHazards(runtime: Runtime, step: number) {
  if (runtime.crossing && runtime.crossing.progress >= 1 && !runtime.crossing.hit) runtime.crossing = null;
  if (runtime.curveDistance >= 0 || runtime.motors !== 'forward') return;
  runtime.debrisIn -= step;
  const open = liveDebris(runtime);
  const cap = runtime.sensorOn ? 1 : 6;
  if (runtime.debrisIn <= 0 && open < cap) {
    const kind = DEBRIS_CHOICES[Math.floor(Math.random() * DEBRIS_CHOICES.length)]!;
    placeInFront(runtime, kind, runtime.sensorOn ? 3.2 : 2.6 + Math.random() * 4.2);
    runtime.debrisIn = runtime.sensorOn ? 8 + Math.random() * 6 : 1.3 + Math.random() * 1.5;
  }
  runtime.walkerIn -= step;
  if (runtime.walkerIn <= 0 && !runtime.crossing) {
    runtime.walkerIn = startPedestrianCrossing(runtime) ? 5 + Math.random() * 4 : 1.2;
  }
}

/** Crash stop. Forward stays off until the driver lets go of accelerate. */
function haltAfterCrash(runtime: Runtime) {
  runtime.motors = 'stopped';
  runtime.crashHold = true;
  runtime.brakeLock = Math.max(runtime.brakeLock, 1.5);
}

/** No sensor: the truck drives through whatever is in the lane, then stops. */
function strikeThrough(runtime: Runtime) {
  if (runtime.sensorOn || runtime.motors !== 'forward') return;
  let crashed = false;
  for (const obstacle of runtime.obstacles) {
    if (obstacle.broken || !DEBRIS_KINDS.has(obstacle.kind)) continue;
    const gap = gapToPoint(runtime, obstacle.x, obstacle.z, OBSTACLE_REACH[obstacle.kind] ?? 0.3);
    if (gap.ahead < 0.28 && gap.ahead > -0.55 && gap.side < 1.2) {
      obstacle.broken = true;
      obstacle.passed = true;
      runtime.dent += 1;
      runtime.crashSeq += 1;
      runtime.shards.push({ id: obstacle.id, x: obstacle.x, z: obstacle.z });
      crashed = true;
    }
  }
  const point = walkerPoint(runtime);
  const crossing = runtime.crossing;
  if (point && crossing && !crossing.hit) {
    const gap = gapToPoint(runtime, point.x, point.z, OBSTACLE_REACH.pedestrian);
    if (gap.ahead < 0.4 && gap.ahead > -0.3 && gap.side < 0.9) {
      crossing.hit = true;
      const lie = headingOf(runtime.yaw);
      const sideX = -lie.z;
      const sideZ = lie.x;
      const noseX = runtime.x + lie.x * NOSE;
      const noseZ = runtime.z + lie.z * NOSE;
      const lateral = Math.max(-0.55, Math.min(0.55, (point.x - noseX) * sideX + (point.z - noseZ) * sideZ));
      runtime.hitMan = {
        x: noseX + lie.x * 0.28 + sideX * lateral,
        z: noseZ + lie.z * 0.28 + sideZ * lateral,
        yaw: Math.atan2(lie.x, lie.z),
      };
      runtime.screamSeq += 1;
      runtime.dent += 1;
      runtime.crossing = null;
      runtime.walkerIn = 2 + Math.random() * 3;
      crashed = true;
    }
  }
  if (crashed) haltAfterCrash(runtime);
}

export function stepDelivery(runtime: Runtime, input: DriveInput, dt: number) {
  const step = Math.min(0.05, dt);
  if (runtime.phase !== 'driving') {
    runtime.motors = 'stopped';
    if (runtime.phase === 'paused') {
      const sensed = nearestThreat(runtime);
      const personCm = walkerCm(runtime);
      const cm = personCm == null ? sensed.cm : Math.min(sensed.cm, personCm);
      runtime.distanceCm = runtime.sensorOn ? Math.round(cm) : SENSOR_MAX_CM;
      runtime.alert = runtime.sensorOn && ((sensed.threat && sensed.cm <= runtime.dangerCm) || (personCm != null && personCm <= runtime.dangerCm))
        ? 'brake'
        : runtime.sensorOn
          ? 'safe'
          : 'idle';
    } else if (runtime.phase === 'ready') runtime.alert = 'idle';
    return;
  }

  runtime.clock += step;
  spawnRoadHazards(runtime, step);
  const forward = headingOf(runtime.yaw);
  for (const obstacle of runtime.obstacles) {
    if (obstacle.broken) {
      obstacle.passed = true;
      continue;
    }
    const dx = obstacle.x - runtime.x;
    const dz = obstacle.z - runtime.z;
    const ahead = dx * forward.x + dz * forward.z;
    if (obstacle.kind === 'pedestrian') {
      const sway = ahead < 5.5 && ahead > -1.2 ? Math.sin(runtime.clock * 0.85 + obstacle.id) * 0.85 : 0;
      obstacle.x = obstacle.homeLateral + sway;
    } else if (obstacle.kind === 'trolley') {
      obstacle.x = obstacle.homeLateral + Math.sin(runtime.clock * 0.4 + obstacle.id) * 0.55;
    }
    if (obstacle.sudden && ahead < 5.5) obstacle.triggered = true;
    if (obstacle.sudden && obstacle.triggered && obstacle.kind !== 'pedestrian' && obstacle.kind !== 'trolley') {
      obstacle.x += (obstacle.homeLateral - obstacle.x) * Math.min(1, step * 7);
      if (obstacle.kind === 'package') obstacle.y = Math.max(0, obstacle.y - step * 7);
    }
    if (!obstacle.passed && ahead < -1.6) {
      obstacle.passed = true;
      if (!obstacle.braked) runtime.safePassed += 1;
    }
  }

  const sensed = nearestThreat(runtime);
  const personCm = walkerCm(runtime);
  const cm = personCm == null ? sensed.cm : Math.min(sensed.cm, personCm);
  const threat = sensed.threat;
  runtime.distanceCm = runtime.sensorOn ? Math.round(cm) : SENSOR_MAX_CM;
  const inDanger = runtime.sensorOn && ((Boolean(threat) && sensed.cm <= runtime.dangerCm) || (personCm != null && personCm <= runtime.dangerCm));
  runtime.alert = inDanger ? 'brake' : runtime.sensorOn ? 'safe' : 'idle';

  if (runtime.crashHold && !input.accelerate) runtime.crashHold = false;
  const accelerate = input.accelerate && !runtime.crashHold;

  if (input.steer) runtime.yaw -= input.steer * STEER_SPEED * step;

  if (runtime.brakeLock > 0) {
    runtime.brakeLock = Math.max(0, runtime.brakeLock - step);
    runtime.motors = 'stopped';
    runtime.alert = 'brake';
    return;
  }

  runtime.drivingTime += step;

  const programmedStop = inDanger;
  const blocked = inDanger;
  const personStop = inDanger && personCm != null && (personCm <= sensed.cm || !threat);
  if (personStop && runtime.crossing && !runtime.crossing.latched) {
    runtime.crossing.latched = true;
    runtime.brakeCount += 1;
    runtime.brakeLock = BRAKE_LOCK_S;
    runtime.motors = 'stopped';
    runtime.alert = 'brake';
    return;
  }
  if (programmedStop && threat && !threat.latched && !personStop) {
    threat.latched = true;
    threat.braked = true;
    runtime.brakeCount += 1;
    runtime.brakeLock = BRAKE_LOCK_S;
    runtime.motors = 'stopped';
    runtime.alert = 'brake';
    return;
  }
  if (!inDanger && threat) threat.latched = false;
  for (const obstacle of runtime.obstacles) {
    if (obstacle !== threat) obstacle.latched = false;
  }

  const drive = headingOf(runtime.yaw);
  if (input.reverse) {
    moveTruck(runtime, -drive.x * REVERSE_SPEED * step, -drive.z * REVERSE_SPEED * step);
    runtime.motors = 'reverse';
  } else if (accelerate && !blocked) {
    moveTruck(runtime, drive.x * DRIVE_SPEED * step, drive.z * DRIVE_SPEED * step);
    runtime.motors = 'forward';
  } else {
    runtime.motors = 'stopped';
  }

  const stairX = 8.2;
  const stairZ = -63.6;
  if (runtime.curveDistance >= 0 && Math.hypot(runtime.x - stairX, runtime.z - stairZ) < 2.2) {
    runtime.phase = 'arrived';
    runtime.motors = 'stopped';
    runtime.alert = runtime.sensorOn ? 'safe' : 'idle';
    runtime.distanceCm = SENSOR_MAX_CM;
  }

  if (runtime.phase === 'driving') strikeThrough(runtime);
}

function moveTruck(runtime: Runtime, dx: number, dz: number) {
  const nextX = runtime.x + dx;
  const nextZ = runtime.z + dz;
  const houseRoad = runtime.curveDistance >= 0 || nextZ <= DEST_Z;
  if (houseRoad) {
    runtime.x = clamp(nextX, -3, 11);
    runtime.z = clamp(nextZ, -67, ROAD_LIMIT_Z);
    runtime.curveDistance = runtime.z > DEST_Z + 0.6 ? -1 : Math.max(0, runtime.curveDistance);
  } else {
    runtime.x = clamp(nextX, -ROAD_LIMIT_X, ROAD_LIMIT_X);
    runtime.z = clamp(nextZ, DEST_Z, ROAD_LIMIT_Z);
  }
  runtime.s = Math.max(0, START_Z - runtime.z);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function roadSamples(stride = 4) {
  const poses: Pose[] = [];
  for (let s = 0; s <= PATH_LENGTH; s += stride) poses.push(samplePath(s));
  poses.push(samplePath(PATH_LENGTH));
  return poses;
}
