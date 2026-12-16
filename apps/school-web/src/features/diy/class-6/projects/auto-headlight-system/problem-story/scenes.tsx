'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/auto-headlight-system/scene-1-city-exit.png?v=adult-driver',
  scene2: '/assets/problem-story/auto-headlight-system/scene-2-close-call.png',
  scene3: '/assets/problem-story/auto-headlight-system/scene-3-realisation.png?v=adult-driver',
  problemStatement:
    '/assets/problem-story/auto-headlight-system/problem-statement-v1.png',
} as const;

export const autoHeadlightProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Road That Ran Out of Light',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'city-exit',
      sceneNumber: 1,
      title: 'The Familiar Drive Turns Dark',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Kabir drove through the city every evening — the roads were always bright and he never thought about his headlights. That evening, he took the highway toward his hometown, and without realizing it, left all the light behind.',
    },
    {
      id: 'close-call',
      sceneNumber: 2,
      title: 'The Close Call',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        "The road turned completely dark — and Kabir's headlights were still OFF. A cyclist appeared out of nowhere. He swerved just in time. He had been driving blind and never even noticed.",
    },
    {
      id: 'realisation',
      sceneNumber: 3,
      title: "Kabir's Realisation",
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'In the city, streetlights did the job — so he never formed the habit. But the moment they ended, he was in danger. He needed a car that could sense the darkness and switch the headlights ON by itself — before a close call became something worse.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'Kabir drives through bright city roads every day where streetlights keep everything visible, so he never bothers switching his car headlights ON. One evening, his route took him beyond the city where the streetlights ended abruptly.\n\nThe road turned completely dark, his headlights were still OFF, and a cyclist appeared out of nowhere — a near miss that shook him badly. His car needs an Automatic Car Headlight system that detects the darkness around it and switches the headlights ON by itself, so the car stays safe on every road even when the driver forgets.',
    studentChallenge:
      'Build an Automatic Car Headlight system using an Arduino Uno, an LDR sensor, and an LED, so that the headlight turns ON automatically when the surroundings are dark and turns OFF when there is enough light around it.',
    highlightTerms: [
      { term: 'Automatic Car Headlight system', className: 'font-bold text-amber-300' },
      { term: 'LDR sensor', className: 'font-bold text-cyan-300' },
      { term: 'Arduino Uno', className: 'font-bold text-violet-300' },
      { term: 'ON', className: 'font-bold text-red-400' },
      { term: 'OFF', className: 'font-bold text-emerald-400' },
    ],
  },
  startCta: 'Start Quiz',
};
