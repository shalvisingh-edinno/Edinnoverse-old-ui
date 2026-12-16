import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const CLASS6_HEADLIGHT_PROGRAM_STORAGE_KEY = 'class6-auto-headlight-program';

export type SavedClass6HeadlightProgram = SavedBlockProgram;

export function saveClass6HeadlightProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(CLASS6_HEADLIGHT_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadClass6HeadlightProgram(): SavedClass6HeadlightProgram | null {
  return loadBlockProgram(CLASS6_HEADLIGHT_PROGRAM_STORAGE_KEY);
}

export function clearClass6HeadlightProgram() {
  clearBlockProgram(CLASS6_HEADLIGHT_PROGRAM_STORAGE_KEY);
}
