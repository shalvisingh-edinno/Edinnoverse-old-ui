import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

export const motionHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'Happy Ending',
  imageUrl: '/assets/problem-story/motion-detection-light/scene-2-guard-lights.png',
  caption:
    'Thanks to the Motion Detection Light System, the corridor stayed safe for night rounds and stopped wasting electricity.',
  narration:
    'Thanks to the Motion Detection Light System, the corridor stayed safe for night rounds and stopped wasting electricity.',
  messageLines: [
    'Outstanding work, innovator! 🎉 Now your motion detection system can sense movement and light up the way — no more dark corners, no more missed activity!',
    'You just connected a real sensor to a real brain, wrote real code, and solved a real problem. That is what engineers do.',
  ],
  finishCta: 'Complete Project',
};
