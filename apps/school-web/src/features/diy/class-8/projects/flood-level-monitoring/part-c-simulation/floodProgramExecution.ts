import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';
import type { FloodStage } from './floodRuntime';

const STORAGE_KEY = 'class8-blocks-class8defence';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_DISTANCE',
  'UPDATE_LEDS',
  'IF_CRITICAL_BUZZER',
  'DELAY_200',
].map((type, index) => ({ type, id: `flood-default-${index}` }));

const blockConfig = buildClass8BlockProgrammingConfig(CLASS8_BLOCK_PROGRAMS.class8defence, {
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
      threshold: parsed.threshold ?? CLASS8_BLOCK_PROGRAMS.class8defence.defaultThreshold ?? 30,
    };
  } catch {
    return null;
  }
}

export interface FloodProgramResult {
  programReady: boolean;
  distanceCm: number;
  threshold: number;
  greenOn: boolean;
  yellowOn: boolean;
  redOn: boolean;
  buzzerOn: boolean;
  stage: FloodStage;
  oledLine1: string;
  oledLine2: string;
  decision: string;
}

export function loadFloodArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: CLASS8_BLOCK_PROGRAMS.class8defence.defaultThreshold ?? 30,
  };
}

/**
 * Part B: Green ≥ T+20, Yellow T…T+20, Red < T, buzzer when Red.
 * Lower ultrasonic distance = higher flood water.
 */
export function executeFloodProgram(
  loopBlocks: PlacedBlock[],
  distanceCm: number,
  threshold: number,
): FloodProgramResult {
  const behavior = blockConfig.getSimBehavior!(loopBlocks);
  const programReady = blockConfig.isSimEffective!(behavior);
  const d = distanceCm;
  const greenOn = d >= threshold + 20;
  const yellowOn = d >= threshold && d < threshold + 20;
  const redOn = d < threshold;
  const stage: FloodStage = redOn ? 'critical' : yellowOn ? 'caution' : 'safe';
  const oledLine1 = `Distance: ${Math.round(d)} cm`;
  const oledLine2 =
    stage === 'critical' ? 'CRITICAL FLOOD' : stage === 'caution' ? 'WARNING RISE' : 'Level SAFE';

  if (!programReady) {
    return {
      programReady: false,
      distanceCm: d,
      threshold,
      greenOn: false,
      yellowOn: false,
      redOn: false,
      buzzerOn: false,
      stage: 'safe',
      oledLine1: 'Fix Part B',
      oledLine2: '',
      decision: 'Program incomplete — finish Part B blocks',
    };
  }

  return {
    programReady: true,
    distanceCm: d,
    threshold,
    greenOn,
    yellowOn,
    redOn,
    buzzerOn: redOn,
    stage,
    oledLine1,
    oledLine2,
    decision: redOn
      ? `distance < ${threshold} cm → Red + buzzer`
      : yellowOn
        ? `${threshold} ≤ distance < ${threshold + 20} → Yellow`
        : `distance ≥ ${threshold + 20} cm → Green`,
  };
}
