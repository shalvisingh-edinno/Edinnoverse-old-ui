import type { ParkingLevel } from './parkingTypes';
import { getSecondFloorY, RAMP_CLIMB_GATE_POS } from './parkingTypes';

/**
 * Right-side ramp only — must NOT cover the center entrance lane (x ≈ 0).
 * Left edge stays clear of the ground-floor gate corridor (|x| < ~4.5).
 */
export const RAMP = {
  centerX: 10.5,
  halfWidth: 4.5,
  startZ: 11.5,
  endZ: -1.0,
} as const;

/** Second-floor platform footprint (XZ). Height is applied only after climbing. */
export const UPPER_DECK = {
  minX: -8.5,
  maxX: 14.0,
  minZ: -7.0,
  maxZ: 10.0,
} as const;

/** Small lift so tyres sit on top of the mesh, not clipped inside it. */
export const SURFACE_CLEARANCE = 0.18;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function rampMinX() {
  return RAMP.centerX - RAMP.halfWidth;
}

function rampMaxX() {
  return RAMP.centerX + RAMP.halfWidth + 2.0;
}

/** Car is on the sloped ramp section (not the flat upper deck). */
export function isOnRamp(x: number, z: number): boolean {
  if (z > RAMP.startZ + 0.5 || z < RAMP.endZ) return false;
  return x >= rampMinX() && x <= rampMaxX();
}

/** Ground approach lane leading onto the ramp (right side only). */
export function isRampApproach(x: number, z: number): boolean {
  return (
    x >= rampMinX() &&
    x <= rampMaxX() &&
    z > RAMP.startZ &&
    z <= RAMP.startZ + 8
  );
}

export function isWithinUpperDeck(x: number, z: number): boolean {
  return (
    x >= UPPER_DECK.minX &&
    x <= UPPER_DECK.maxX &&
    z >= UPPER_DECK.minZ &&
    z <= UPPER_DECK.maxZ
  );
}

/** True once the car has finished climbing and is on the upper parking deck. */
export function isUpperDeckReady(x: number, z: number): boolean {
  return isWithinUpperDeck(x, z) && !isOnRamp(x, z);
}

/** Rear parking sensor is active only on upper deck (2nd floor) or during ground-floor parking. */
export function isRearSensorActive(level: ParkingLevel, x: number, z: number): boolean {
  if (level === 'ground_floor') return true;
  return isUpperDeckReady(x, z);
}

/**
 * Physically elevated drive surfaces only (ramp / ramp approach).
 * The ground-floor garage interior shares UPPER_DECK XZ but is NOT elevated.
 */
export function isOnElevatedSurface(x: number, z: number): boolean {
  return isOnRamp(x, z) || isRampApproach(x, z);
}

/** Height along the ramp from Z alone (matches the GLB slope). */
export function getRampHeightAtZ(z: number): number {
  const floorY = getSecondFloorY();
  const t = clamp01((RAMP.startZ - z) / (RAMP.startZ - RAMP.endZ));
  return t * floorY;
}

/**
 * Mesh-relative ground height. Flat garage stays at ground (0).
 * Upper-deck elevation is applied in resolveCarSurfaceY after a climb.
 */
export function getParkingSurfaceY(x: number, z: number): number {
  if (isOnRamp(x, z)) {
    return getRampHeightAtZ(z) + SURFACE_CLEARANCE;
  }
  if (isRampApproach(x, z)) {
    return SURFACE_CLEARANCE;
  }
  return 0;
}

/** Standard ramp pitch angle (radians). */
export function getRampAngle(): number {
  return Math.atan2(getSecondFloorY(), RAMP.startZ - RAMP.endZ);
}

/**
 * Pitch for visual tilt on the ramp slope.
 * Positive pitch = nose up (Three.js +X rotation after yaw).
 */
export function getRampPitch(x: number, z: number, rotY: number, speed: number): number {
  if (!isOnRamp(x, z)) return 0;

  const angle = getRampAngle();
  const uphillDot = Math.cos(rotY);

  if (Math.abs(uphillDot) < 0.08) {
    return angle * 0.65;
  }

  if (Math.abs(speed) < 0.01) {
    return angle * uphillDot;
  }

  const climbing = speed > 0 ? uphillDot > 0 : uphillDot < 0;
  return (climbing ? 1 : -1) * angle * Math.abs(uphillDot);
}

/** True when the car would fall off the raised deck / ramp. */
export function isUpperLevelVoid(x: number, z: number): boolean {
  return !isOnElevatedSurface(x, z) && getParkingSurfaceY(x, z) > 0.05;
}

export function isOnSecondFloor(x: number, z: number): boolean {
  return getParkingSurfaceY(x, z) >= getSecondFloorY() - 0.1;
}

/** Flat upper-deck height including tyre clearance. */
export function getUpperDeckSurfaceY(): number {
  return getSecondFloorY() + SURFACE_CLEARANCE;
}

