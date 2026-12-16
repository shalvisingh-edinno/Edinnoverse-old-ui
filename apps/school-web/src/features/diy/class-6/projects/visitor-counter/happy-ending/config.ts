import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

export const visitorHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 6,
  title: 'The Happy Ending',
  imageUrl: '/assets/problem-story/visitor-counter/scene-6-happy-ending.png',
  caption:
    'At closing time, the director writes down the exact number from the display. For the first time, the museum can send a funding report built on real visitor data — accurate, simple, and trustworthy.',
  narration:
    'At closing time, the director writes down the exact number from the display. For the first time, the museum can send a funding report built on real visitor data — accurate, simple, and trustworthy.',
  messageLines: [
    'Outstanding work, innovator! The Museum of Wonders now knows exactly how many visitors walk through its doors — no more guessing, no more mismatched reports.',
    'You just used a real sensor, a real microcontroller, and real code to turn a simple doorway into a smart data point. This is how information technology and AI systems start — with accurate data.',
  ],
  finishCta: 'Complete Project',
};
