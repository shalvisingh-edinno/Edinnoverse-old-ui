'use client';

import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { passwordAuthHappyEnding } from '../happy-ending/config';
import { ControlRoomArena } from './ControlRoomArena';

export function PasswordAuthSimulationFlow({
  onComplete,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <DiySimulationHappyEndingFlow
      config={passwordAuthHappyEnding}
      onComplete={onComplete}
      renderArena={({ onMissionComplete }) => (
        <ControlRoomArena onMissionComplete={onMissionComplete} />
      )}
    />
  );
}
