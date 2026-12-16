import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

export const passwordAuthHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'Happy Ending',
  imageUrl: '/assets/problem-story/secure-access-it/scene-4-happy-ending.png',
  caption:
    ' The simulation shows that only students with the correct password see “Access Granted” and are allowed inside, while others are stopped at the entrance by a clear “Wrong Password” warning.',
  narration:
    ' The simulation shows that only students with the correct password see “Access Granted” and are allowed inside, while others are stopped at the entrance by a clear “Wrong Password” warning.',
  messageLines: [
    '“Brilliant work, innovator! Your Password Authentication System now checks every code at the door and clearly tells the Lab In‑Charge who is authorised and who is not.”',
    'You used a keypad, Arduino, LCD, LED, and buzzer to turn a simple secret code into a real access decision — just like basic authentication in real IT systems.',
  ],
  finishCta: 'Complete Project',
};
