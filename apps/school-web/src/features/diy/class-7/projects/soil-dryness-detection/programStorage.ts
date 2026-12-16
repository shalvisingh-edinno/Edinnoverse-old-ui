import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const SOIL_PROGRAM_STORAGE_KEY = 'class7-agri-soil-program';

export type SavedSoilProgram = SavedBlockProgram;

export function saveSoilProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(SOIL_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadSoilProgram(): SavedSoilProgram | null {
  return loadBlockProgram(SOIL_PROGRAM_STORAGE_KEY);
}

export function clearSoilProgram() {
  clearBlockProgram(SOIL_PROGRAM_STORAGE_KEY);
}
