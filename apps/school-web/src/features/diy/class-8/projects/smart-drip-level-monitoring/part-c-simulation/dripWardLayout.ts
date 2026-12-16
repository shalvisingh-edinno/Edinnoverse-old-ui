/** Shared ward layout — 6 beds left, 6 beds right, straight head-rail nurse patrol. */

export const FLOOR_Y = 0.02;
export const LEFT_BED_X = -3.85;
export const RIGHT_BED_X = 3.85;
export const BEDS_PER_SIDE = 6;
export const BED_H = 0.9;
export const BED_MAX = 1.42;
export const BED_Z_START = -5.1;
export const BED_Z_STEP = 1.38;
export const AISLE_X = -0.42;
/** Nurse stands at bed head — both rows, pillow end (−Z in bed space → outer wall). */
export const LEFT_HEAD_X = LEFT_BED_X - BED_MAX * 0.5 - 0.2;
export const RIGHT_HEAD_X = RIGHT_BED_X + BED_MAX * 0.5 + 0.2;
export const GAP_Z_OFFSET = 0.62;

export const ROW_Z = Array.from(
  { length: BEDS_PER_SIDE },
  (_, i) => BED_Z_START - i * BED_Z_STEP,
) as number[];

export const MATTRESS_Y = FLOOR_Y + BED_H * 0.56;

/** Left head rail — face +X toward drip stand + patient. */
const FACE_LEFT = Math.PI / 2;
/** Right head rail — face −X toward drip stand + patient. */
const FACE_RIGHT = -Math.PI / 2;
/** Beside the pillow, past the headboard, clear of the patient and IV pole. */
const HEAD_STOP_LOCAL_X = 0.28;
const HEAD_STOP_LOCAL_Z = -1.38;

export interface WardBedSpot {
  id: string;
  side: 'left' | 'right';
  bedPosition: [number, number, number];
  bedRotationY: number;
  sleeperPosition: [number, number, number];
  /** Extra Y rotation for lying patient (e.g. 180° when bed is flipped). */
  sleeperRotationY?: number;
  /** Extra yaw in bed space — 0 lets the flipped bed yaw (±π/2) rotate the curtain. */
  curtainLocalRotationY: number;
  /** Aisle-side placement in bed local space. */
  curtainBedLocal: [number, number, number];
  /** Nurse stop at this bed’s head (for refill response). */
  nurseStop: { x: number; z: number; faceY: number };
}

/** Bed-local offset — hospital bed headboard is −Z; drip follows bed yaw. */
export const DRIP_HEAD_LOCAL: [number, number, number] = [0, 0, -0.78];
export const DRIP_HEAD_LOCAL_ROT_Y = -Math.PI / 2;
/** IV pole height (world metres). */
export const DRIP_STAND_H = 1.65;
/** Ultrasonic + LED sit on the upper pole, just under the bag hooks. */
export const DRIP_SENSOR_Y = DRIP_STAND_H * 0.88;

/** Aisle-side offset in bed local +Z (both row yaws map +Z → aisle). */
export const CURTAIN_BED_LOCAL: [number, number, number] = [0, 0, 0.88];

/** World XZ of the IV stand for a bed (matches DripWardInterior parenting). */
export function dripStandWorldXZ(spot: WardBedSpot): { x: number; z: number } {
  const [lx, , lz] = DRIP_HEAD_LOCAL;
  const yaw = spot.bedRotationY;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return {
    x: spot.bedPosition[0] + lx * cos + lz * sin,
    z: spot.bedPosition[2] - lx * sin + lz * cos,
  };
}

/** Face the drip bottle from the nurse stop (not down the mattress). */
export function faceYawTowardDrip(nurseX: number, nurseZ: number, spot: WardBedSpot): number {
  const drip = dripStandWorldXZ(spot);
  const dx = drip.x - nurseX;
  const dz = drip.z - nurseZ;
  if (Math.abs(dx) + Math.abs(dz) < 0.001) {
    return spot.side === 'left' ? FACE_LEFT : FACE_RIGHT;
  }
  return Math.atan2(dx, dz);
}

/** World XZ just outside this bed’s headboard, facing the patient. */
function headStop(
  bedX: number,
  bedZ: number,
  yaw: number,
  localX = HEAD_STOP_LOCAL_X,
  localZ = HEAD_STOP_LOCAL_Z,
): { x: number; z: number; faceY: number } {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const x = bedX + localX * cos + localZ * sin;
  const z = bedZ - localX * sin + localZ * cos;
  return { x, z, faceY: Math.atan2(bedX - x, bedZ - z) };
}

