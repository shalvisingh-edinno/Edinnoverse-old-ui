'use client';

import { setUseOptimizedModels } from '@/features/diy/shared/models';

/**
 * Defence Protection loads every GLB from `models-optimized`
 * (local file when present, otherwise the optimized CDN).
 * Never the unoptimized `models` tree.
 */
setUseOptimizedModels(true);
