'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { wasteSegHappyEnding } from '../happy-ending/config';
import { WasteSegArena } from './WasteSegArena';

export function WasteSegSimulationFlow({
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
      config={wasteSegHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <WasteSegArena key={arenaKey} accent={accent} onMissionComplete={onMissionComplete} />
      )}
    />
  );
}
