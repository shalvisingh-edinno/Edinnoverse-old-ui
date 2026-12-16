import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { visitorCounterBlockConfig } from '@/features/diy/class-6/shared/blockConfigs';
import { loadClass6VisitorProgram } from '../programStorage';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_IR',
  'IF_VISITOR',
  'COUNT_UP',
  'LED_ON',
  'LCD_SHOW',
  'DELAY_500',
  'END_IF',
  'LED_OFF',
].map((type, index) => ({ type, id: `visitor-default-${index}` }));

export interface VisitorProgramResult {
  programReady: boolean;
  countedThisFrame: boolean;
  ledOn: boolean;
  lcdLine1: string;
  lcdLine2: string;
  decision: string;
}

export function loadVisitorArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const saved = loadClass6VisitorProgram();
  if (saved?.loopBlocks?.length) {
    return {
      loopBlocks: saved.loopBlocks,
      threshold: saved.threshold ?? 1,
    };
  }
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: visitorCounterBlockConfig.defaultThreshold ?? 1,
  };
}

/** IR HIGH = clear beam, LOW = visitor breaking beam. Count on HIGH→LOW edge. */
export function executeVisitorEdge(
  loopBlocks: PlacedBlock[],
  sensorState: number,
  lastState: number,
): VisitorProgramResult {
  const getSimBehavior = visitorCounterBlockConfig.getSimBehavior!;
  const isSimEffective = visitorCounterBlockConfig.isSimEffective!;
  const behavior = getSimBehavior(loopBlocks);
  const programReady = isSimEffective(behavior);

  if (!programReady) {
    return {
      programReady: false,
      countedThisFrame: false,
      ledOn: false,
      lcdLine1: 'Fix Part B',
      lcdLine2: '',
      decision: 'Program incomplete',
    };
  }

  const edge = sensorState === 0 && lastState === 1;
  return {
    programReady: true,
    countedThisFrame: edge,
    ledOn: edge,
    lcdLine1: 'People Entered:',
    lcdLine2: edge ? '(updating)' : '',
    decision: edge
      ? 'IF LOW && was HIGH → count++'
      : sensorState === 0
        ? 'Beam broken — waiting for edge'
        : 'Beam clear — watching entrance',
  };
}

export function lcdDisplayLines(count: number): { line1: string; line2: string } {
  return {
    line1: 'People Entered:',
    line2: String(count),
  };
}
