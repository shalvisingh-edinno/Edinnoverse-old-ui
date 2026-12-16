import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';

const STORAGE_KEY = 'class8-blocks-class8agritech';
/** Fixed full-tank alert from Part B (`fullLevel = 10 cm`). */
export const TANK_FULL_LEVEL_CM = 10;

const DEFAULT_LOOP: PlacedBlock[] = CLASS8_BLOCK_PROGRAMS.class8agritech.correctLoop.map(
  (type, index) => ({ type, id: `tank-default-${index}` }),
);

const blockConfig = buildClass8BlockProgrammingConfig(CLASS8_BLOCK_PROGRAMS.class8agritech, {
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
      threshold: parsed.threshold ?? CLASS8_BLOCK_PROGRAMS.class8agritech.defaultThreshold ?? 20,
    };
  } catch {
    return null;
  }
}

export interface TankProgramResult {
  programReady: boolean;
  buzzerOn: boolean;
  ledOn: boolean;
  distanceCm: number;
  warningLevel: number;
  fullLevel: number;
  oledLine1: string;
  oledLine2: string;
  decision: string;
  fillPct: number;
}

export function loadTankArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: CLASS8_BLOCK_PROGRAMS.class8agritech.defaultThreshold ?? 20,
  };
}

/**
 * Ultrasonic reads distance to water surface.
 * ≤ 10 cm: FULL LEVEL, buzzer beeps, LED off.
 * ≤ warningLevel: WARNING LEVEL, LED on, buzzer off.
 * Above that: show distance, both off.
 */
export function executeTankProgram(
  loopBlocks: PlacedBlock[],
  distanceCm: number,
  warningLevel: number,
): TankProgramResult {
  const behavior = blockConfig.getSimBehavior!(loopBlocks);
  const programReady = blockConfig.isSimEffective!(behavior);
  const full = distanceCm <= TANK_FULL_LEVEL_CM;
  const warning = !full && distanceCm <= warningLevel;
  const fillPct = Math.round(
    ((100 - Math.min(100, Math.max(5, distanceCm))) / 95) * 100,
  );
  const oledLine1 = full
    ? 'FULL LEVEL'
    : warning
      ? 'WARNING LEVEL'
      : `${Math.round(distanceCm)} cm`;
  const oledLine2 = full ? 'Buzzer beeping' : warning ? 'LED on' : 'Normal';

  if (!programReady) {
    return {
      programReady: false,
      buzzerOn: false,
      ledOn: false,
      distanceCm,
      warningLevel,
      fullLevel: TANK_FULL_LEVEL_CM,
      oledLine1: 'Fix Part B',
      oledLine2: '',
      decision: 'Program incomplete',
      fillPct,
    };
  }

  return {
    programReady: true,
    buzzerOn: full,
    ledOn: warning,
    distanceCm,
    warningLevel,
    fullLevel: TANK_FULL_LEVEL_CM,
    oledLine1,
    oledLine2,
    fillPct,
    decision: full
      ? `distance ≤ ${TANK_FULL_LEVEL_CM} cm → FULL LEVEL, buzzer beeps, LED off`
      : warning
        ? `distance ≤ ${warningLevel} cm → WARNING LEVEL, LED on`
        : 'Above warning — show distance, LED + buzzer off',
  };
}
