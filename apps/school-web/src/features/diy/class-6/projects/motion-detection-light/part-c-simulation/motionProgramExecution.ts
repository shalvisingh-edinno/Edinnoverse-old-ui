import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { motionDetectionBlockConfig } from '@/features/diy/class-6/shared/blockConfigs';
import { loadClass6MotionProgram } from '../programStorage';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_PIR',
  'IF_MOTION',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
].map((type, index) => ({ type, id: `motion-default-${index}` }));

export interface MotionProgramResult {
  programReady: boolean;
  ledOn: boolean;
  buzzerOn: boolean;
  motionDetected: boolean;
  pirDigital: 0 | 1;
  decision: string;
  oledText: string;
  trace: string[];
}

export function loadMotionArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const saved = loadClass6MotionProgram();
  if (saved?.loopBlocks?.length) {
    return {
      loopBlocks: saved.loopBlocks,
      threshold: saved.threshold ?? 1,
    };
  }
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: motionDetectionBlockConfig.defaultThreshold ?? 1,
  };
}

export function executeMotionProgram(
  loopBlocks: PlacedBlock[],
  motionDetected: boolean,
): MotionProgramResult {
  const getSimBehavior = motionDetectionBlockConfig.getSimBehavior!;
  const isSimEffective = motionDetectionBlockConfig.isSimEffective!;
  const behavior = getSimBehavior(loopBlocks);
  const programReady = isSimEffective(behavior);

  if (!programReady) {
    return {
      programReady: false,
      ledOn: false,
      buzzerOn: false,
      motionDetected,
      pirDigital: motionDetected ? 1 : 0,
      decision: 'Program incomplete',
      oledText: 'Fix Part B',
      trace: ['Complete Part B: READ_PIR → IF_MOTION → LED_ON → BUZZER_ON → ELSE → LED_OFF → BUZZER_OFF → END_IF'],
    };
  }

  const ledOn = motionDetected;
  const buzzerOn = motionDetected;
  const trace: string[] = [
    `motionState = digitalRead(pirPin) → ${motionDetected ? 'HIGH' : 'LOW'}`,
    motionDetected ? 'if (motionState == HIGH) → TRUE' : 'if (motionState == HIGH) → FALSE',
  ];
  if (motionDetected) {
    trace.push('digitalWrite(ledPin, HIGH)');
    trace.push('digitalWrite(buzzerPin, HIGH)');
  } else {
    trace.push('digitalWrite(ledPin, LOW)');
    trace.push('digitalWrite(buzzerPin, LOW)');
  }

  return {
    programReady: true,
    ledOn,
    buzzerOn,
    motionDetected,
    pirDigital: motionDetected ? 1 : 0,
    decision: motionDetected ? 'IF motion → LED ON + Buzzer ON' : 'ELSE → LED OFF + Buzzer OFF',
    oledText: motionDetected ? 'MOTION' : 'CLEAR',
    trace,
  };
}
