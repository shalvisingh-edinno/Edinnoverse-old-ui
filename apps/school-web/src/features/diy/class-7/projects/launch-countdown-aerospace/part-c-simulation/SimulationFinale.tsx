'use client';

import { DiySimulationFinale } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { toHappyEndingConfig } from '@/features/diy/shared/happy-ending/toHappyEndingConfig';
import { launchCountdownFinale } from './finaleConfig';

const config = toHappyEndingConfig(launchCountdownFinale);

interface SimulationFinaleProps {
  visible: boolean;
  onFinish: () => void;
}

export function SimulationFinale({ visible, onFinish }: SimulationFinaleProps) {
  return <DiySimulationFinale visible={visible} config={config} onFinish={onFinish} />;
}