export function createWardBedSpots(options?: {
  bedsPerSide?: number;
  zStart?: number;
  zStep?: number;
  /** Bed-local stand. Head is −Z; smaller |z| stands closer to the pillow. */
  headStopLocal?: { x: number; z: number };
}): WardBedSpot[] {
  const bedsPerSide = options?.bedsPerSide ?? BEDS_PER_SIDE;
  const zStart = options?.zStart ?? BED_Z_START;
  const zStep = options?.zStep ?? BED_Z_STEP;
  const headX = options?.headStopLocal?.x ?? HEAD_STOP_LOCAL_X;
  const headZ = options?.headStopLocal?.z ?? HEAD_STOP_LOCAL_Z;
  const rowZ = Array.from({ length: bedsPerSide }, (_, i) => zStart - i * zStep);

  return rowZ.flatMap((z, row) => {
    const left: WardBedSpot = {
      id: `L${row + 1}`,
      side: 'left',
      bedPosition: [LEFT_BED_X, FLOOR_Y, z],
      bedRotationY: Math.PI / 2,
      sleeperPosition: [LEFT_BED_X, MATTRESS_Y, z],
      curtainLocalRotationY: 0,
      curtainBedLocal: CURTAIN_BED_LOCAL,
      nurseStop: headStop(LEFT_BED_X, z, Math.PI / 2, headX, headZ),
    };

    const right: WardBedSpot = {
      id: `R${row + 1}`,
      side: 'right',
      bedPosition: [RIGHT_BED_X, FLOOR_Y, z],
      bedRotationY: -Math.PI / 2,
      sleeperPosition: [RIGHT_BED_X, MATTRESS_Y, z],
      sleeperRotationY: Math.PI,
      /** Bed yaw −π/2 vs +π/2 rotates curtain 180° — no extra π. */
      curtainLocalRotationY: 0,
      curtainBedLocal: CURTAIN_BED_LOCAL,
      nurseStop: headStop(RIGHT_BED_X, z, -Math.PI / 2, headX, headZ),
    };

    return [left, right];
  });
}

/** Class 8 Smart Drip — six beds each side. */
export const WARD_BED_SPOTS: WardBedSpot[] = createWardBedSpots();

/** Patient Assistance overrides this so the nurse walks the six-bed ward. */
let wardBedSpotOverride: readonly WardBedSpot[] | null = null;
/** Class 8 reception is scale 1. A larger desk needs a matching blocker. */
let receptionBlockScale = 1;
/** Pulls the reception blocker with a moved desk. */
let receptionBlockOffsetX = 0;
let receptionBlockOffsetZ = 0;
/** Narrows the reception blocker on X. 1 keeps the Class 8 width. */
let receptionBlockWidthScale = 1;
/** Patient beds leave a pocket beside the pillow. Null keeps the Class 8 mattress box. */
let bedBlockOverride: { hx: number; hz: number } | null = null;
/** Extra box on the aisle curtain so the nurse walks around the cloth. */
let curtainBlock: { hx: number; hz: number } | null = null;

export function setWardBedSpotOverride(spots: readonly WardBedSpot[] | null) {
  wardBedSpotOverride = spots;
}

export function setNurseReceptionBlockScale(scale: number) {
  receptionBlockScale = scale;
}

export function setNurseReceptionBlockOffset(x: number, z: number) {
  receptionBlockOffsetX = x;
  receptionBlockOffsetZ = z;
}

export function setNurseReceptionBlockWidth(widthScale: number) {
  receptionBlockWidthScale = widthScale;
}

export function setNurseBedBlock(block: { hx: number; hz: number } | null) {
  bedBlockOverride = block;
}

export function setNurseCurtainBlock(block: { hx: number; hz: number } | null) {
  curtainBlock = block;
}

export function getWardBedSpots(): readonly WardBedSpot[] {
  return wardBedSpotOverride ?? WARD_BED_SPOTS;
}

export function getWardBedSpot(id: string): WardBedSpot | undefined {
  return getWardBedSpots().find((s) => s.id === id);
}

export const WARD_FRONT_Z = ROW_Z[0]! + GAP_Z_OFFSET;
export const WARD_BACK_Z = ROW_Z[ROW_Z.length - 1]! - GAP_Z_OFFSET;

/**
 * Nurse station in the open front aisle (not behind beds).
 * Reception + UKSW room block the back cross-corridor — never route there.
 */
export const NURSE_STATION_X = AISLE_X;
export const NURSE_STATION_Z = WARD_FRONT_Z + 0.55;
/** Face into the ward (−Z toward the bed rows). */
export const NURSE_STATION_FACE_Y = Math.PI;

