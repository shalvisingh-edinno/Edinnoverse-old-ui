import { blockProgrammingConfig } from '../part-b-block-programming/blocks';
import { loadDustbinProgram } from '../programStorage';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';

export interface DistanceEvaluation {
  objectNear: boolean;
  lidOpen: boolean;
  ledOn: boolean;
  buzzerOn: boolean;
  status: string;
}

export function getActiveThreshold(fallback = 20): number {
  return resolveStoredOrCompletedProgram(loadDustbinProgram, blockProgrammingConfig).threshold ?? fallback;
}

/** Mirror student program: if distance < threshold → open lid + LED + buzzer, else close */
export function evaluateDistance(distanceCm: number, fallbackThreshold = 20): DistanceEvaluation {
  const { loopBlocks, threshold } = resolveStoredOrCompletedProgram(
    loadDustbinProgram,
    blockProgrammingConfig,
  );
  const behavior = loopBlocks.length ? blockProgrammingConfig.getSimBehavior?.(loopBlocks) : undefined;
  const programReady = Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
  const resolvedThreshold = threshold ?? fallbackThreshold;
  const objectNear = distanceCm < resolvedThreshold;

  if (!programReady) {
    return {
      objectNear: false,
      lidOpen: false,
      ledOn: false,
      buzzerOn: false,
      status: 'Complete Part B block program to run scenarios',
    };
  }

  if (objectNear) {
    return {
      objectNear: true,
      lidOpen: true,
      ledOn: Boolean(behavior?.hasLedOn),
      buzzerOn: Boolean(behavior?.hasBuzzerOn),
      status: `Object within ${resolvedThreshold} cm — servo opens lid · LED D3 ON · Buzzer D4 ON`,
    };
  }

  return {
    objectNear: false,
    lidOpen: false,
    ledOn: false,
    buzzerOn: false,
    status: `No object near — lid closed · LED OFF · Buzzer silent`,
  };
}

export function isProgramReady(): boolean {
  const { loopBlocks } = resolveStoredOrCompletedProgram(loadDustbinProgram, blockProgrammingConfig);
  if (!loopBlocks.length) return false;
  const behavior = blockProgrammingConfig.getSimBehavior?.(loopBlocks);
  return Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
}

export function interpolateApproach(progress: number): number {
  const t = Math.min(1, Math.max(0, progress));
  return Math.round(55 - t * 43);
}
