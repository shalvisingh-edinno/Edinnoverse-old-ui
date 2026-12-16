'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/visitor-counter/scene-1-counting-problem.png',
  scene2: '/assets/problem-story/visitor-counter/scene-2-numbers-mismatch.png',
  scene3: '/assets/problem-story/visitor-counter/scene-3-riyas-idea.png',
  problemStatement:
    '/assets/problem-story/visitor-counter/problem-statement-v1.png',
} as const;

export const visitorCounterProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Museum That Never Knew Its Visitors',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'counting-problem',
      sceneNumber: 1,
      title: 'The Museum and Its Counting Problem',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'The Museum of Wonders was the city\'s most exciting place for curious minds. But the museum received government funding based on how many visitors came each month — and the only way staff counted them was by drawing ticks in a notebook. People came in groups, some slipped past, and sometimes they forgot to count altogether.',
    },
    {
      id: 'numbers-mismatch',
      sceneNumber: 2,
      title: 'The Numbers That Never Match',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'When it was time to send the monthly report, the notebook numbers and the computer numbers never matched. Some months the count looked too low and the museum lost funding. Other months it looked too high and the government asked hard questions. New exhibits were being cancelled and the museum\'s future was quietly at risk.',
    },
    {
      id: 'riyas-idea',
      sceneNumber: 3,
      title: "Riya's Idea",
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        "Riya, a student volunteer, watched the chaos at the entrance and thought — 'Why are we counting something this important by hand?' She imagined a small sensor above the door that detected every visitor automatically and a digital display that showed the exact count in real time — no guessing, no missed ticks, no arguments, no funding lost.",
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'The Museum of Wonders receives government funding based on how many visitors it gets every month, but visitor counts are written by hand in a notebook and are often wrong. Sometimes the museum loses funding because the count looks too low, and sometimes it faces questions because the count looks too high. The museum needs an Automatic Visitor Counter System at the entrance that can detect each visitor and display the total number on a screen, giving accurate and trustworthy data every single day.',
    studentChallenge:
      'Build an Automatic Visitor Counter System using an Arduino Uno, an IR sensor, and an LCD display, so that every visitor entering the museum is counted automatically and the total number of visitors is always visible on the screen — helping the Museum of Wonders get the right funding using real data instead of guesswork.',
    highlightTerms: [
      { term: 'Automatic Visitor Counter System', className: 'font-bold text-amber-300' },
      { term: 'IR sensor', className: 'font-bold text-cyan-300' },
      { term: 'LCD display', className: 'font-bold text-teal-300' },
    ],
  },
  startCta: 'Start Quiz',
};
