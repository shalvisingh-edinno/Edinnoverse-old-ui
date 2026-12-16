import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/secure-access-it/scene-1-busy-door.png',
  scene2: '/assets/problem-story/secure-access-it/scene-2-confusion.png',
  scene3: '/assets/problem-story/secure-access-it/scene-3-digital-check.png',
  problemStatement:
    '/assets/problem-story/secure-access-it/problem-statement-v1.png',
} as const;

export const passwordAuthProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Door with a Digital Checkpoint',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'busy-door',
      sceneNumber: 1,
      title: 'The Busy Control Room Door',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Outside the Control Room, the Lab In‑Charge tried to remember which students were allowed inside and which were not, opening the door by hand each time. ',
    },
    {
      id: 'entrance-confusion',
      sceneNumber: 2,
      title: 'Confusion at the Entrance',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'As more students joined the lab, it became difficult to track who was actually authorised. The Lab In‑Charge often had to guess or ask around before deciding whether to let someone in.',
    },
    {
      id: 'digital-check',
      sceneNumber: 3,
      title: 'Idea of a Digital Check',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'One student suggested a simple rule: anyone who knows the correct access code can enter. To make this fair and clear, they decided to build a Password Authentication System as a digital checkpoint at the door.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'At the Control Room door, the Lab In‑Charge struggled to remember which students were authorised. As more students came, the entrance became confusing, and some unauthorized students still tried to go inside. The lab needs a simple way to verify each person using a password so that only authorised users are clearly identified.',
    studentChallenge:
      'Build a Password Authentication System using an Arduino Uno, a 4x4 keypad, a 16x2 LCD, an LED, and a buzzer, so that when a user enters a password, the LCD shows "Enter Password" and then either "Access Granted" with a success light and beep for the correct code, or "Wrong Password" with a warning signal for an incorrect code.',
    highlightTerms: [
      { term: 'Password Authentication System', className: 'font-bold' },
      { term: 'Access Granted', className: 'font-bold' },
      { term: 'Wrong Password', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: '4x4 keypad', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
