'use client';

import { FullScreenLoader } from '@edinnoverse/ui';
import { DiyModelsLoadingCover } from './DiyModelsLoadingCover';

/** Chunk fallback for Assemble — percentage loader (GLB download continues after mount). */
export function DiyAssemblyChunkLoader() {
  return (
    <div className="relative flex min-h-[320px] flex-1 flex-col">
      <DiyModelsLoadingCover visible />
    </div>
  );
}

/**
 * Chunk fallback for Simulation — Edibot only. The percentage belongs to the
 * simulation's own scene-gated cover, so this stage must not show a second one.
 */
export function DiySimulationChunkLoader() {
  return <FullScreenLoader open message="Edibot is getting things ready..." />;
}

/** Chunk fallback for Block Programming and other non-3D lab screens. */
export function DiyEdibotChunkLoader({
  message = 'Edibot is getting things ready...',
}: {
  message?: string;
}) {
  return <FullScreenLoader open message={message} />;
}
