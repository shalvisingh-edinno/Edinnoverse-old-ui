import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const PASSWORD_PROGRAM_STORAGE_KEY = 'class7-it-password-program';

export type SavedPasswordProgram = SavedBlockProgram;

export function savePasswordProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(PASSWORD_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadPasswordProgram(): SavedPasswordProgram | null {
  return loadBlockProgram(PASSWORD_PROGRAM_STORAGE_KEY);
}

export function clearPasswordProgram() {
  clearBlockProgram(PASSWORD_PROGRAM_STORAGE_KEY);
}
