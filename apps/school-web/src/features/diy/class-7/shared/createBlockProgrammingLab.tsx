'use client';

import { BlockProgrammingEditor } from '../../shared/block-programming/BlockProgrammingEditor';
import type { BlockProgrammingConfig } from '../../shared/block-programming/types';

export function createBlockProgrammingLab(config: BlockProgrammingConfig) {
  function BlockProgrammingLab({ onComplete }: { onComplete?: () => void }) {
    return (
      <div className="h-full min-h-0 rounded-xl overflow-hidden border border-white/8">
        <BlockProgrammingEditor config={config} onComplete={onComplete} />
      </div>
    );
  }
  BlockProgrammingLab.displayName = 'BlockProgrammingLab';
  return BlockProgrammingLab;
}
