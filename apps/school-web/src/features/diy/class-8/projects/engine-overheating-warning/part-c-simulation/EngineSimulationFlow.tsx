'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { engineHappyEnding } from '../happy-ending/config';
import { EngineArena } from './EngineArena';

export function EngineSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#f97316';

  return (
    <DiySimulationHappyEndingFlow
      config={engineHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <EngineArena
          key={arenaKey}
          accent={accent}
          onMissionComplete={onMissionComplete}
        />
      )}
    />
  );
}
