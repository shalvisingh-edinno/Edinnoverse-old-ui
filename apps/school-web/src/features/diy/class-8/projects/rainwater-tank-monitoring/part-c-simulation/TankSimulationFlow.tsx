'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { rainwaterTankHappyEnding } from '../happy-ending/config';
import { TankArena } from './TankArena';

export function TankSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#34d399';

  return (
    <DiySimulationHappyEndingFlow
      config={rainwaterTankHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <TankArena
          key={arenaKey}
          accent={accent}
          onMissionComplete={onMissionComplete}
        />
      )}
    />
  );
}
