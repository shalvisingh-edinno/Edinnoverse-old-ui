'use client';

import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/temperature-monitor/scene-1-busy-ward.png',
  scene2: '/assets/problem-story/temperature-monitor/scene-2-heat-builds.png',
  scene3: '/assets/problem-story/temperature-monitor/scene-3-too-late.png',
  scene4: '/assets/problem-story/temperature-monitor/scene-4-real-problem.png',
  problemStatement:
    '/assets/problem-story/temperature-monitor/problem-statement-v1.png',
} as const;

export const tempMonitorProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Afternoon Heat in Ward 3',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'busy-ward',
      sceneNumber: 1,
      title: 'The Busy Recovery Ward',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Mr. Arora is recovering from surgery at City Care Hospital. The ward is busy, and one nurse is responsible for looking after all the patients.',
    },
    {
      id: 'heat-builds',
      sceneNumber: 2,
      title: 'The Heat Builds Up',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'As the afternoon heat rose, the room temperature climbed with it. The ceiling fan was not enough — but the nurse was too occupied to notice.',
    },
    {
      id: 'too-late',
      sceneNumber: 3,
      title: 'Too Late to Act',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'When the nurse finally reached Mr. Arora, the room had already become dangerously hot. There was no system to warn her earlier — and no way to call for help in time.',
    },
    {
      id: 'real-problem',
      sceneNumber: 4,
      title: 'The Real Problem',
      imageUrl: SCENE_IMAGES.scene4,
      narration:
        'The room gets dangerously hot and nobody knows until it is too late. We need something that can sense the heat, show us the temperature, and ring an alarm the moment it crosses the safe limit — so the nurse can act immediately.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'City Care Hospital’s recovery ward has no air conditioning, and on hot afternoons the room temperature rises quickly while the nurse is busy with many patients. There is no system that continuously monitors the room temperature or gives an alert when it becomes unsafe, so by the time the heat is noticed, patients like Mr. Arora are already uncomfortable and at risk.',
    studentChallenge:
      'Build a Patient Room Temperature System using an Arduino Uno, a temperature sensor, an LCD display, and a buzzer, so that the room temperature is always visible on the screen and the buzzer automatically sounds the moment it gets too hot — giving the nurse an early warning to act before it is too late for patients like Mr. Arora.',
    highlightTerms: [
      { term: 'Patient Room Temperature System', className: 'font-bold text-amber-300' },
      { term: 'DHT11 sensor', className: 'font-bold text-cyan-300' },
      { term: 'LCD display', className: 'font-bold text-teal-300' },
      { term: 'buzzer', className: 'font-bold text-orange-300' },
    ],
  },
  startCta: 'Start Quiz',
};
