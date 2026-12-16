import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';

const STORAGE_KEY = 'class8-blocks-class8aerospace';

const DEFAULT_LOOP: PlacedBlock[] = CLASS8_BLOCK_PROGRAMS.class8aerospace.correctLoop.map(
  (type, index) => ({ type, id: `radar-default-${index}` }),
);

const blockConfig = buildClass8BlockProgrammingConfig(CLASS8_BLOCK_PROGRAMS.class8aerospace, {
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
      threshold: parsed.threshold ?? CLASS8_BLOCK_PROGRAMS.class8aerospace.defaultThreshold ?? 30,
    };
  } catch {
    return null;
  }
}

export interface RadarProgramResult {
  programReady: boolean;
  sweeping: boolean;
  reading: boolean;
  oledOn: boolean;
  buzzerOn: boolean;
  distanceCm: number;
  thresholdCm: number;
  servoDeg: number;
  oledLine1: string;
  oledLine2: string;
  decision: string;
}

export function loadRadarArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: CLASS8_BLOCK_PROGRAMS.class8aerospace.defaultThreshold ?? 30,
  };
}

export function executeRadarProgram(
  loopBlocks: PlacedBlock[],
  distanceCm: number,
  thresholdCm: number,
  servoDeg: number,
): RadarProgramResult {
  const types = loopBlocks.map((b) => b.type);
  const sweeping = types.includes('LP_FOR') && types.includes('LP_WRITE');
  const reading = types.includes('LP_DIST');
  const oledOn = types.includes('LP_PLOT') && types.includes('LP_SHOW');
  const programReady = sweeping && reading && oledOn && types.includes('LP_AXES');

  if (!programReady) {
    return {
      programReady: false,
      sweeping: false,
      reading: false,
      oledOn: false,
      buzzerOn: false,
      distanceCm,
      thresholdCm,
      servoDeg,
      oledLine1: 'Fix Part B',
      oledLine2: CLASS8_BLOCK_PROGRAMS.class8aerospace.hint,
      decision: 'Program incomplete',
    };
  }

  const close = distanceCm < thresholdCm;
  const buzzerOn = close;

  return {
    programReady: true,
    sweeping,
    reading,
    oledOn,
    buzzerOn,
    distanceCm,
    thresholdCm,
    servoDeg,
    oledLine1: `Ang ${Math.round(servoDeg)}°  Dist ${Math.round(distanceCm)} cm`,
    oledLine2: close ? 'CLOSE RANGE!' : 'Scan clear',
    decision: close
      ? `IF distance < ${thresholdCm} cm → Buzzer ON`
      : `Sweeping — buzzer off (≥ ${thresholdCm} cm)`,
  };
}
