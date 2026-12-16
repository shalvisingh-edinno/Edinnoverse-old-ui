import { WASTE_SEG_MODELS } from './wasteSegAssets';

export type WasteType = 'wet' | 'dry';
export type WasteSegCameraMode = 'overview' | 'machine' | 'bins' | 'follow' | 'pickup';
export type WasteSegLighting = 'day' | 'night';
export type WasteSegPhase =
  | 'idle'
  | 'approaching'
  | 'throwing'
  | 'detecting'
  | 'checking'
  | 'sorting'
  | 'dropped'
  | 'done'
  | 'failed';

/** High-level society collection session (sidebar tools). */
export type WasteSegSessionMode =
  | 'ready'
  | 'collecting'
  | 'paused'
  | 'pickup_needed'
  | 'clearing'
  | 'cleared'
  | 'shift_done';

/** Three throws fill one dustbin. Pickup waits until both bins are full. */
export const BIN_CAPACITY = 3;
export const PICKUP_THRESHOLD = 100;
/** 3 × 34 caps at 100% on the third throw. */
export const FILL_PER_ITEM = 34;

export interface WasteSegShiftStats {
  itemsProcessed: number;
  wetCount: number;
  dryCount: number;
  pickupsCompleted: number;
  overflowIncidents: number;
}

export function emptyShiftStats(): WasteSegShiftStats {
  return {
    itemsProcessed: 0,
    wetCount: 0,
    dryCount: 0,
    pickupsCompleted: 0,
    overflowIncidents: 0,
  };
}

export type WasteSampleId =
  | 'banana'
  | 'veg'
  | 'food'
  | 'bottle'
  | 'cardboard'
  | 'carton';

export interface WasteSample {
  id: WasteSampleId;
  label: string;
  type: WasteType;
  moisture: number;
  modelUrl: string;
  fit: number;
}

/** Wet waste options — rotate on each send. */
export const WET_WASTE_OPTIONS: WasteSample[] = [
  {
    id: 'banana',
    label: 'Banana Peel',
    type: 'wet',
    moisture: 72,
    modelUrl: WASTE_SEG_MODELS.banana,
    fit: 0.45,
  },
  {
    id: 'veg',
    label: 'Vegetable Scraps',
    type: 'wet',
    moisture: 68,
    modelUrl: WASTE_SEG_MODELS.foodGarbage,
    fit: 0.5,
  },
  {
    id: 'food',
    label: 'Food Leftovers',
    type: 'wet',
    moisture: 65,
    modelUrl: WASTE_SEG_MODELS.trashScan,
    fit: 0.42,
  },
];

/** Dry waste options — rotate on each send. */
export const DRY_WASTE_OPTIONS: WasteSample[] = [
  {
    id: 'bottle',
    label: 'Plastic Bottle',
    type: 'dry',
    moisture: 8,
    modelUrl: WASTE_SEG_MODELS.trashBox,
    fit: 0.4,
  },
  {
    id: 'cardboard',
    label: 'Cardboard Piece',
    type: 'dry',
    moisture: 12,
    modelUrl: WASTE_SEG_MODELS.trashScan,
    fit: 0.45,
  },
  {
    id: 'carton',
    label: 'Empty Carton',
    type: 'dry',
    moisture: 10,
    modelUrl: WASTE_SEG_MODELS.trashBox,
    fit: 0.38,
  },
];

/** @deprecated use WET_WASTE_OPTIONS[0] */
export const BANANA_PEEL = WET_WASTE_OPTIONS[0]!;
/** @deprecated use DRY_WASTE_OPTIONS[0] */
export const PLASTIC_BOTTLE = DRY_WASTE_OPTIONS[0]!;

export function nextWasteSample(
  options: WasteSample[],
  index: number,
): { sample: WasteSample; nextIndex: number } {
  const sample = options[index % options.length]!;
  return { sample, nextIndex: (index + 1) % options.length };
}

export const MAX_DRY_THRESHOLD = 30;
export const DETECT_DISTANCE_CM = 8;
export const IDLE_DISTANCE_CM = 28;
export const WET_SERVO = 170;
export const DRY_SERVO = 10;
export const CENTER_SERVO = 90;

