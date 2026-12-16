import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { validateSequence } from '@/features/diy/class-7/shared/blockHelpers';
import {
  EMERGENCY_BRAKE_CORRECT_LOOP,
  EMERGENCY_BRAKE_CORRECT_SETUP,
  EMERGENCY_BRAKE_CORRECT_VARIABLES,
  EMERGENCY_BRAKE_DANGER_CM,
} from '../part-b-block-programming/blocks';

export const EMERGENCY_BRAKE_STORAGE_KEY = 'class9-blocks-class9mobility';

export interface EmergencyBrakeProgram {
  loopBlocks: PlacedBlock[];
  setupBlocks: PlacedBlock[];
  variableBlocks: PlacedBlock[];
  threshold: number;
  programReady: boolean;
}

const EMPTY: EmergencyBrakeProgram = {
  loopBlocks: [],
  setupBlocks: [],
  variableBlocks: [],
  threshold: EMERGENCY_BRAKE_DANGER_CM,
  programReady: false,
};

export function loadEmergencyBrakeProgram(): EmergencyBrakeProgram {
  if (typeof window === 'undefined') return EMPTY;
  try {
    const raw = window.sessionStorage.getItem(EMERGENCY_BRAKE_STORAGE_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<EmergencyBrakeProgram>;
    const loopBlocks = Array.isArray(parsed.loopBlocks) ? parsed.loopBlocks : [];
    const setupBlocks = Array.isArray(parsed.setupBlocks) ? parsed.setupBlocks : [];
    const variableBlocks = Array.isArray(parsed.variableBlocks) ? parsed.variableBlocks : [];
    const threshold =
      typeof parsed.threshold === 'number' ? parsed.threshold : EMERGENCY_BRAKE_DANGER_CM;
    const check = validateSequence(
      setupBlocks,
      loopBlocks,
      EMERGENCY_BRAKE_CORRECT_SETUP,
      EMERGENCY_BRAKE_CORRECT_LOOP,
      variableBlocks,
      EMERGENCY_BRAKE_CORRECT_VARIABLES,
    );
    return { loopBlocks, setupBlocks, variableBlocks, threshold, programReady: check.perfect };
  } catch {
    return EMPTY;
  }
}
