import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import { blockProgrammingConfig } from '../part-b-block-programming/blocks';
import { loadAlcoholProgram } from '../programStorage';

export interface BreathEvaluation {
  alert: boolean;
  ledOn: boolean;
  buzzer: boolean;
  status: string;
  sub: string;
  programReady: boolean;
}

function resolvedAlcoholProgram() {
  return resolveStoredOrCompletedProgram(loadAlcoholProgram, blockProgrammingConfig);
}

export function getActiveThreshold(fallback = 300): number {
  return resolvedAlcoholProgram().threshold ?? fallback;
}

export function isProgramReady(): boolean {
  const { loopBlocks } = resolvedAlcoholProgram();
  if (!loopBlocks.length) return false;
  const behavior = blockProgrammingConfig.getSimBehavior?.(loopBlocks);
  return Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
}

/** Mirror student program: if reading > threshold → LED + buzzer alert, else quiet / cleared */
export function evaluateReading(reading: number, fallbackThreshold = 300): BreathEvaluation {
  const { loopBlocks, threshold } = resolvedAlcoholProgram();
  const behavior = loopBlocks.length ? blockProgrammingConfig.getSimBehavior?.(loopBlocks) : undefined;
  const programReady = Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
  const thresh = threshold ?? fallbackThreshold;
  const detected = reading > thresh;

  if (!programReady) {
    return {
      alert: false,
      ledOn: false,
      buzzer: false,
      status: 'Complete Part B block program to run scenarios',
      sub: 'Wire logic for MQ3 → LED + buzzer first',
      programReady: false,
    };
  }

  if (detected) {
    return {
      alert: true,
      ledOn: Boolean(behavior?.hasLedOn),
      buzzer: Boolean(behavior?.hasBuzzerOn),
      status: 'ALCOHOL DETECTED',
      sub: 'LED + buzzer alert — keys withheld',
      programReady: true,
    };
  }

  return {
    alert: false,
    ledOn: false,
    buzzer: false,
    status: '✓ DRIVER CLEARED',
    sub: 'No alcohol detected — safe to dispatch',
    programReady: true,
  };
}
