'use client';

import { DiySimulationFinale } from '@/features/diy/shared/happy-ending/DiySimulationFinale';
import { toHappyEndingConfig } from '@/features/diy/shared/happy-ending/toHappyEndingConfig';

export interface Class9FinaleConfig {
  happyEnding: {
    sceneNumber: number;
    title: string;
    imageUrl?: string;
    narration: string;
  };
  messageLines: readonly string[];
  primaryCta?: string;
}

interface Class9SimulationFinaleProps {
  config: Class9FinaleConfig;
  onComplete?: () => void;
  onRunAgain?: () => void;
}

export function Class9SimulationFinale({ config, onComplete }: Class9SimulationFinaleProps) {
  const happyEndingConfig = toHappyEndingConfig({
    happyEnding: {
      sceneNumber: config.happyEnding.sceneNumber,
      title: config.happyEnding.title,
      imageUrl: config.happyEnding.imageUrl ?? '',
      narration: config.happyEnding.narration,
    },
    messageLines: config.messageLines,
    primaryCta: config.primaryCta,
  });

  return (
    <DiySimulationFinale
      visible
      config={happyEndingConfig}
      onFinish={() => onComplete?.()}
    />
  );
}
