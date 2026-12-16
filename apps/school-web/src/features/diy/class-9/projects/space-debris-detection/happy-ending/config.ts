import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
import { spaceDebrisProjectContent } from '../content';

const finale = spaceDebrisProjectContent.finale;

export const spaceDebrisHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: finale.happyEnding.sceneNumber,
  title: finale.happyEnding.title,
  imageUrl: finale.happyEnding.imageUrl ?? '',
  caption: finale.happyEnding.narration,
  narration: finale.happyEnding.narration,
  messageLines: [...finale.messageLines],
  finishCta: finale.primaryCta ?? 'Complete Project',
};
