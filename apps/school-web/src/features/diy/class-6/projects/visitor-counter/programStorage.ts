import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  clearBlockProgram,
  loadBlockProgram,
  saveBlockProgram,
  type SavedBlockProgram,
} from '@/features/diy/shared/block-programming/programMemory';

export const CLASS6_VISITOR_PROGRAM_STORAGE_KEY = 'class6-visitor-counter-program';

export type SavedClass6VisitorProgram = SavedBlockProgram;

export function saveClass6VisitorProgram(
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
) {
  saveBlockProgram(CLASS6_VISITOR_PROGRAM_STORAGE_KEY, loopBlocks, threshold, variableBlocks, setupBlocks);
}

export function loadClass6VisitorProgram(): SavedClass6VisitorProgram | null {
  return loadBlockProgram(CLASS6_VISITOR_PROGRAM_STORAGE_KEY);
}

export function clearClass6VisitorProgram() {
  clearBlockProgram(CLASS6_VISITOR_PROGRAM_STORAGE_KEY);
}
