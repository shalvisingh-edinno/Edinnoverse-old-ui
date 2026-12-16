import {
  LDR_READING_BRIGHT,
  LDR_READING_DARK,
} from '../headlightProgramExecution';

/** Normalized drive progress 0 (start) → 1 (end of journey) */
export type DrivePhase = 'idle' | 'driving' | 'done';

/** Car Z along the road — start near camera, drive into the distance */
export function carZForDriveProgress(progress: number): number {
  return 6 - progress * 62;
}

/** LDR reading synced to Kabir's journey: lit city → sudden dark highway */
export function ldrReadingForDriveProgress(progress: number): number {
  if (progress < 0.38) return LDR_READING_BRIGHT;
  if (progress < 0.48) {
    const t = (progress - 0.38) / 0.1;
    return Math.round(LDR_READING_BRIGHT + (LDR_READING_DARK - LDR_READING_BRIGHT) * t);
  }
  return LDR_READING_DARK;
}

/** True while Kabir is still under city streetlights */
export function isCityZone(progress: number): boolean {
  return progress < 0.38;
}

/** Street lamps illuminate only in the city zone */
export function streetLightsLit(progress: number): boolean {
  return progress < 0.38;
}

export const DRIVE_DURATION_MS = 12000;
