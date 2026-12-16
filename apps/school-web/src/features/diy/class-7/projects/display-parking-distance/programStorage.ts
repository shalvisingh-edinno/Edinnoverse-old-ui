import type { PlacedBlock } from '../../../shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '../../../shared/block-programming/programMemory';

export const PARKING_DISTANCE_PROGRAM_STORAGE_KEY = 'class7-mobility-parking-distance-program';

export type SavedParkingDistanceProgram = SavedBlockProgram;

export function saveParkingDistanceProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(PARKING_DISTANCE_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadParkingDistanceProgram(): SavedParkingDistanceProgram | null {
  return loadBlockProgram(PARKING_DISTANCE_PROGRAM_STORAGE_KEY);
}

export function clearParkingDistanceProgram() {
  clearBlockProgram(PARKING_DISTANCE_PROGRAM_STORAGE_KEY);
}
