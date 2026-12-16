import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { intrusionAlertBlockConfig } from '@/features/diy/class-6/shared/blockConfigs';
import { loadClass6IntrusionProgram } from '../programStorage';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_PIR',
  'IF_MOTION',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
].map((type, index) => ({ type, id: `intrusion-default-${index}` }));

export interface IntrusionProgramResult {
  programReady: boolean;
  ledOn: boolean;
  buzzerOn: boolean;
  motionDetected: boolean;
  decision: string;
  oledText: string;
}

export function loadIntrusionArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const saved = loadClass6IntrusionProgram();
  if (saved?.loopBlocks?.length) {
    return {
      loopBlocks: saved.loopBlocks,
      threshold: saved.threshold ?? 1,
    };
  }
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: intrusionAlertBlockConfig.defaultThreshold ?? 1,
  };
}

export function executeIntrusionProgram(
  loopBlocks: PlacedBlock[],
  motionDetected: boolean,
): IntrusionProgramResult {
  const getSimBehavior = intrusionAlertBlockConfig.getSimBehavior!;
  const isSimEffective = intrusionAlertBlockConfig.isSimEffective!;
  const behavior = getSimBehavior(loopBlocks);
  const programReady = isSimEffective(behavior);

  if (!programReady) {
    return {
      programReady: false,
      ledOn: false,
      buzzerOn: false,
      motionDetected,
      decision: 'Program incomplete',
      oledText: 'Fix Part B',
    };
  }

  const ledOn = motionDetected;
  const buzzerOn = motionDetected;
  return {
    programReady: true,
    ledOn,
    buzzerOn,
    motionDetected,
    decision: motionDetected ? 'IF motion → LED ON + Buzzer ON' : 'ELSE → LED OFF + Buzzer OFF',
    oledText: motionDetected ? 'INTRUDER' : 'CLEAR',
  };
}
