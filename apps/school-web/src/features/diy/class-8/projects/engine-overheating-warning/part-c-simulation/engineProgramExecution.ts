import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';

const STORAGE_KEY = 'class8-blocks-class8mobility';
const program = CLASS8_BLOCK_PROGRAMS.class8mobility;

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_TEMP',
  'OLED_SHOW',
  'IF_HOT',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_1000',
].map((type, index) => ({ type, id: `engine-default-${index}` }));

const blockConfig = buildClass8BlockProgrammingConfig(program, {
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
      threshold: parsed.threshold ?? program.defaultThreshold ?? 40,
    };
  } catch {
    return null;
  }
}

export interface EngineProgramResult {
  programReady: boolean;
  buzzerOn: boolean;
  ledOn: boolean;
  temperature: number;
  threshold: number;
  oledLine1: string;
  oledLine2: string;
  decision: string;
  overheating: boolean;
}

export function loadEngineArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: program.defaultThreshold ?? 40,
  };
}

export function executeEngineProgram(
  loopBlocks: PlacedBlock[],
  temperature: number,
  threshold: number,
): EngineProgramResult {
  const types = loopBlocks.map((b) => b.type);
  const behavior = blockConfig.getSimBehavior!(loopBlocks);
  const baseReady = blockConfig.isSimEffective!(behavior);
  const reading = types.includes('READ_TEMP');
  const oled = types.includes('OLED_SHOW');
  const programReady = baseReady && reading && oled;

  const overheating = temperature > threshold;

  if (!programReady) {
    return {
      programReady: false,
      buzzerOn: false,
      ledOn: false,
      temperature,
      threshold,
      oledLine1: 'Fix Part B',
      oledLine2: program.hint,
      decision: 'Program incomplete',
      overheating: false,
    };
  }

  return {
    programReady: true,
    buzzerOn: overheating,
    ledOn: overheating,
    temperature,
    threshold,
    oledLine1: `Temp: ${temperature.toFixed(1)} C`,
    oledLine2: overheating ? 'ALERT: Overheat!' : 'Status: Safe',
    decision: overheating
      ? `IF temp > ${threshold}°C → LED + Buzzer ON`
      : `ELSE → safe, LED + Buzzer OFF`,
    overheating,
  };
}
