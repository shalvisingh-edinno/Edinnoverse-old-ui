import { DRIP_FULL_LEVEL_CM } from './dripProgramExecution';
import { getWardBedSpots, type WardBedSpot } from './dripWardLayout';

/** Full bottle ultrasonic reading (safe). */
export const WARD_DRIP_FULL_CM = 48;
/** Nearly empty — triggers LED (warning) when ≤ warningLevel. */
export const WARD_DRIP_EMPTY_CM = 8;

export type WardDripLevels = Record<string, number>;

function resolveSpots(spots?: readonly WardBedSpot[]) {
  return spots ?? getWardBedSpots();
}

export function createFullWardLevels(spots?: readonly WardBedSpot[]): WardDripLevels {
  const levels: WardDripLevels = {};
  for (const spot of resolveSpots(spots)) {
    levels[spot.id] = WARD_DRIP_FULL_CM;
  }
  return levels;
}

export function pickRandomBedId(exclude?: string | null, spots?: readonly WardBedSpot[]): string {
  const list = resolveSpots(spots);
  const ids = list.map((s) => s.id).filter((id) => id !== exclude);
  return ids[Math.floor(Math.random() * ids.length)] ?? list[0]!.id;
}

/** First bed that needs nurse attention (LED / critical), or null. */
export function findAlertBedId(
  levels: WardDripLevels,
  warningLevel: number,
  spots?: readonly WardBedSpot[],
): string | null {
  for (const spot of resolveSpots(spots)) {
    const cm = levels[spot.id] ?? WARD_DRIP_FULL_CM;
    if (cm <= warningLevel || cm <= DRIP_FULL_LEVEL_CM) return spot.id;
  }
  return null;
}

export function isLedOn(distanceCm: number, warningLevel: number) {
  return distanceCm <= warningLevel;
}

export function isBuzzerOn(distanceCm: number) {
  return distanceCm <= DRIP_FULL_LEVEL_CM;
}
