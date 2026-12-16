import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const RAINWATER_PROGRAM_STORAGE_KEY = 'class7-smart-rainwater-program';

export type SavedRainwaterProgram = SavedBlockProgram;

export function saveRainwaterProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(RAINWATER_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadRainwaterProgram(): SavedRainwaterProgram | null {
  return loadBlockProgram(RAINWATER_PROGRAM_STORAGE_KEY);
}

export function clearRainwaterProgram() {
  clearBlockProgram(RAINWATER_PROGRAM_STORAGE_KEY);
}
