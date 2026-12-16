import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import {
  CROP_RIPENESS_CORRECT_LOOP,
  CROP_RIPENESS_RIPE_RED,
} from '../part-b-block-programming/blocks';
import {
  RIPENESS_LABEL,
  type RipenessKind,
  type TomatoSample,
} from './cropRipenessRuntime';

const STORAGE_KEY = 'class9-blocks-class9agritech-v2';

export interface CropRipenessArenaProgram {
  loopBlocks: PlacedBlock[];
  setupBlocks: PlacedBlock[];
  variableBlocks: PlacedBlock[];
  threshold: number;
}

const DEFAULT_LOOP: PlacedBlock[] = CROP_RIPENESS_CORRECT_LOOP.map((type, index) => ({
  type,
  id: `crop-default-${index}`,
}));

export function loadCropRipenessArenaProgram(): CropRipenessArenaProgram {
  if (typeof window === 'undefined') {
    return {
      loopBlocks: DEFAULT_LOOP,
      setupBlocks: [],
      variableBlocks: [],
      threshold: CROP_RIPENESS_RIPE_RED,
    };
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        loopBlocks: DEFAULT_LOOP,
        setupBlocks: [],
        variableBlocks: [],
        threshold: CROP_RIPENESS_RIPE_RED,
      };
    }
    const parsed = JSON.parse(raw) as Partial<CropRipenessArenaProgram>;
    const loopBlocks = Array.isArray(parsed.loopBlocks) ? parsed.loopBlocks : [];
    return {
      loopBlocks: loopBlocks.length ? loopBlocks : DEFAULT_LOOP,
      setupBlocks: Array.isArray(parsed.setupBlocks) ? parsed.setupBlocks : [],
      variableBlocks: Array.isArray(parsed.variableBlocks) ? parsed.variableBlocks : [],
      threshold: typeof parsed.threshold === 'number' ? parsed.threshold : CROP_RIPENESS_RIPE_RED,
    };
  } catch {
    return {
      loopBlocks: DEFAULT_LOOP,
      setupBlocks: [],
      variableBlocks: [],
      threshold: CROP_RIPENESS_RIPE_RED,
    };
  }
}

export interface CropRipenessProgramResult {
  programReady: boolean;
  classification: RipenessKind | null;
  oledLine: string;
  ledOn: boolean;
  decision: string;
}

/**
 * Mirrors the Part B sketch:
 * no signal → CHECK AGAIN
 * red high + green/blue low → RIPE + LED
 * orange-red band → PARTLY RIPE
 * green > red → UNRIPE
 */
export function executeCropRipenessProgram(
  program: CropRipenessArenaProgram,
  sample: TomatoSample | null,
): CropRipenessProgramResult {
  const types = program.loopBlocks.map((b) => b.type);
  const programReady =
    CROP_RIPENESS_CORRECT_LOOP.every((t) => types.includes(t)) ||
    (types.includes('READ_RGB') &&
      types.includes('IF_RIPE') &&
      (types.includes('OLED_RIPE') || types.includes('OLED_NOT_RIPE')));

  if (!programReady) {
    return {
      programReady: false,
      classification: null,
      oledLine: 'Fix Part B',
      ledOn: false,
      decision: 'Complete the crop ripeness program first.',
    };
  }

  if (!sample) {
    return {
      programReady: true,
      classification: null,
      oledLine: 'Waiting…',
      ledOn: false,
      decision: 'READ_RGB → classify tomato',
    };
  }

  const ripeRed = program.threshold || CROP_RIPENESS_RIPE_RED;
  const ripeGreen = 50;
  const ripeBlue = 50;
  const { r, g, b } = sample.rgb;

  let classification: RipenessKind;
  if (r === 0 || g === 0 || b === 0) {
    classification = 'recheck';
  } else if (r >= ripeRed && g <= ripeGreen && b <= ripeBlue) {
    classification = 'ripe';
  } else if (r >= 70 && g <= 80) {
    classification = 'partly';
  } else if (g > r) {
    classification = 'unripe';
  } else {
    classification = 'recheck';
  }

  const oledLine =
    classification === 'recheck'
      ? 'Sensor Error'
      : classification === 'ripe'
        ? 'RIPE CROP'
        : 'NOT RIPE';

  return {
    programReady: true,
    classification,
    oledLine,
    ledOn: classification === 'ripe',
    decision:
      classification === 'recheck'
        ? 'No valid RGB — Sensor Error, recheck tray'
        : classification === 'ripe'
          ? 'RIPE CROP — LED ON, ripe crate'
          : `NOT RIPE — sort into ${RIPENESS_LABEL[classification]} crate`,
  };
}
