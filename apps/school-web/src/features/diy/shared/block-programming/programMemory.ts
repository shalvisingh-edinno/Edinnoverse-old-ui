import type { PlacedBlock } from './types';

export interface SavedBlockProgram {
  variableBlocks: PlacedBlock[];
  setupBlocks: PlacedBlock[];
  loopBlocks: PlacedBlock[];
  threshold: number;
  savedAt: string;
}

/**
 * In-memory block-program store for the current lab session (Part B ↔ Part C).
 * Survives tab remounts until Reset Progress / explicit Reset in the editor.
 */
const store = new Map<string, SavedBlockProgram>();

export function saveBlockProgram(
  key: string,
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
  setupBlocks: PlacedBlock[] = [],
): void {
  // Empty workspace = clear so Reset does not come back on remount.
  if (loopBlocks.length === 0 && variableBlocks.length === 0 && setupBlocks.length === 0) {
    store.delete(key);
    return;
  }
  store.set(key, {
    variableBlocks,
    setupBlocks,
    loopBlocks,
    threshold,
    savedAt: new Date().toISOString(),
  });
}

export function loadBlockProgram(key: string): SavedBlockProgram | null {
  const saved = store.get(key);
  if (!saved || !Array.isArray(saved.loopBlocks)) return null;
  return {
    variableBlocks: Array.isArray(saved.variableBlocks) ? saved.variableBlocks : [],
    setupBlocks: Array.isArray(saved.setupBlocks) ? saved.setupBlocks : [],
    loopBlocks: saved.loopBlocks,
    threshold: saved.threshold,
    savedAt: saved.savedAt,
  };
}

export function clearBlockProgram(key: string): void {
  store.delete(key);
}

export function clearAllBlockPrograms(): void {
  store.clear();
}
