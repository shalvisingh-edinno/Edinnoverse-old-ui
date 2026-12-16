import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const CLASS6_MOTION_PROGRAM_STORAGE_KEY = 'class6-motion-detection-program';

export type SavedClass6MotionProgram = SavedBlockProgram;

export function saveClass6MotionProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(CLASS6_MOTION_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadClass6MotionProgram(): SavedClass6MotionProgram | null {
  return loadBlockProgram(CLASS6_MOTION_PROGRAM_STORAGE_KEY);
}

export function clearClass6MotionProgram() {
  clearBlockProgram(CLASS6_MOTION_PROGRAM_STORAGE_KEY);
}
