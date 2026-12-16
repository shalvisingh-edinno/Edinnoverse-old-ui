import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const OBSTACLE_PROGRAM_STORAGE_KEY = 'class6-obstacle-alert-program';

export type SavedObstacleProgram = SavedBlockProgram;

export function saveObstacleProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(OBSTACLE_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadObstacleProgram(): SavedObstacleProgram | null {
  return loadBlockProgram(OBSTACLE_PROGRAM_STORAGE_KEY);
}

export function clearObstacleProgram() {
  clearBlockProgram(OBSTACLE_PROGRAM_STORAGE_KEY);
}
