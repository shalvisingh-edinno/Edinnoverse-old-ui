import type { BlockProgrammingConfig, PlacedBlock } from './types';

export interface CompletedBlockSolution {
  setup?: string[];
  loop: string[];
  variables?: string[];
  functions?: string[];
  threshold?: number;
}

export function blocksFromTypes(types: string[]): PlacedBlock[] {
  return types.map((type, index) => ({ type, id: `completed_${index}_${type}` }));
}

export function buildProgramFromCompletedSolution(
  solution: CompletedBlockSolution,
  defaultThreshold?: number,
): {
  setupBlocks: PlacedBlock[];
  loopBlocks: PlacedBlock[];
  variableBlocks: PlacedBlock[];
  functionBlocks: PlacedBlock[];
  threshold: number;
} {
  return {
    setupBlocks: blocksFromTypes(solution.setup ?? []),
    loopBlocks: blocksFromTypes(solution.loop),
    variableBlocks: blocksFromTypes(solution.variables ?? []),
    functionBlocks: blocksFromTypes(solution.functions ?? []),
    threshold: solution.threshold ?? defaultThreshold ?? 40,
  };
}

/** Resolve in-session program or canonical completed blocks (Stage Progress flag). */
export function resolveStoredOrCompletedProgram(
  load: () => { loopBlocks: PlacedBlock[]; threshold: number } | null,
  config: Pick<BlockProgrammingConfig, 'completedSolution' | 'defaultThreshold'>,
): { loopBlocks: PlacedBlock[]; threshold: number } {
  const saved = load();
  if (saved?.loopBlocks?.length) return saved;

  if (!config.completedSolution) {
    return { loopBlocks: [], threshold: config.defaultThreshold ?? 40 };
  }

  const built = buildProgramFromCompletedSolution(
    config.completedSolution,
    config.defaultThreshold,
  );
  return { loopBlocks: built.loopBlocks, threshold: built.threshold };
}
