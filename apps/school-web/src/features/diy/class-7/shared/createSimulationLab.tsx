'use client';

import type { ComponentType } from 'react';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';

export interface SimulationLabProps {
  onComplete?: () => void;
  onRunAgain?: () => void;
}

export function createSimulationLab(
  Simulation: ComponentType<SimulationLabProps>,
  options?: { loadingCover?: boolean },
) {
  const showCover = options?.loadingCover !== false;
  function SimulationLab({ onComplete, onRunAgain }: SimulationLabProps) {
    return (
      <div className="relative flex h-full min-h-[420px] flex-1 flex-col overflow-hidden">
        {showCover && <DiyModelsLoadingCover />}
        <Simulation onComplete={onComplete} onRunAgain={onRunAgain} />
      </div>
    );
  }
  SimulationLab.displayName = 'SimulationLab';
  return SimulationLab;
}
