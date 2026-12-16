import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
import { CLASS_8_PROJECT_CONTENT } from '@/features/diy/class-8/projects/class8ProjectContent';

const finale = CLASS_8_PROJECT_CONTENT.class8agritech.finale;

export const rainwaterTankHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: finale.happyEnding.sceneNumber,
  title: finale.happyEnding.title,
  imageUrl: finale.happyEnding.imageUrl ?? '',
  caption: finale.happyEnding.narration,
  narration: finale.happyEnding.narration,
  messageLines: [...finale.messageLines],
  finishCta: 'Complete Project',
};
