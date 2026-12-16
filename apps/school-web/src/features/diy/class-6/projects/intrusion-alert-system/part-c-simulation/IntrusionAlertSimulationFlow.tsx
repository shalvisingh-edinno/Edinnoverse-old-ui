'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { intrusionHappyEnding } from '../happy-ending/config';
import { BankCorridorArena } from './BankCorridorArena';

export function IntrusionAlertSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#ef4444';

  return (
    <DiySimulationHappyEndingFlow
      config={intrusionHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <BankCorridorArena
          key={arenaKey}
          accent={accent}
          onMissionComplete={onMissionComplete}
        />
      )}
    />
  );
}