/** Lotus Residency waste corner — cardboard DIY segregator. */
export const LAYOUT = {
  machine: [4.2, 0, -6.6] as [number, number, number],
  wetBinLocal: [-0.28, 0, 0.08] as [number, number, number],
  dryBinLocal: [0.28, 0, 0.08] as [number, number, number],
  wetBin: [3.92, 0, -6.52] as [number, number, number],
  dryBin: [4.48, 0, -6.52] as [number, number, number],
  /** Funnel mouth. */
  inlet: [4.2, 1.42, -6.6] as [number, number, number],
  /** Resident wait spot (grass, like automatic dustbin). */
  residentStart: [5.4, 0, 6.8] as [number, number, number],
  /** Resident stands at the machine to drop waste. */
  residentApproach: [5.15, 0, -5.55] as [number, number, number],
  /** Mr. Sharma near the waste corner. */
  sharma: [2.4, 0, -4.2] as [number, number, number],
  /** Workers waiting beside bins. */
  workerA: [6.4, 0, -5.2] as [number, number, number],
  workerB: [6.8, 0, -7.4] as [number, number, number],
  /**
   * Dump truck fitted size ≈ 2 × 5.2. Parked clear of the bin pads; the worker
   * uses the rear-gate lane (x ≥ clearanceSafeX) to exit, return, and throw.
   */
  truckPark: [0, 0, -8.05] as [number, number, number],
  truckOff: [0, 0, 16] as [number, number, number],
  truckExit: [0, 0, -26] as [number, number, number],
  /**
   * Rear loading gate of the dump truck (parked facing −Z).
   * Inside → outside is the “stepping out of the gate” beat; the same
   * outside pad is where the worker walks back to throw bins in.
   */
  truckGateInside: [1.2, 0, -5.95] as [number, number, number],
  truckGate: [1.95, 0, -5.35] as [number, number, number],
  /** @deprecated use truckGate — kept as alias for older call sites. */
  truckDoor: [1.95, 0, -5.35] as [number, number, number],
  /** Pad stands — stop right at the rolled-out bin (not past it toward the grass). */
  clearanceWet: [3.7, 0, -5.42] as [number, number, number],
  clearanceDry: [4.5, 0, -5.42] as [number, number, number],
  /**
   * Full bin rolled just outside the machine — worker stands immediately in front
   * (same X, ~0.3 m toward the road) so the bend reaches the lid, not empty air.
   */
  wetPickupPad: [3.7, 0, -5.72] as [number, number, number],
  dryPickupPad: [4.5, 0, -5.72] as [number, number, number],
  /** Bed target just inside the open rear gate (center, kept for older calls). */
  truckBed: [0.4, 1.35, -6.2] as [number, number, number],
  /** Left and right of the bed divider — wet and dry stay apart. */
  truckBedWet: [0.05, 1.28, -6.35] as [number, number, number],
  truckBedDry: [0.78, 1.28, -6.35] as [number, number, number],
  /** Worker lane — allows the gate approach (x ≥ ~1.15), not through the cab. */
  clearanceSafeX: 1.15,
} as const;

export const CAMERAS: Record<
  WasteSegCameraMode,
  {
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
    minDistance: number;
    maxDistance: number;
  }
> = {
  overview: {
    position: [0, 5.2, 12],
    target: [2, 1.0, -3],
    fov: 52,
    minDistance: 4,
    maxDistance: 22,
  },
  machine: {
    position: [5.8, 1.85, -4.4],
    target: [4.2, 0.85, -6.6],
    fov: 40,
    minDistance: 1.6,
    maxDistance: 8,
  },
  bins: {
    position: [4.2, 1.5, -4.8],
    target: [4.2, 0.35, -6.55],
    fov: 38,
    minDistance: 1.4,
    maxDistance: 7,
  },
  /**
   * Framing for bin pickup — worker + rolled-out bins + machine corner
   * all stay readable in one shot.
   */
  pickup: {
    position: [6.2, 2.4, -2.9],
    target: [3.85, 0.85, -5.55],
    fov: 40,
    minDistance: 2.0,
    maxDistance: 11,
  },
  /** Base preset — CameraRig overrides position/target to track the resident. */
  follow: {
    position: [3.0, 2.8, 10],
    target: [5.2, 1.0, 2],
    fov: 46,
    minDistance: 2.5,
    maxDistance: 16,
  },
};

/** Place sun/moon in the far sky ahead of the courtyard overview camera. */
function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = CAMERAS.overview.position;
  const tgt = CAMERAS.overview.target;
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

export const WASTE_SEG_SKY_SUN_POS = skyCelestial(92, 26, -11);
export const WASTE_SEG_SKY_MOON_POS = skyCelestial(120, 38, -14);
export const WASTE_SEG_SKY_SUN_SIZE = 3.2;
export const WASTE_SEG_SKY_MOON_SIZE = 2.15;

export function oledLines(
  phase: WasteSegPhase,
  type: WasteType | null,
): [string, string] {
  if (phase === 'checking' || phase === 'detecting') return ['Checking', 'Waste...'];
  if (phase === 'sorting' || phase === 'dropped' || phase === 'done') {
    if (type === 'wet') return ['WET', 'WASTE'];
    if (type === 'dry') return ['DRY', 'WASTE'];
  }
  if (phase === 'failed') return ['ERROR', 'RETRY'];
  return ['', ''];
}
