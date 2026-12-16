import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const CLASS6_INTRUSION_PROGRAM_STORAGE_KEY = 'class6-intrusion-alert-program';

export type SavedClass6IntrusionProgram = SavedBlockProgram;

export function saveClass6IntrusionProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(CLASS6_INTRUSION_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadClass6IntrusionProgram(): SavedClass6IntrusionProgram | null {
  return loadBlockProgram(CLASS6_INTRUSION_PROGRAM_STORAGE_KEY);
}

export function clearClass6IntrusionProgram() {
  clearBlockProgram(CLASS6_INTRUSION_PROGRAM_STORAGE_KEY);
}
