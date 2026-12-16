import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';

const STORAGE_KEY = 'class8-blocks-class8health';
/** Fixed critical level from the block program (`fullLevel = 10 cm`). */
export const DRIP_FULL_LEVEL_CM = 10;

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_DISTANCE',
  'OLED_SHOW',
  'IF_WARNING_LED',
  'IF_FULL_BUZZER',
  'DELAY_1000',
].map((type, index) => ({ type, id: `drip-default-${index}` }));

const blockConfig = buildClass8BlockProgrammingConfig(CLASS8_BLOCK_PROGRAMS.class8health, {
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
      threshold: parsed.threshold ?? CLASS8_BLOCK_PROGRAMS.class8health.defaultThreshold ?? 20,
    };
  } catch {
    return null;
  }
}

export interface DripProgramResult {
  programReady: boolean;
  buzzerOn: boolean;
  ledOn: boolean;
  distanceCm: number;
  warningLevel: number;
  fullLevel: number;
  oledLine1: string;
  oledLine2: string;
  decision: string;
}

export function loadDripArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: CLASS8_BLOCK_PROGRAMS.class8health.defaultThreshold ?? 20,
  };
}

/** Lower distance = less fluid left in the IV bottle (ultrasonic reads shorter range). */
export function executeDripProgram(
  loopBlocks: PlacedBlock[],
  distanceCm: number,
  warningLevel: number,
): DripProgramResult {
  const behavior = blockConfig.getSimBehavior!(loopBlocks);
  const programReady = blockConfig.isSimEffective!(behavior);
  const warning = distanceCm <= warningLevel;
  const critical = distanceCm <= DRIP_FULL_LEVEL_CM;
  const oledLine1 = `Distance: ${Math.round(distanceCm)} cm`;
  const oledLine2 = critical ? 'CRITICAL: Empty!' : warning ? 'WARNING: Low' : 'Status: OK';

  if (!programReady) {
    return {
      programReady: false,
      buzzerOn: false,
      ledOn: false,
      distanceCm,
      warningLevel,
      fullLevel: DRIP_FULL_LEVEL_CM,
      oledLine1: 'Fix Part B',
      oledLine2: '',
      decision: 'Program incomplete',
    };
  }

  return {
    programReady: true,
    buzzerOn: critical,
    ledOn: warning,
    distanceCm,
    warningLevel,
    fullLevel: DRIP_FULL_LEVEL_CM,
    oledLine1,
    oledLine2,
    decision: critical
      ? `IF distance ≤ ${DRIP_FULL_LEVEL_CM} cm → Buzzer ON`
      : warning
        ? `IF distance ≤ ${warningLevel} cm → LED ON`
        : 'Fluid level safe — LED + buzzer OFF',
  };
}
