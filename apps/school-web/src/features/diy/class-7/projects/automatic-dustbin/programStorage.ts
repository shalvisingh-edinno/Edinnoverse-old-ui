import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const DUSTBIN_PROGRAM_STORAGE_KEY = 'class7-automatic-dustbin-program';

export type SavedDustbinProgram = SavedBlockProgram;

export function saveDustbinProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(DUSTBIN_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadDustbinProgram(): SavedDustbinProgram | null {
  return loadBlockProgram(DUSTBIN_PROGRAM_STORAGE_KEY);
}

export function clearDustbinProgram() {
  clearBlockProgram(DUSTBIN_PROGRAM_STORAGE_KEY);
}
