import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { tempMonitorBlockConfig } from '@/features/diy/class-6/shared/blockConfigs';
import { loadClass6TempProgram } from '../programStorage';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_TEMP',
  'LCD_SHOW_TEMP',
  'LCD_SHOW_HUMID',
  'IF_HOT',
  'BUZZER_ON',
  'ELSE',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_2000',
].map((type, index) => ({ type, id: `temp-default-${index}` }));

export interface TempProgramResult {
  programReady: boolean;
  buzzerOn: boolean;
  ledOn: boolean;
  temperature: number;
  humidity: number;
  lcdLine1: string;
  lcdLine2: string;
  decision: string;
}

export function loadTempArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const saved = loadClass6TempProgram();
  if (saved?.loopBlocks?.length) {
    return {
      loopBlocks: saved.loopBlocks,
      threshold: saved.threshold ?? 27,
    };
  }
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: tempMonitorBlockConfig.defaultThreshold ?? 27,
  };
}

/** Humidity rises slightly as room heats up. */
export function simulatedHumidity(temperature: number): number {
  return Math.round(Math.min(85, Math.max(45, 52 + (temperature - 24) * 2.2)));
}

export function executeTempProgram(
  loopBlocks: PlacedBlock[],
  temperature: number,
  threshold: number,
): TempProgramResult {
  const getSimBehavior = tempMonitorBlockConfig.getSimBehavior!;
  const isSimEffective = tempMonitorBlockConfig.isSimEffective!;
  const behavior = getSimBehavior(loopBlocks);
  const programReady = isSimEffective(behavior);
  const humidity = simulatedHumidity(temperature);
  const hot = temperature > threshold;
  const lcdLine1 = `Temp: ${temperature.toFixed(1)} C`;
  const lcdLine2 = hot ? 'ALERT: Too hot' : 'Status: Safe';

  if (!programReady) {
    return {
      programReady: false,
      buzzerOn: false,
      ledOn: false,
      temperature,
      humidity,
      lcdLine1: 'Fix Part B',
      lcdLine2: '',
      decision: 'Program incomplete',
    };
  }

  return {
    programReady: true,
    buzzerOn: hot,
    ledOn: hot,
    temperature,
    humidity,
    lcdLine1,
    lcdLine2,
    decision: hot
      ? `IF temp > ${threshold}°C → LED + Buzzer ON`
      : `ELSE → temp safe, LED + Buzzer OFF`,
  };
}
