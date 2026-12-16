import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
export const tempHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 5,
  title: 'The Happy Ending',
  imageUrl: '/assets/problem-story/temperature-monitor/scene-5-happy-ending.png',
  caption:
    'Mr. Arora rests comfortably, smiling. The LCD display shows the temperature back within the safe range. The buzzer is silent. The nurse glances at the system and nods with confidence before moving to her next patient.',
  narration:
    'With the Patient Room Temperature System watching over the ward, no rise in heat goes unnoticed — and no patient is left at risk.',
  messageLines: [
    'Outstanding work, innovator! Mr. Arora is safe — and it is because your system was watching when no one else could.',
    'You connected a real temperature sensor to a real brain, wrote real code, and built a system that can protect lives. That is what healthcare engineers do every single day.',
  ],
  finishCta: 'Complete Project',
};
