export type RipenessKind = 'unripe' | 'partly' | 'ripe' | 'recheck';

export type CropCameraMode = 'packing' | 'inside' | 'analyzer' | 'crate' | 'handling' | 'truck';
export type CropLighting = 'day' | 'night';
export type CropStoryStep = 'idle' | 'feeding' | 'sensing' | 'sorting' | 'dropped';

export type CropSessionMode =
  | 'ready'
  | 'collecting'
  | 'paused'
  | 'handling_needed'
  | 'handling'
  | 'handled'
  | 'dispatching'
  | 'shift_done';

export const PICKUP_THRESHOLD = 80;
/** Five tomatoes fill a crate; handling unlocks at 80%. */
export const FILL_PER_ITEM = 20;
export const REQUIRED_RIPE_CRATES = 1;

export const RIPE_KINDS: Exclude<RipenessKind, 'recheck'>[] = ['unripe', 'partly', 'ripe'];

export const RIPENESS_HEX: Record<RipenessKind, string> = {
  unripe: '#6fa32e',
  partly: '#fb923c',
  ripe: '#b91c1c',
  recheck: '#9ca3af',
};

export const RIPENESS_LABEL: Record<RipenessKind, string> = {
  unripe: 'UNRIPE',
  partly: 'PARTLY RIPE',
  ripe: 'RIPE',
  recheck: 'CHECK AGAIN',
};

export const CRATE_LABEL: Record<Exclude<RipenessKind, 'recheck'>, string> = {
  unripe: 'Unripe',
  partly: 'Partly Ripe',
  ripe: 'Ripe',
};

/** RGB samples that match the Part B Arduino sketch. */
export const TOMATO_RGB: Record<RipenessKind, { r: number; g: number; b: number }> = {
  unripe: { r: 42, g: 132, b: 38 },
  partly: { r: 118, g: 68, b: 36 },
  ripe: { r: 168, g: 28, b: 22 },
  recheck: { r: 0, g: 0, b: 0 },
};

export interface TomatoSample {
  kind: RipenessKind;
  rgb: { r: number; g: number; b: number };
}

export function tomatoFor(kind: RipenessKind): TomatoSample {
  return { kind, rgb: TOMATO_RGB[kind] };
}

export function nextShiftTomato(index: number): TomatoSample {
  const roll = (index * 17 + 11) % 100;
  if (roll < 8) return tomatoFor('recheck');
  if (roll < 38) return tomatoFor('unripe');
  if (roll < 68) return tomatoFor('partly');
  return tomatoFor('ripe');
}

export interface CropShiftStats {
  scanned: number;
  unripe: number;
  partly: number;
  ripe: number;
  rechecked: number;
  ripeCratesDispatched: number;
  handlingsCompleted: number;
}

export function emptyShiftStats(): CropShiftStats {
  return {
    scanned: 0,
    unripe: 0,
    partly: 0,
    ripe: 0,
    rechecked: 0,
    ripeCratesDispatched: 0,
    handlingsCompleted: 0,
  };
}

export type CrateFills = Record<Exclude<RipenessKind, 'recheck'>, number>;

export function emptyCrateFills(): CrateFills {
  return { unripe: 0, partly: 0, ripe: 0 };
}

export const MODEL_FIT = {
  /**
   * New warehouse.glb (Downloads) — floor is wide, height is the short axis.
   * Fit by footprint, then lift the roof so people clear it.
   */
  warehouseLongest: 16,
  warehouseFootprintScale: 1.0,
  warehouseHeightScale: 1.35,
  fruitSellerLongest: 1.85,
  conveyorLongest: 2.45,
  woodenCrateLongest: 0.52,
  tomatoLongest: 0.16,
  tomatoSettled: 0.09,
  sensorLongest: 0.12,
  oledLongest: 0.24,
  arduinoLongest: 0.2,
  truckLongest: 2.8,
  workerHeight: 1.15,
  handlerHeight: 1.22,
} as const;

export const BELT_SURFACE_Y = 0.6;
/** Tomato sits on the belt with grounded GLB (bottom at belt surface). */
export const TOMATO_ON_BELT_Y = BELT_SURFACE_Y;

/** After conveyor yaw π: machine on +X, belt runs toward −X. */
export const BELT = {
  start: { x: 0.62, y: TOMATO_ON_BELT_Y, z: 0 },
  sensor: { x: -0.42, y: TOMATO_ON_BELT_Y, z: 0 },
  /** Open end of the belt, just before the crates. */
  end: { x: -1.32, y: TOMATO_ON_BELT_Y, z: 0 },
  y: TOMATO_ON_BELT_Y,
} as const;

/** Order the tomato meets the sensors, from the belt start toward −X. */
export const SCAN_STATIONS = ['unripe', 'partly', 'ripe'] as const;

