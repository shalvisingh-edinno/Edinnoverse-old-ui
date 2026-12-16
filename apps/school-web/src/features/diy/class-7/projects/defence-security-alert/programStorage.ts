import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const SMOKE_PROGRAM_STORAGE_KEY = 'class7-smoke-alert-program';

export type SavedSmokeProgram = SavedBlockProgram;

export function saveSmokeProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(SMOKE_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadSmokeProgram(): SavedSmokeProgram | null {
  return loadBlockProgram(SMOKE_PROGRAM_STORAGE_KEY);
}

export function clearSmokeProgram() {
  clearBlockProgram(SMOKE_PROGRAM_STORAGE_KEY);
}
