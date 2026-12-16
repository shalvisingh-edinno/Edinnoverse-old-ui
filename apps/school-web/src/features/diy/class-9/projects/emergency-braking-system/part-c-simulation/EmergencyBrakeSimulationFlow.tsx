'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { emergencyBrakeHappyEnding } from '../happy-ending/config';
import { EmergencyBrakeArena } from './EmergencyBrakeArena';

export function EmergencyBrakeSimulationFlow({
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
      config={emergencyBrakeHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <EmergencyBrakeArena key={arenaKey} accent={accent} onMissionComplete={onMissionComplete} />
      )}
    />
  );
}
