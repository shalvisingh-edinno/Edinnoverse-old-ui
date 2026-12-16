import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
import { CLASS_9_PROJECT_CONTENT } from '@/features/diy/class-9/projects/class9ProjectContent';

const finale = CLASS_9_PROJECT_CONTENT.class9mobility.finale;

export const emergencyBrakeHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: finale.happyEnding.sceneNumber,
  title: finale.happyEnding.title,
  imageUrl: finale.happyEnding.imageUrl ?? '',
  caption: finale.happyEnding.narration,
  narration: finale.happyEnding.narration,
  messageLines: [...finale.messageLines],
  finishCta: finale.primaryCta ?? 'Complete Project',
};
