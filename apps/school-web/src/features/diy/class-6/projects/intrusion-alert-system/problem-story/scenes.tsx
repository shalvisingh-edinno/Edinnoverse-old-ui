'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/secure-access-it/scene-1-busy-door.png',
  scene2: '/assets/problem-story/motion-detection-light/scene-1-silent-school.png',
  scene3: '/assets/problem-story/secure-access-it/scene-2-confusion.png',
  problemStatement:
    '/assets/problem-story/intrusion-alert-system/problem-statement-v1.png',
} as const;

export const intrusionAlertProblemStory: DiyProblemStoryConfig = {
  storyTitle: "The Guard Who Couldn't Be Everywhere",
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'trusted-bank',
      sceneNumber: 1,
      title: 'The Trusted Bank and Its One Weakness',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Rivertown Savings Bank had served the town for fifty years — every family trusted it with their savings. Every night, one guard locked up and kept watch at the front entrance. But the back corridor leading to the vault, deep inside the building, was left completely unmonitored.',
    },
    {
      id: 'blind-spot',
      sceneNumber: 2,
      title: 'The Night Someone Found the Blind Spot',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'That night, someone found the one blind spot in the entire building. They slipped through the back corridor without triggering a single alert — no buzzer, no light, no warning. The guard at the front had no idea anyone was inside.',
    },
    {
      id: 'morning-after',
      sceneNumber: 3,
      title: 'The Morning After',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        "The intruder had been stopped only by the vault's heavy lock — but they had walked freely through the entire back corridor. Mr. Kapoor turned to his team: 'The guard cannot watch every corner alone. The moment anyone enters that corridor after hours, we need an immediate alert — before they get anywhere near the vault.' Sia, standing nearby, heard every word — and began thinking.",
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'Rivertown Savings Bank has a security guard at the front entrance, but the inner corridor leading to the vault is completely unmonitored after hours. When an intruder entered the back corridor at night, the guard had no idea — there was no sensor, no alert, and no warning of any kind. The intruder reached the vault door before being stopped only by the physical lock. The bank needs an Intrusion Alert System that can detect any movement in the restricted corridor the moment someone enters it and immediately trigger a buzzer and light to alert the security guard — before the intruder gets any further.',
    studentChallenge:
      'Build an Intrusion Alert System using an Arduino Uno, a PIR sensor, an LED, and a buzzer, so that the moment any movement is detected in the restricted bank corridor, the LED glows and the buzzer sounds immediately — alerting the guard before the intruder can go any further.',
    highlightTerms: [
      { term: 'Intrusion Alert System', className: 'font-bold text-amber-300' },
      { term: 'PIR sensor', className: 'font-bold text-cyan-300' },
      { term: 'ON', className: 'font-bold text-red-400' },
      { term: 'OFF', className: 'font-bold text-emerald-400' },
    ],
  },
  startCta: 'Start Quiz',
};
