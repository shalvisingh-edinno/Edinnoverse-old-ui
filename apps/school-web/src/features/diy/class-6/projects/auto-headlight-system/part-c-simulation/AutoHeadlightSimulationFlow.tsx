'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { headlightHappyEnding } from '../happy-ending/config';
import { AutoHeadlightDeploymentArena } from './deployment/AutoHeadlightDeploymentArena';

export function AutoHeadlightSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#ffd740';

  return (
    <DiySimulationHappyEndingFlow
      config={headlightHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete, onRunAgain: reset }) => (
        <AutoHeadlightDeploymentArena
          key={arenaKey}
          accent={accent}
          onMissionComplete={onMissionComplete}
          onRunAgain={reset}
        />
      )}
    />
  );
}