/** Belt stop under each overhead sensor (matches Class 8 color-sort pads). */
export const PAD_SPOTS: Record<Exclude<RipenessKind, 'recheck'>, { x: number; y: number; z: number }> = {
  unripe: { x: 0.12, y: BELT_SURFACE_Y, z: 0 },
  partly: { x: -0.42, y: BELT_SURFACE_Y, z: 0 },
  ripe: { x: -0.96, y: BELT_SURFACE_Y, z: 0 },
};

/** One net crate per ripeness, lined up across the open end of the belt. */
export const CRATE_SPOTS: Record<Exclude<RipenessKind, 'recheck'>, { x: number; y: number; z: number }> = {
  unripe: { x: -1.82, y: 0, z: 1.05 },
  partly: { x: -1.82, y: 0, z: 0 },
  ripe: { x: -1.82, y: 0, z: -1.05 },
};

/** One overhead sensor above each sorting pad — same layout as color sorting. */
export const SENSOR_SPOTS: Record<Exclude<RipenessKind, 'recheck'>, { x: number; y: number; z: number }> = {
  unripe: { x: 0.12, y: BELT_SURFACE_Y + 0.48, z: 0 },
  partly: { x: -0.42, y: BELT_SURFACE_Y + 0.48, z: 0 },
  ripe: { x: -0.96, y: BELT_SURFACE_Y + 0.48, z: 0 },
};

export const SENSOR_RAIL = {
  x: -0.42,
  y: BELT_SURFACE_Y + 0.52,
  z: 0,
  length: 1.4,
} as const;

export const RECHECK_SPOT = { x: -1.82, y: 0, z: 2.05 };
/** Floor of the net crate — tomatoes sit inside like color-sort packages. */
export const CRATE_DROP_Y = 0.08;

/** Home is the worker side; extend reaches the crates on the opposite side of the belt. */
export const PUSHER = {
  zHome: 0.24,
  zExtend: -0.46,
  y: TOMATO_ON_BELT_Y,
} as const;

export const WORKER_NEAR_MACHINE = { x: 0.95, y: 0, z: 0.72, yaw: -Math.PI * 0.82 };

/**
 * Packing line sits on the open floor bay (between fruit crates / red pad and barrel stacks).
 * packingYaw π/2 turns the belt 90° so it runs along the empty aisle.
 */
export const LAYOUT = {
  warehouse: [0, 0, 0] as [number, number, number],
  warehouseYaw: 0,
  packingOffset: [0.85, 0, -11] as [number, number, number],
  packingYaw: Math.PI / 2,
  /**
   * Fruit / veg stall beside the worker (packing-local, inside rotated hall)
   * so the warehouse reads as a small vegetable market.
   */
  fruitSeller: [1.75, 0, 1.55] as [number, number, number],
  fruitSellerYaw: Math.PI * 0.22,
  fruitSellerB: [-1.55, 0, 1.65] as [number, number, number],
  fruitSellerBYaw: -Math.PI * 0.28,
  ripeningRack: [1.85, 0, 1.25] as [number, number, number],
  holdingRack: [1.85, 0, -1.35] as [number, number, number],
  packingTable: [-2.15, 0, 1.05] as [number, number, number],
  dispatch: [-2.65, 0, -0.2] as [number, number, number],
  /**
   * Parked just outside the warehouse door so the handler's walk is short.
   * Same offsets as before: approach from −X, tailgate on +Z, yaw π faces the hall.
   */
  truckPark: [-8.2, 0, 2.65] as [number, number, number],
  truckOff: [-21.2, 0, 2.65] as [number, number, number],
  truckExit: [-27.2, 0, 2.65] as [number, number, number],
  /** Just outside the tailgate, on the warehouse side of the parked truck. */
  truckGate: [-8.2, 0, 4.3] as [number, number, number],
  /** Doorway the handler uses on the way out to the truck. */
  mainGate: [-5.2, 0, -0.35] as [number, number, number],
  /**
   * On the cargo floor while the truck is parked at yaw π.
   * That yaw flips the open bed to local +Z.
   */
  truckBed: [-8.2, 0.38, 3.38] as [number, number, number],
  standUnripe: [0.12, 0, -1.12] as [number, number, number],
  standPartly: [-0.42, 0, -1.12] as [number, number, number],
  standRipe: [-1.82, 0, -1.8] as [number, number, number],
  standPacking: [-2.0, 0, 0.85] as [number, number, number],
  standDispatch: [-2.45, 0, 0.15] as [number, number, number],
} as const;

/** Crate on the pickup bed floor, in the truck group's local space (yaw 0). Bed is −Z. */
export const TRUCK_BED_LOCAL: [number, number, number] = [0, 0.38, -0.73];

export const CRATE_STAND: Record<Exclude<RipenessKind, 'recheck'>, [number, number, number]> = {
  unripe: LAYOUT.standUnripe,
  partly: LAYOUT.standPartly,
  ripe: LAYOUT.standRipe,
};

export const CRATE_DEST: Record<Exclude<RipenessKind, 'recheck'>, [number, number, number]> = {
  unripe: LAYOUT.ripeningRack,
  partly: LAYOUT.holdingRack,
  ripe: LAYOUT.packingTable,
};

