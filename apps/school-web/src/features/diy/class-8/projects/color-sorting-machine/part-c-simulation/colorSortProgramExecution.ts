import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { resolveStoredOrCompletedProgram } from '@/features/diy/shared/block-programming/completedSolution';
import {
  buildClass8BlockProgrammingConfig,
  CLASS8_BLOCK_PROGRAMS,
} from '@/features/diy/class-8/shared/class8BlockPrograms';
import {
  BIN_ANGLES,
  COLOR_LABEL,
  type PackageColor,
} from './colorSortRuntime';

const STORAGE_KEY = 'class8-blocks-class8it';

const DEFAULT_LOOP: PlacedBlock[] = [
  'READ_COLOR',
  'OLED_SHOW',
  'SERVO_SORT',
  'DELAY_500',
].map((type, index) => ({ type, id: `color-sort-default-${index}` }));

const blockConfig = buildClass8BlockProgrammingConfig(CLASS8_BLOCK_PROGRAMS.class8it, {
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
      threshold: parsed.threshold ?? CLASS8_BLOCK_PROGRAMS.class8it.defaultThreshold ?? 50,
    };
  } catch {
    return null;
  }
}

export interface ColorSortProgramResult {
  programReady: boolean;
  detectedColor: PackageColor | null;
  servoAngle: number;
  targetBin: string;
  oledLine1: string;
  oledLine2: string;
  decision: string;
}

export function loadColorSortArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const resolved = resolveStoredOrCompletedProgram(loadStoredProgram, blockConfig);
  if (resolved.loopBlocks.length) return resolved;
  return {
    loopBlocks: DEFAULT_LOOP,
    threshold: CLASS8_BLOCK_PROGRAMS.class8it.defaultThreshold ?? 50,
  };
}

export function executeColorSortProgram(
  loopBlocks: PlacedBlock[],
  color: PackageColor | null,
): ColorSortProgramResult {
  const behavior = blockConfig.getSimBehavior!(loopBlocks);
  const programReady = blockConfig.isSimEffective!(behavior);

  if (!programReady) {
    return {
      programReady: false,
      detectedColor: null,
      servoAngle: 90,
      targetBin: '—',
      oledLine1: 'Fix Part B',
      oledLine2: CLASS8_BLOCK_PROGRAMS.class8it.hint,
      decision: 'Program incomplete',
    };
  }

  if (!color) {
    return {
      programReady: true,
      detectedColor: null,
      servoAngle: 90,
      targetBin: '—',
      oledLine1: 'Waiting…',
      oledLine2: 'Feed a package',
      decision: 'READ_COLOR → OLED → SERVO_SORT',
    };
  }

  const angle = BIN_ANGLES[color];
  const label = COLOR_LABEL[color];

  return {
    programReady: true,
    detectedColor: color,
    servoAngle: angle,
    targetBin: `${label} bin`,
    oledLine1: 'Color detected',
    oledLine2: label,
    decision: `Servo → ${angle}° (${label} bin)`,
  };
}
