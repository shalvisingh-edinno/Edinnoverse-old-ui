'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/soil-dryness-indicator/scene-2-ramesh-ground-v2.png',
  scene2: '/assets/problem-story/soil-dryness-indicator/scene-3-dry-ground-v2.png',
  scene3: '/assets/problem-story/soil-dryness-indicator/scene-4-injury-v3.png',
  problemStatement:
    '/assets/problem-story/soil-dryness-indicator/problem-statement-v2.png',
} as const;

export const soilDrynessProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Ground That Let the Finals Down',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'ramesh-responsibility',
      sceneNumber: 1,
      title: "The Responsibility on Mr. Ramesh's Shoulders",
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Greenfield Sports Academy was chosen to host the inter-school football finals — a huge honour. Sports teacher Mr. Ramesh was personally responsible for keeping the ground safe and firm for the players. Every morning he checked it by pressing the soil with his foot, and it always felt fine.',
    },
    {
      id: 'silent-danger',
      sceneNumber: 2,
      title: 'The Silent Danger',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'But on the afternoon two days before the finals, the heat dried the soil far faster than Mr. Ramesh expected. He had already done his morning check and left — so no one was there to notice the moisture disappearing and the ground cracking beneath the surface.',
    },
    {
      id: 'damage-discovered',
      sceneNumber: 3,
      title: 'The Damage is Discovered',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'The next morning, the damage was impossible to miss. The ground was hard, cracked, and dangerous — and a student had already been hurt during warm-up. Mr. Ramesh realised the truth: checking by feel once a day was not enough. He needed a system that could watch the soil all day and warn him the moment it became too dry — before it was too late.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'Greenfield Sports Academy is hosting the inter-school football finals. Mr. Ramesh waters the ground every morning — but has no way to know if the soil dries out later in the day. When it did, the ground cracked two days before the finals and players were at risk of injury. The academy needs a Soil Dryness Detection System that alerts Mr. Ramesh the moment the soil becomes too dry — before the damage is done.',
    studentChallenge:
      'Build a Soil Dryness Detection System using an Arduino Uno, a soil moisture sensor, and an LED, so that the indicator light automatically turns ON when the ground soil is too dry and turns OFF when it has enough moisture — helping Mr. Ramesh keep the football ground in perfect condition before the finals.',
    highlightTerms: [
      { term: 'Soil Dryness Detection System', className: 'font-bold text-amber-300' },
      { term: 'ON', className: 'font-bold text-red-400' },
      { term: 'OFF', className: 'font-bold text-emerald-400' },
    ],
  },
  startCta: 'Start Quiz',
};