export const CRATE_DEST_LABEL: Record<Exclude<RipenessKind, 'recheck'>, string> = {
  unripe: 'Held for Further Ripening',
  partly: 'Ready Soon',
  ripe: 'Ripe — Ready for Dispatch',
};

/** Trees grouped beside the apartment, complex, warehouse, and shop. */
export const WAREHOUSE_YARD_TREES = {
  stylized: [
    { position: [-20, 0, -24] as [number, number, number], rotationY: 0.3, size: 4.4 },
    { position: [-8, 0, -24] as [number, number, number], rotationY: -0.4, size: 4.2 },
    { position: [-21, 0, -34] as [number, number, number], rotationY: 0.8, size: 4.6 },
    { position: [11, 0, -20] as [number, number, number], rotationY: -0.6, size: 4.3 },
    { position: [-23.5, 0, 1] as [number, number, number], rotationY: 0.5, size: 4.5 },
    { position: [-14.7, 0, 5.2] as [number, number, number], rotationY: 0.2, size: 4.4 },
    { position: [-21.5, 0, 7] as [number, number, number], rotationY: -0.7, size: 4.1 },
    { position: [-24.5, 0, -6] as [number, number, number], rotationY: 1.1, size: 4.3 },
    { position: [18, 0, 5] as [number, number, number], rotationY: -0.3, size: 4.2 },
  ],
  mango: [
    { position: [-22, 0, -18] as [number, number, number], rotationY: 0.6, size: 5.2 },
    { position: [-19.5, 0, 7.5] as [number, number, number], rotationY: 0.4, size: 5.0 },
    { position: [16, 0, -10] as [number, number, number], rotationY: -1.0, size: 5.0 },
  ],
  monstera: [
    { position: [-9, 0, -32] as [number, number, number], rotationY: -0.4, size: 3.2 },
    { position: [-22.5, 0, -5] as [number, number, number], rotationY: 0.7, size: 3.3 },
    { position: [-15, 0, -6] as [number, number, number], rotationY: 0.5, size: 3.2 },
    { position: [-25.5, 0, 5] as [number, number, number], rotationY: -0.2, size: 3.4 },
    { position: [8, 0, 6] as [number, number, number], rotationY: 0.2, size: 3.1 },
  ],
  animate: [
    { position: [-16, 0, -20] as [number, number, number], rotationY: 0.4, size: 3.8 },
    { position: [-14.5, 0, 2.5] as [number, number, number], rotationY: -0.3, size: 3.8 },
    { position: [-23.5, 0, -3] as [number, number, number], rotationY: 0.8, size: 3.6 },
    { position: [20, 0, -4] as [number, number, number], rotationY: 0.9, size: 3.7 },
  ],
} as const;

export const CAMERAS: Record<
  CropCameraMode,
  {
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
    minDistance: number;
    maxDistance: number;
  }
> = {
  packing: {
    /**
     * First view: stand on the grass facing the open warehouse bay.
     */
    position: [1.1, 5.2, 16.4],
    target: [0.15, 1.55, -10.2],
    fov: 48,
    minDistance: 8,
    maxDistance: 28,
  },
  /**
   * Inside Warehouse only — stand under the roof facing the machine.
   * Trees / yard stay out of frame.
   */
  inside: {
    position: [0.15, 1.85, -9],
    target: [0.95, 0.85, -11.15],
    fov: 52,
    minDistance: 1.2,
    maxDistance: 5.5,
  },
  /**
   * Tomato tests — side of the belt so the machine, worker, and crates
   * stay in one frame. Machine on the left, open end and crates on the right.
   */
  analyzer: {
    position: [-3.55, 2.35, -9.35],
    target: [0.75, 0.78, -10.75],
    fov: 50,
    minDistance: 2.2,
    maxDistance: 16,
  },
  crate: {
    position: [-0.28, 2.15, -11.3],
    target: [0.48, 0.42, -10.77],
    fov: 44,
    minDistance: 1.6,
    maxDistance: 7.5,
  },
  handling: {
    position: [9, 6.2, 7.5],
    target: [1.2, 1.1, -7.5],
    fov: 48,
    minDistance: 6,
    maxDistance: 28,
  },
  truck: {
    position: [9, 6.2, 7.5],
    target: [1.2, 1.1, -7.5],
    fov: 48,
    minDistance: 6,
    maxDistance: 28,
  },
};

function skyCelestial(
  distance: number,
  height: number,
  side: number,
): [number, number, number] {
  const cam = CAMERAS.packing.position;
  const tgt = CAMERAS.packing.target;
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

export const CROP_SKY_SUN_POS = skyCelestial(92, 26, -11);
export const CROP_SKY_MOON_POS = skyCelestial(120, 38, -14);
/** Compact discs at long range so they read as sky, not props. */
export const CROP_SKY_SUN_SIZE = 3.2;
export const CROP_SKY_MOON_SIZE = 2.15;
