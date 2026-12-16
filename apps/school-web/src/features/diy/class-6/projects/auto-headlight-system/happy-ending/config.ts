import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

export const headlightHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'The Happy Ending',
  imageUrl: '/assets/problem-story/auto-headlight-system/scene-4-happy-ending.png',
  caption:
    'This time, the road beyond the city held no surprises. Kabir\'s car saw the darkness before he did — and lit the way on its own.',
  narration:
    'This time, the road beyond the city held no surprises. Kabir\'s car saw the darkness before he did — and lit the way on its own.',
  messageLines: [
    "Outstanding work, innovator! Kabir's car can now sense the darkness and switch its headlights ON all by itself — no forgotten switch, no dangerous blind stretch of road.",
    'You just connected a real light sensor to a real brain, wrote real code, and solved a real safety problem. That is exactly what automotive engineers do.',
  ],
  finishCta: 'Complete Project',
};
