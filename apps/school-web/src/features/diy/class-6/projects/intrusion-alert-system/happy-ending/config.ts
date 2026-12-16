import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

export const intrusionHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'The Happy Ending',
  imageUrl: '/assets/problem-story/intrusion-alert-system/scene-4-happy-ending.png',
  caption:
  'Mr. Kapoor stands in the corridor, looking at the Intrusion Alert System with a relieved expression. Sia stands beside him, smiling. The LED is off, the buzzer is silent — the bank is calm and secure.',
  narration:
  'Rivertown Savings Bank was safe — not because the intruder gave up, but because this time, the corridor was no longer a blind spot.',
  messageLines: [
    'Outstanding work, innovator! The vault is safe and the guard made it in time — because your Intrusion Alert System was watching the corridor when no one else could.',
    'You connected a real motion sensor to a real brain, wrote real code, and built a system that protects people and their trust. That is what security engineers do every single day.',
  ],
  finishCta: 'Complete Project',
};
