import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const CLASS6_SOIL_PROGRAM_STORAGE_KEY = 'class6-soil-detection-program';

export type SavedClass6SoilProgram = SavedBlockProgram;

export function saveClass6SoilProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(CLASS6_SOIL_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadClass6SoilProgram(): SavedClass6SoilProgram | null {
  return loadBlockProgram(CLASS6_SOIL_PROGRAM_STORAGE_KEY);
}

export function clearClass6SoilProgram() {
  clearBlockProgram(CLASS6_SOIL_PROGRAM_STORAGE_KEY);
}
