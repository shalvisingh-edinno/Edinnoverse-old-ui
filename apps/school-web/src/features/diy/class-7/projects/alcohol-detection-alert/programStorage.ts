import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

/** Bumped when Variables/pins changed to match curriculum sketch (mq3Pin, D7/D8). */
export const ALCOHOL_PROGRAM_STORAGE_KEY = 'class7-alcohol-detection-program-v2';

export type SavedAlcoholProgram = SavedBlockProgram;

export function saveAlcoholProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(ALCOHOL_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadAlcoholProgram(): SavedAlcoholProgram | null {
  return loadBlockProgram(ALCOHOL_PROGRAM_STORAGE_KEY);
}

export function clearAlcoholProgram() {
  clearBlockProgram(ALCOHOL_PROGRAM_STORAGE_KEY);
}
