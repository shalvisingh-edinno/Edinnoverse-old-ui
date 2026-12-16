import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const LAUNCH_PROGRAM_STORAGE_KEY = 'class7-launch-countdown-program';

export type SavedLaunchProgram = SavedBlockProgram;

export function saveLaunchProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(LAUNCH_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadLaunchProgram(): SavedLaunchProgram | null {
  return loadBlockProgram(LAUNCH_PROGRAM_STORAGE_KEY);
}

export function clearLaunchProgram() {
  clearBlockProgram(LAUNCH_PROGRAM_STORAGE_KEY);
}
