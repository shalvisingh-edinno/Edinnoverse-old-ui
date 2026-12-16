'use client';

import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { visitorHappyEnding } from '../happy-ending/config';
import { MuseumEntranceArena } from './MuseumEntranceArena';

export function VisitorCounterSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#26a69a';

  return (
    <DiySimulationHappyEndingFlow
      config={visitorHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <MuseumEntranceArena
          key={arenaKey}
          accent={accent}
          onMissionComplete={onMissionComplete}
        />
      )}
    />
  );
}
