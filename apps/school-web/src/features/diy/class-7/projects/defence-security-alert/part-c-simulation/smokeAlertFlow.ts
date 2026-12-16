import { blockProgrammingConfig } from '../part-b-block-programming/blocks';
import { loadSmokeProgram } from '../programStorage';
import { ALERT_READING, SAFE_READING } from './smokeAlertTypes';

export interface SensorEvaluation {
  alert: boolean;
  ledOn: boolean;
  buzzerOn: boolean;
  status: string;
  smokeIntensity: number;
}

export function getActiveThreshold(fallback = 300): number {
  return loadSmokeProgram()?.threshold ?? fallback;
}

/** Mirror the student block program: if sensorValue > threshold → LED + buzzer ON, else OFF */
export function evaluateReading(reading: number, fallbackThreshold = 300): SensorEvaluation {
  const saved = loadSmokeProgram();
  const behavior = saved?.loopBlocks?.length ? blockProgrammingConfig.getSimBehavior?.(saved.loopBlocks) : undefined;
  const programReady = Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
  const threshold = saved?.threshold ?? fallbackThreshold;
  const detected = reading > threshold;
  const smokeIntensity = detected ? Math.min(1, (reading - threshold) / 400) : 0;

  if (!programReady) {
    return {
      alert: false,
      ledOn: false,
      buzzerOn: false,
      status: 'Complete Part B block program to run scenarios',
      smokeIntensity: 0,
    };
  }

  if (detected) {
    return {
      alert: true,
      ledOn: Boolean(behavior?.hasLedOn),
      buzzerOn: Boolean(behavior?.hasBuzzerOn),
      status: 'SMOKE DETECTED — LED D3 ON · Buzzer D4 warning soldiers outside the room',
      smokeIntensity: Math.max(smokeIntensity, 0.35),
    };
  }

  return {
    alert: false,
    ledOn: false,
    buzzerOn: false,
    status: 'Air clear in ammunition room — MQ2 below threshold, system quiet',
    smokeIntensity: 0,
  };
}

export function isProgramReady(): boolean {
  const saved = loadSmokeProgram();
  if (!saved?.loopBlocks?.length) return false;
  const behavior = blockProgrammingConfig.getSimBehavior?.(saved.loopBlocks);
  return Boolean(behavior && blockProgrammingConfig.isSimEffective?.(behavior));
}

export function interpolateReading(progress: number): number {
  return Math.round(SAFE_READING + progress * (ALERT_READING - SAFE_READING));
}

export function smokeBuildIntensity(progress: number): number {
  return progress * 0.95;
}
