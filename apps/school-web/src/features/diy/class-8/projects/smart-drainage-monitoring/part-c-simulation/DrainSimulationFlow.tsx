'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { drainHappyEnding } from '../happy-ending/config';
import { DrainArena } from './DrainArena';

export function DrainSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#38bdf8';

  return (
    <DiySimulationHappyEndingFlow
      config={drainHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <DrainArena
          key={arenaKey}
          accent={accent}
          onMissionComplete={onMissionComplete}
        />
      )}
    />
  );
}
