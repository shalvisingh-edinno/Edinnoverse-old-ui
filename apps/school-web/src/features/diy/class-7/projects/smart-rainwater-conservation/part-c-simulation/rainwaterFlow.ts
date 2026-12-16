import { blockProgrammingConfig } from '../part-b-block-programming/blocks';
import { loadRainwaterProgram } from '../programStorage';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';

export interface RainEvaluation {
  raining: boolean;
  gateOpen: boolean;
  status: string;
}

export function getActiveThreshold(fallback = 700): number {
  return resolveStoredOrCompletedProgram(loadRainwaterProgram, blockProgrammingConfig).threshold ?? fallback;
}

/** Mirror student program: if sensorValue < threshold → open gate, else close */
export function evaluateRain(sensorValue: number, fallbackThreshold = 700): RainEvaluation {
  const { loopBlocks, threshold } = resolveStoredOrCompletedProgram(
    loadRainwaterProgram,
    blockProgrammingConfig,
  );
  const behavior = loopBlocks.length ? blockProgrammingConfig.getSimBehavior?.(loopBlocks) : undefined;
  const programReady = Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
  const resolvedThreshold = threshold ?? fallbackThreshold;
  const raining = sensorValue < resolvedThreshold;

  if (!programReady) {
    return {
      raining: false,
      gateOpen: false,
      status: 'Complete Part B block program to run the farm simulation',
    };
  }

  if (raining) {
    return {
      raining: true,
      gateOpen: Boolean(behavior?.hasOledDry || behavior?.hasLedOn),
      status: `Rain detected (${sensorValue} < ${resolvedThreshold}) — servo opens the tank cover`,
    };
  }

  return {
    raining: false,
    gateOpen: false,
    status: `Dry reading (${sensorValue} ≥ ${resolvedThreshold}) — cover closed`,
  };
}

export function isProgramReady(): boolean {
  const { loopBlocks } = resolveStoredOrCompletedProgram(loadRainwaterProgram, blockProgrammingConfig);
  if (!loopBlocks.length) return false;
  const behavior = blockProgrammingConfig.getSimBehavior?.(loopBlocks);
  return Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
}