type NurseRoutePoint = { x: number; z: number; faceY: number };
type BlockBox = { x: number; z: number; yaw: number; hx: number; hz: number };

/** Body radius kept between the nurse and beds, the desk, and other people. */
const NURSE_CLEAR = 0.36;

function inBedSpace(dx: number, dz: number, yaw: number) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  return { lx: dx * cos - dz * sin, lz: dx * sin + dz * cos };
}

function hitBox(x: number, z: number, box: BlockBox) {
  const local = inBedSpace(x - box.x, z - box.z, box.yaw);
  return Math.abs(local.lx) <= box.hx && Math.abs(local.lz) <= box.hz;
}

function walkObstacles(): BlockBox[] {
  const beds = getWardBedSpots().map((spot) => ({
    x: spot.bedPosition[0],
    z: spot.bedPosition[2],
    yaw: spot.bedRotationY,
    hx: bedBlockOverride?.hx ?? 0.78 + NURSE_CLEAR,
    hz: bedBlockOverride?.hz ?? 0.92 + NURSE_CLEAR,
  }));
  const cloth = curtainBlock;
  const curtains = cloth
    ? getWardBedSpots().map((spot) => {
        const [lx, , lz] = spot.curtainBedLocal;
        const yaw = spot.bedRotationY;
        const cos = Math.cos(yaw);
        const sin = Math.sin(yaw);
        return {
          x: spot.bedPosition[0] + lx * cos + lz * sin,
          z: spot.bedPosition[2] - lx * sin + lz * cos,
          yaw,
          hx: cloth.hx,
          hz: cloth.hz,
        };
      })
    : [];
  const reception = receptionBlockScale;
  return [
    ...beds,
    ...curtains,
    // Reception counter. Staff carpet behind it (more −Z) stays open.
    {
      x: -2.95 + receptionBlockOffsetX,
      z: -14.55 + receptionBlockOffsetZ,
      yaw: 0,
      hx: 2.85 * reception * receptionBlockWidthScale,
      hz: 1.15 * reception,
    },
    // UKSW room shell beside the reception.
    { x: 2.35 + receptionBlockOffsetX, z: -13.4 + receptionBlockOffsetZ, yaw: 0, hx: 1.9 * receptionBlockWidthScale, hz: 1.9 },
  ];
}

function lineClear(x0: number, z0: number, x1: number, z1: number, boxes: BlockBox[]) {
  const dist = Math.hypot(x1 - x0, z1 - z0);
  const steps = Math.max(1, Math.ceil(dist / 0.22));
  for (let i = 1; i < steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const z = z0 + (z1 - z0) * t;
    if (boxes.some((box) => hitBox(x, z, box))) return false;
  }
  return true;
}

const GRID_X0 = -8;
const GRID_Z0 = -17.6;
const GRID_CELL = 0.4;
const GRID_NX = 40;
const GRID_NZ = 56;

function cellOf(x: number, z: number) {
  return {
    i: Math.max(0, Math.min(GRID_NX - 1, Math.round((x - GRID_X0) / GRID_CELL))),
    j: Math.max(0, Math.min(GRID_NZ - 1, Math.round((z - GRID_Z0) / GRID_CELL))),
  };
}

function worldOf(i: number, j: number) {
  return { x: GRID_X0 + i * GRID_CELL, z: GRID_Z0 + j * GRID_CELL };
}

function nearestOpen(
  x: number,
  z: number,
  boxes: BlockBox[],
): { i: number; j: number } | null {
  const origin = cellOf(x, z);
  for (let ring = 0; ring <= 8; ring += 1) {
    for (let dj = -ring; dj <= ring; dj += 1) {
      for (let di = -ring; di <= ring; di += 1) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== ring) continue;
        const i = origin.i + di;
        const j = origin.j + dj;
        if (i < 0 || j < 0 || i >= GRID_NX || j >= GRID_NZ) continue;
        const point = worldOf(i, j);
        if (!boxes.some((box) => hitBox(point.x, point.z, box))) return { i, j };
      }
    }
  }
  return null;
}

