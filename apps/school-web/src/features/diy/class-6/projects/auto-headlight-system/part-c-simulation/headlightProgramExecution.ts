import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { autoHeadlightBlockConfig } from '@/features/diy/class-6/shared/blockConfigs';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import { loadClass6HeadlightProgram } from '../programStorage';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_LDR',
  'SERIAL_PRINT',
  'IF_DARK',
  'LED_ON',
  'ELSE',
  'LED_OFF',
  'END_IF',
  'DELAY_200',
].map((type, index) => ({ type, id: `headlight-default-${index}` }));

export interface HeadlightProgramPins {
  ldrPin: string;
  ledPin: string;
}

export interface HeadlightProgramResult {
  programReady: boolean;
  ledOn: boolean;
  isDark: boolean;
  lightValue: number;
  threshold: number;
  decision: string;
  oledText: string;
  pins: HeadlightProgramPins;
  pinHigh: boolean;
  ambientLightPercent: number;
}

export function parseHeadlightProgramPins(loopBlocks: PlacedBlock[]): HeadlightProgramPins {
  let ledPin = 'D7';
  for (const block of loopBlocks) {
    const meta = block as PlacedBlock & { label?: string; sub?: string };
    if (block.type === 'PINMODE_LED') {
      const match = meta.label?.match(/pinMode\((\d+)/);
      if (match) ledPin = `D${match[1]}`;
    }
    if (block.type === 'LED_ON' || block.type === 'LED_OFF') {
      const match = meta.sub?.match(/digitalWrite\((\d+)/);
      if (match) ledPin = `D${match[1]}`;
    }
  }
  return { ldrPin: 'A0', ledPin };
}

export function loadHeadlightArenaProgram(): {
  loopBlocks: PlacedBlock[];
  threshold: number;
  pins: HeadlightProgramPins;
} {
  const resolved = resolveStoredOrCompletedProgram(
    () => {
      const saved = loadClass6HeadlightProgram();
      return saved;
    },
    autoHeadlightBlockConfig,
  );
  const loopBlocks = resolved.loopBlocks.length
    ? resolved.loopBlocks
    : DEFAULT_LOOP;
  const threshold = resolved.threshold ?? autoHeadlightBlockConfig.defaultThreshold ?? 500;
  return { loopBlocks, threshold, pins: parseHeadlightProgramPins(loopBlocks) };
}

export function executeHeadlightProgram(
  loopBlocks: PlacedBlock[],
  lightValue: number,
  threshold: number,
): HeadlightProgramResult {
  const pins = parseHeadlightProgramPins(loopBlocks);
  const getSimBehavior = autoHeadlightBlockConfig.getSimBehavior!;
  const isSimEffective = autoHeadlightBlockConfig.isSimEffective!;
  const behavior = getSimBehavior(loopBlocks);
  const programReady = isSimEffective(behavior);
  const isDark = lightValue > threshold;
  const ambientLightPercent = Math.round((1 - lightValue / 1023) * 100);

  if (!programReady) {
    return {
      programReady: false,
      ledOn: false,
      isDark,
      lightValue,
      threshold,
      decision: 'Program incomplete',
      oledText: 'Fix Part B',
      pins,
      pinHigh: false,
      ambientLightPercent,
    };
  }

  const ledOn = isDark;
  return {
    programReady: true,
    ledOn,
    isDark,
    lightValue,
    threshold,
    decision: isDark
      ? `IF lightValue > ${threshold} → digitalWrite(${pins.ledPin}, HIGH)`
      : `ELSE → digitalWrite(${pins.ledPin}, LOW)`,
    oledText: isDark ? 'DARK' : 'BRIGHT',
    pins,
    pinHigh: ledOn,
    ambientLightPercent,
  };
}

/** LDR analog readings for simulation environment toggles */
export const LDR_READING_BRIGHT = 120;
export const LDR_READING_DARK = 880;

export function lerpLdr(current: number, target: number, alpha: number): number {
  return Math.round(current + (target - current) * alpha);
}

/** Visual darkness for road scene (inverse of LDR divider reading) */
export function ambientDarknessFromLdr(ldrReading: number): number {
  return Math.max(0, Math.min(1, ldrReading / 1023));
}

export function environmentLabelFromLdr(ldrReading: number, threshold: number): 'Light' | 'Dark' | 'Transition' {
  if (ldrReading <= threshold - 80) return 'Light';
  if (ldrReading >= threshold + 80) return 'Dark';
  return 'Transition';
}
