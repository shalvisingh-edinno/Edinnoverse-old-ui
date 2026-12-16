import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';

const STORAGE_KEY = 'class8-blocks-class8smartinfra';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_RAIN',
  'READ_DISTANCE',
  'IF_CLOSE',
  'BUZZER_ON',
  'ELSE',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_200',
].map((type, index) => ({ type, id: `drain-default-${index}` }));

const blockConfig = buildClass8BlockProgrammingConfig(CLASS8_BLOCK_PROGRAMS.class8smartinfra, {
  storageKey: STORAGE_KEY,
  successMessage: '',
});

function loadStoredProgram(): { loopBlocks: PlacedBlock[]; threshold: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { loopBlocks?: PlacedBlock[]; threshold?: number };
    if (!parsed.loopBlocks?.length) return null;
    return {
      loopBlocks: parsed.loopBlocks,
      threshold: parsed.threshold ?? CLASS8_BLOCK_PROGRAMS.class8smartinfra.defaultThreshold ?? 30,
    };
  } catch {
    return null;
  }
}

export interface DrainProgramResult {
  programReady: boolean;
  distanceCm: number;
  threshold: number;
  raining: boolean;
  /** Analog-style rain reading — wet when raining (< 500). */
  rainValue: number;
  buzzerOn: boolean;
  stage: 'safe' | 'rising' | 'alert';
  line1: string;
  line2: string;
  decision: string;
}

export function loadDrainArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: CLASS8_BLOCK_PROGRAMS.class8smartinfra.defaultThreshold ?? 30,
  };
}

/**
 * Part B: if (rainValue < 500 && distance < threshold) → buzzer.
 * Lower ultrasonic distance = higher water in the nala.
 */
export function executeDrainProgram(
  loopBlocks: PlacedBlock[],
  distanceCm: number,
  threshold: number,
  raining: boolean,
): DrainProgramResult {
  const behavior = blockConfig.getSimBehavior!(loopBlocks);
  const programReady = blockConfig.isSimEffective!(behavior);
  const rainValue = raining ? 220 : 820;
  const wet = rainValue < 500;
  const rising = distanceCm < threshold + 25;
  const alert = wet && distanceCm < threshold;
  const stage: DrainProgramResult['stage'] = alert ? 'alert' : rising && wet ? 'rising' : 'safe';

  const line1 = `Dist: ${Math.round(distanceCm)} cm`;
  const line2 = !wet
    ? 'No rain'
    : alert
      ? 'DRAIN ALERT!'
      : rising
        ? 'Water rising'
        : 'Drain OK';

  if (!programReady) {
    return {
      programReady: false,
      distanceCm,
      threshold,
      raining,
      rainValue,
      buzzerOn: false,
      stage: 'safe',
      line1: 'Fix Part B',
      line2: '',
      decision: 'Program incomplete — finish Part B blocks',
    };
  }

  return {
    programReady: true,
    distanceCm,
    threshold,
    raining,
    rainValue,
    buzzerOn: alert,
    stage,
    line1,
    line2,
    decision: alert
      ? `rain + distance < ${threshold} cm → buzzer`
      : wet
        ? `Raining — distance ${Math.round(distanceCm)} cm (limit ${threshold})`
        : 'Dry — rain sensor idle',
  };
}
