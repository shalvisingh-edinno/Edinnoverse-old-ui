'use client';

import { VirtualDeploymentArena } from '../../../../shared/virtual-deployment-arena/VirtualDeploymentArena';
import { soilDeploymentConfig } from '../deployment.config';
import { loadSoilProgram } from '../programStorage';
import { FootballGroundCanvas } from './FootballGroundEnvironment';

interface SoilDrynessArenaProps {
  onComplete?: () => void;
}

export function SoilDrynessArena({ onComplete }: SoilDrynessArenaProps) {
  return (
    <VirtualDeploymentArena
      config={soilDeploymentConfig}
      loadProgram={loadSoilProgram}
      onComplete={onComplete}
      layoutMode="football"
      renderEnvironment={(props) => <FootballGroundCanvas {...props} />}
    />
  );
}
