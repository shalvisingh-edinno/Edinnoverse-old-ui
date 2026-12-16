'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import {
  buildClass8BlockProgrammingConfig,
  type Class8BlockProgramSpec,
} from './class8BlockPrograms';

export interface Class8BlockLabOptions {
  accent: string;
  title: string;
  storageKey: string;
  successMessage: string;
  program: Class8BlockProgramSpec;
}

/** Same BlockProgrammingEditor UI as Class 6 / 7 (preview, threshold, zones). */
export function createClass8BlockLab(options: Class8BlockLabOptions) {
  const config = buildClass8BlockProgrammingConfig(options.program, {
    storageKey: options.storageKey,
    successMessage: options.successMessage,
  });
  // Prefer project accent when provided
  config.themeAccent = options.accent;
  config.loopZoneColor = options.accent;
  return createBlockProgrammingLab(config);
}
