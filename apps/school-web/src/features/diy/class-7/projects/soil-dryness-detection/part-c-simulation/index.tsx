'use client';

import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { soilHappyEnding } from '@/features/diy/class-6/projects/soil-dryness-indicator/happy-ending/config';
import { SoilDrynessArena } from './SoilDrynessArena';

export default function SoilDrynessSimulationLab({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <DiySimulationHappyEndingFlow
      config={soilHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <SoilDrynessArena key={arenaKey} onComplete={onMissionComplete} />
      )}
    />
  );
}
