import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

export const obstacleHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 5,
  title: 'Happy Ending',
  imageUrl: '/assets/problem-story/obstacle-alert-system/scene-5-happy-ending.png',
  caption:
    'Mission saved. Thanks to your Obstacle Alert System, Arjun can now detect obstacles on its own and avoid dangerous crashes during the lunar mission.',
  narration:
    'Mission saved. Thanks to your Obstacle Alert System, Arjun can now detect obstacles on its own and avoid dangerous crashes during the lunar mission.',
  messageLines: [
    'Outstanding work, innovator! Rover can now spot dangerous rocks on the Moon and alert the team before it’s too late — no more blind crashes, no more risky guesses.',
    'You just connected a real sensor to a real brain, wrote real code, and protected a real space mission. This is what aerospace engineers do.',
  ],
  finishCta: 'Complete Project',
};
