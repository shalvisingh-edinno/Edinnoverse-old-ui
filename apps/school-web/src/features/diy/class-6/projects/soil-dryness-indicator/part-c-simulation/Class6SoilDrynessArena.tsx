'use client';

import { VirtualDeploymentArena } from '@/features/diy/shared/virtual-deployment-arena/VirtualDeploymentArena';
import { FootballGroundCanvas } from '@/features/diy/class-7/projects/soil-dryness-detection/part-c-simulation/FootballGroundEnvironment';
import { class6SoilDeploymentConfig } from '../deployment.config';
import { loadClass6ArenaProgram } from './soilProgramExecution';

interface Class6SoilDrynessArenaProps {
  onComplete?: () => void;
  onMissionComplete?: () => void;
  onRunAgain?: () => void;
}

export function Class6SoilDrynessArena({
  onComplete,
  onMissionComplete,
  onRunAgain,
}: Class6SoilDrynessArenaProps) {
  return (
    <VirtualDeploymentArena
      config={class6SoilDeploymentConfig}
      loadProgram={loadClass6ArenaProgram}
      onComplete={onComplete}
      onMissionComplete={onMissionComplete}
      onRunAgain={onRunAgain}
      missionActionsInLearningChain
      hideTopDashboard
      layoutMode="football"
      renderEnvironment={(props) => <FootballGroundCanvas {...props} />}
    />
  );
}