/**
 * Resolves car Y so it never drops to ground while still on the 2nd floor deck.
 * Once the car has climbed (`wasOnSecondFloor`), height stays elevated until it
 * returns down the ramp approach to ground level.
 */
export function resolveCarSurfaceY(
  x: number,
  z: number,
  parkingLevel: ParkingLevel,
  wasOnSecondFloor: boolean,
): { y: number; onSecondFloor: boolean } {
  const floorY = getSecondFloorY();
  const deckY = getUpperDeckSurfaceY();
  const raw = getParkingSurfaceY(x, z);

  if (parkingLevel !== 'second_floor') {
    return { y: raw, onSecondFloor: raw >= floorY - 0.15 };
  }

  if (isOnRamp(x, z)) {
    return {
      y: getRampHeightAtZ(z) + SURFACE_CLEARANCE,
      onSecondFloor: raw >= floorY * 0.5,
    };
  }

  if (isRampApproach(x, z)) {
    return {
      y: SURFACE_CLEARANCE,
      onSecondFloor: wasOnSecondFloor && z <= RAMP.startZ + 0.5,
    };
  }

  if (wasOnSecondFloor) {
    if (isWithinUpperDeck(x, z)) {
      return { y: deckY, onSecondFloor: true };
    }
    // Ground approach after descending — only drop once back on the lane.
    if (isRampApproach(x, z) && z > RAMP.startZ + 0.5) {
      return { y: SURFACE_CLEARANCE, onSecondFloor: false };
    }
    // Between ramp end and deck edge — hold deck height.
    if (z <= RAMP.endZ + 1.5 && x >= UPPER_DECK.minX && x <= UPPER_DECK.maxX) {
      return { y: deckY, onSecondFloor: true };
    }
  }

  // Finished the ramp climb onto the flat upper deck.
  if (isUpperDeckReady(x, z) && (wasOnSecondFloor || raw >= floorY * 0.35)) {
    return { y: deckY, onSecondFloor: true };
  }

  return { y: raw, onSecondFloor: raw >= floorY * 0.5 };
}

export function parkingLevelMatchesPosition(level: ParkingLevel, x: number, z: number): boolean {
  if (level === 'second_floor') {
    return isUpperDeckReady(x, z);
  }
  return !isOnSecondFloor(x, z);
}

/** Main entrance lane — center approach road near the boom gates. */
export function isNearGroundEntrance(x: number, z: number): boolean {
  return Math.abs(x) < 4.5 && z > 11 && z < 22;
}

/** Right-side ramp mouth — same proximity band as the climb gate mesh. */
export function isNearRampGate(x: number, z: number): boolean {
  const [gateX, , gateZ] = RAMP_CLIMB_GATE_POS;
  return (
    x >= gateX - RAMP.halfWidth - 1 &&
    x <= gateX + RAMP.halfWidth + 3 &&
    z >= gateZ - 2.5 &&
    z <= gateZ + 8
  );
}

/** Deep ground-floor bays (center aisle) — blocked when parking on the upper deck. */
export function isGroundFloorBay(x: number, z: number): boolean {
  if (isOnElevatedSurface(x, z)) return false;
  if (getParkingSurfaceY(x, z) > 0.3) return false;
  return z < RAMP.startZ - 0.5 && x < rampMinX() - 0.5 && x > -11 && z > -7.5;
}

/** Ground entrance boom — opens only in ground-floor mode when the car is near. */
export function shouldGroundEntranceGateOpen(
  level: ParkingLevel,
  x: number,
  z: number,
  y: number,
): boolean {
  if (level !== 'ground_floor') return false;
  if (y > 0.45 || isOnElevatedSurface(x, z)) return false;
  return isNearGroundEntrance(x, z);
}

/** Ramp boom — opens only in first-floor mode when the car is near the ramp mouth. */
export function shouldRampGateOpen(
  level: ParkingLevel,
  x: number,
  z: number,
  y: number,
): boolean {
  if (level !== 'second_floor') return false;
  if (isOnRamp(x, z) || isUpperDeckReady(x, z)) return false;
  if (y > 0.45 && isOnElevatedSurface(x, z)) return false;
  return isNearRampGate(x, z);
}

/**
 * Blocks movement into the wrong floor for the selected parking level.
 * Ground floor: may enter the garage freely; only the right-side ramp climb is blocked.
 */
export function isParkingLevelAccessBlocked(
  level: ParkingLevel,
  x: number,
  z: number,
  nextX: number,
  nextZ: number,
): boolean {
  if (level === 'ground_floor') {
    const enteringRamp =
      !isOnElevatedSurface(x, z) && isOnElevatedSurface(nextX, nextZ);
    return enteringRamp;
  }
  if (level === 'second_floor') {
    return !isGroundFloorBay(x, z) && isGroundFloorBay(nextX, nextZ);
  }
  return false;
}
