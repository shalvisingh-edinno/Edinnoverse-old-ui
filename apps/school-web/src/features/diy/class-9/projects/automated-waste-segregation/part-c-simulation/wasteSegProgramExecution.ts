import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  WASTE_SEG_CORRECT_LOOP,
  WASTE_SEG_MAX_DRY,
  WASTE_SEG_ULTRA_DISTANCE,
} from '../part-b-block-programming/blocks';

const STORAGE_KEY = 'class9-blocks-class9smartinfra';

export interface WasteSegArenaProgram {
  loopBlocks: PlacedBlock[];
  setupBlocks: PlacedBlock[];
  variableBlocks: PlacedBlock[];
  threshold: number;
}

export function loadWasteSegArenaProgram(): WasteSegArenaProgram {
  if (typeof window === 'undefined') {
    return { loopBlocks: [], setupBlocks: [], variableBlocks: [], threshold: WASTE_SEG_ULTRA_DISTANCE };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { loopBlocks: [], setupBlocks: [], variableBlocks: [], threshold: WASTE_SEG_ULTRA_DISTANCE };
    }
    const parsed = JSON.parse(raw) as Partial<WasteSegArenaProgram>;
    return {
      loopBlocks: Array.isArray(parsed.loopBlocks) ? parsed.loopBlocks : [],
      setupBlocks: Array.isArray(parsed.setupBlocks) ? parsed.setupBlocks : [],
      variableBlocks: Array.isArray(parsed.variableBlocks) ? parsed.variableBlocks : [],
      threshold: typeof parsed.threshold === 'number' ? parsed.threshold : WASTE_SEG_ULTRA_DISTANCE,
    };
  } catch {
    return { loopBlocks: [], setupBlocks: [], variableBlocks: [], threshold: WASTE_SEG_ULTRA_DISTANCE };
  }
}

export interface WasteSegProgramResult {
  programReady: boolean;
  objectDetected: boolean;
  moisturePct: number;
  isWet: boolean;
  oledLine1: string;
  oledLine2: string;
  servoAngle: number;
  destination: 'wet' | 'dry' | null;
  correctForExpected: boolean;
}

/**
 * Arena response follows the Arduino sketch:
 * detect (< Ultra_Distance) → moisture → wet if > maxDryValue → servo 170 / 10.
 */
export function executeWasteSegProgram(
  program: WasteSegArenaProgram,
  distanceCm: number,
  moisturePct: number,
  expected: 'wet' | 'dry' | null,
): WasteSegProgramResult {
  const types = program.loopBlocks.map((b) => b.type);
  const programReady =
    WASTE_SEG_CORRECT_LOOP.every((t) => types.includes(t)) ||
    (types.includes('READ_DISTANCE') &&
      types.includes('READ_MOISTURE') &&
      types.includes('IF_WET') &&
      types.includes('SERVO_WET') &&
      types.includes('SERVO_DRY'));

  const detectLimit = program.threshold || WASTE_SEG_ULTRA_DISTANCE;
  const objectDetected = distanceCm < detectLimit && distanceCm > 1;

  if (!programReady || !objectDetected) {
    return {
      programReady,
      objectDetected,
      moisturePct,
      isWet: false,
      oledLine1: 'Automated',
      oledLine2: 'Segregator',
      servoAngle: 90,
      destination: null,
      correctForExpected: false,
    };
  }

  const isWet = moisturePct > WASTE_SEG_MAX_DRY;
  const destination: 'wet' | 'dry' = isWet ? 'wet' : 'dry';
  const servoAngle = isWet ? 170 : 10;
  const correctForExpected = expected == null ? true : destination === expected;

  return {
    programReady,
    objectDetected,
    moisturePct,
    isWet,
    oledLine1: isWet ? 'WET' : 'DRY',
    oledLine2: 'WASTE',
    servoAngle,
    destination,
    correctForExpected,
  };
}
