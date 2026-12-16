'use client';

import { createBlockProgrammingLab } from '@/features/diy/class-7/shared/createBlockProgrammingLab';
import type { BlockProgrammingConfig } from '@/features/diy/shared/block-programming/types';

export interface Class9BlockLabOptions {
  accent: string;
  title: string;
  storageKey: string;
  successMessage: string;
  buildConfig: (options: { storageKey: string; successMessage: string }) => BlockProgrammingConfig;
}

/** Same BlockProgrammingEditor UI as Class 6 / 7 / 8 / waste segregation. */
export function createClass9BlockLab(options: Class9BlockLabOptions) {
  const config = options.buildConfig({
    storageKey: options.storageKey,
    successMessage: options.successMessage,
  });
  config.themeAccent = options.accent;
  config.loopZoneColor = options.accent;
  return createBlockProgrammingLab(config);
}
