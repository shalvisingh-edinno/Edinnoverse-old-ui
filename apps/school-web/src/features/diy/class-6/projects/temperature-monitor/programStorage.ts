import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const CLASS6_TEMP_PROGRAM_STORAGE_KEY = 'class6-temperature-monitor-program';

export type SavedClass6TempProgram = SavedBlockProgram;

export function saveClass6TempProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(CLASS6_TEMP_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadClass6TempProgram(): SavedClass6TempProgram | null {
  return loadBlockProgram(CLASS6_TEMP_PROGRAM_STORAGE_KEY);
}

export function clearClass6TempProgram() {
  clearBlockProgram(CLASS6_TEMP_PROGRAM_STORAGE_KEY);
}