/** Shortest walk on open floor. Straightens the grid path when the line stays clear. */
function shortestWalk(x0: number, z0: number, x1: number, z1: number): { x: number; z: number }[] {
  const boxes = walkObstacles();
  const start = nearestOpen(x0, z0, boxes);
  const goal = nearestOpen(x1, z1, boxes);
  if (!start || !goal) return [{ x: x1, z: z1 }];
  if (start.i === goal.i && start.j === goal.j) return [{ x: x1, z: z1 }];

  const key = (i: number, j: number) => i + j * GRID_NX;
  const open: { i: number; j: number; f: number }[] = [];
  const gScore = new Map<number, number>();
  const came = new Map<number, number>();
  const startKey = key(start.i, start.j);
  const goalKey = key(goal.i, goal.j);
  gScore.set(startKey, 0);
  const goalWorld = worldOf(goal.i, goal.j);
  open.push({
    i: start.i,
    j: start.j,
    f: Math.hypot(goalWorld.x - worldOf(start.i, start.j).x, goalWorld.z - worldOf(start.i, start.j).z),
  });

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let found = false;
  while (open.length) {
    let best = 0;
    for (let n = 1; n < open.length; n += 1) {
      if (open[n]!.f < open[best]!.f) best = n;
    }
    const current = open.splice(best, 1)[0]!;
    const currentKey = key(current.i, current.j);
    if (currentKey === goalKey) {
      found = true;
      break;
    }
    const currentG = gScore.get(currentKey) ?? Number.POSITIVE_INFINITY;
    for (const [di, dj] of dirs) {
      const i = current.i + di;
      const j = current.j + dj;
      if (i < 0 || j < 0 || i >= GRID_NX || j >= GRID_NZ) continue;
      if (di !== 0 && dj !== 0) {
        const sideA = worldOf(current.i + di, current.j);
        const sideB = worldOf(current.i, current.j + dj);
        if (boxes.some((box) => hitBox(sideA.x, sideA.z, box) || hitBox(sideB.x, sideB.z, box))) {
          continue;
        }
      }
      const point = worldOf(i, j);
      if (boxes.some((box) => hitBox(point.x, point.z, box))) continue;
      const step = di !== 0 && dj !== 0 ? 1.414 : 1;
      const nextG = currentG + step;
      const nextKey = key(i, j);
      if (nextG >= (gScore.get(nextKey) ?? Number.POSITIVE_INFINITY)) continue;
      gScore.set(nextKey, nextG);
      came.set(nextKey, currentKey);
      const f = nextG + Math.hypot(goalWorld.x - point.x, goalWorld.z - point.z) / GRID_CELL;
      open.push({ i, j, f });
    }
  }

  if (!found) return [{ x: x1, z: z1 }];

  const cells: { x: number; z: number }[] = [];
  let cursor = goalKey;
  while (cursor !== startKey) {
    const i = cursor % GRID_NX;
    const j = (cursor - i) / GRID_NX;
    cells.push(worldOf(i, j));
    const prev = came.get(cursor);
    if (prev === undefined) break;
    cursor = prev;
  }
  cells.reverse();

  const chain = [{ x: x0, z: z0 }, ...cells, { x: x1, z: z1 }];
  const pulled: { x: number; z: number }[] = [chain[0]!];
  let index = 0;
  while (index < chain.length - 1) {
    let jump = chain.length - 1;
    while (
      jump > index + 1 &&
      !lineClear(chain[index]!.x, chain[index]!.z, chain[jump]!.x, chain[jump]!.z, boxes)
    ) {
      jump -= 1;
    }
    pulled.push(chain[jump]!);
    index = jump;
  }
  if (Math.hypot(pulled[0]!.x - x0, pulled[0]!.z - z0) < 0.05) pulled.shift();
  const last = pulled[pulled.length - 1];
  if (!last || Math.hypot(last.x - x1, last.z - z1) > 0.05) pulled.push({ x: x1, z: z1 });
  return pulled.length ? pulled : [{ x: x1, z: z1 }];
}

/**
 * Shortest open-floor walk to the bed head. Beds, patients, the reception
 * counter, and the UKSW room stay blocked.
 */
export function buildNurseApproachRoute(
  fromX: number,
  fromZ: number,
  bedId: string,
): NurseRoutePoint[] {
  const spot = getWardBedSpot(bedId);
  if (!spot) return [];
  const faceY = spot.nurseStop.faceY;
  return shortestWalk(fromX, fromZ, spot.nurseStop.x, spot.nurseStop.z).map((point) => ({
    ...point,
    faceY,
  }));
}

/** Shortest open-floor walk back to the station (or a custom home). */
export function buildNurseReturnRoute(
  fromX: number,
  fromZ: number,
  homeX = NURSE_STATION_X,
  homeZ = NURSE_STATION_Z,
  homeFace = NURSE_STATION_FACE_Y,
): NurseRoutePoint[] {
  return shortestWalk(fromX, fromZ, homeX, homeZ).map((point) => ({
    ...point,
    faceY: homeFace,
  }));
}

export const WARD_CENTER_Z = (ROW_Z[0]! + ROW_Z[ROW_Z.length - 1]!) / 2;
