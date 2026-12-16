'use client';

import { PatientAssistanceArena } from './PatientAssistanceArena';
import { DiySimulationHappyEndingFlow } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { patientAssistanceHappyEnding } from '../happy-ending/config';

export function PatientAssistanceSimulationFlow({
  onComplete,
  onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <DiySimulationHappyEndingFlow
      config={patientAssistanceHappyEnding}
      onComplete={onComplete}
      onRunAgain={onRunAgain}
      renderArena={({ arenaKey, onMissionComplete }) => (
        <PatientAssistanceArena key={arenaKey} accent="#34d399" onMissionComplete={onMissionComplete} />
      )}
    />
  );
}
