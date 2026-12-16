'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/motion-detection-light/scene-3-empty-bright.png',
  scene2: '/assets/problem-story/motion-detection-light/scene-4-office-worry.png',
  scene3: '/assets/problem-story/motion-detection-light/scene-6-idea.png',
  problemStatement:
    '/assets/problem-story/motion-detection-light/problem-statement-v1.png',
} as const;

export const motionDetectionProblemStory: DiyProblemStoryConfig = {
  storyTitle: "The Corridor That Wouldn't Go Dark",
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'forgotten-lights',
      sceneNumber: 1,
      title: 'The Forgotten Lights',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Every night, guards patrolled the corridor and switched the lights ON to walk safely. But on many nights after the rounds were done, the lights were simply forgotten. The empty corridor stayed bright for hours — quietly wasting electricity while the whole school was closed.',
    },
    {
      id: 'rising-bill',
      sceneNumber: 2,
      title: 'The Bill That Kept Rising',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        "The electricity bill kept rising, and Mr. Sharma's team could clearly see the corridor lights were the cause. But since different guards took turns each night, no one could tell who had left them ON. Outside the office, student Aarav overheard every word — the bill, the corridor lights, the wasted electricity.",
    },
    {
      id: 'aarav-idea',
      sceneNumber: 3,
      title: "Aarav's Idea",
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Aarav thought about the corridor glowing all night for no one. Then an idea struck him — what if the lights could turn ON only when the guard was there and switch OFF by themselves the moment the corridor was empty? No forgetting, no wasted electricity, no arguments about who left them ON.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'At Greenfield School, corridor and staircase lights are needed during night rounds so that the guards can walk safely through the building. But on many nights, after finishing their patrol, the lights are left ON in an empty corridor. Since different guards take turns doing the rounds, the school authorities cannot easily tell who forgot to switch the lights OFF, and the electricity is wasted for hours.\n\nThe school needs a smart lighting system that can detect when someone is walking in the corridor, automatically turn the light ON for safety, and then switch it OFF again when no one is there.',
    studentChallenge:
      'Build a Motion Detection Light System using an Arduino Uno, a PIR motion sensor, and an LED, so that the corridor light automatically turns ON when the guard is present and stays OFF when the corridor is empty, saving electricity during night rounds.',
    highlightTerms: [
      { term: 'Motion Detection Light System', className: 'font-bold text-amber-300' },
      { term: 'PIR motion sensor', className: 'font-bold text-cyan-300' },
      { term: 'Arduino Uno', className: 'font-bold text-violet-300' },
      { term: 'ON', className: 'font-bold text-red-400' },
      { term: 'OFF', className: 'font-bold text-emerald-400' },
    ],
  },
  startCta: 'Start Quiz',
};
