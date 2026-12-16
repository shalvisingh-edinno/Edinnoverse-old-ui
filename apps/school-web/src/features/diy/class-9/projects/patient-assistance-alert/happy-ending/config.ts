import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
import { patientAssistanceProjectContent } from '../content';

const finale = patientAssistanceProjectContent.finale;

export const patientAssistanceHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: finale.happyEnding.sceneNumber,
  title: finale.happyEnding.title,
  imageUrl: finale.happyEnding.imageUrl ?? '',
  caption: finale.happyEnding.narration,
  narration: finale.happyEnding.narration,
  messageLines: [...finale.messageLines],
  finishCta: finale.primaryCta ?? 'Complete Project',
};
