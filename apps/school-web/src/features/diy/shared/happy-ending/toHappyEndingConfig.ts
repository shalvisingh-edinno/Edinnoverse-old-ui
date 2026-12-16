import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

/** Map legacy Class 7 finaleConfig shapes onto the shared happy-ending config. */
export function toHappyEndingConfig(finale: {
  happyEnding: {
    sceneNumber: number;
    title: string;
    imageUrl: string;
    narration: string;
  };
  messageLines: readonly string[];
  primaryCta?: string;
}): DiyHappyEndingConfig {
  return {
    sceneNumber: finale.happyEnding.sceneNumber,
    title: finale.happyEnding.title,
    imageUrl: finale.happyEnding.imageUrl,
    caption: finale.happyEnding.narration,
    narration: finale.happyEnding.narration,
    messageLines: [...finale.messageLines],
    finishCta: finale.primaryCta ?? 'Finish Lab',
  };
}
