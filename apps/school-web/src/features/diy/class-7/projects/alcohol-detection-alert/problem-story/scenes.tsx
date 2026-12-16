import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/alcohol-detection-alert/scene-1-rush-bay.png',
  scene2: '/assets/problem-story/alcohol-detection-alert/scene-2-doubt-driver.png',
  scene3: '/assets/problem-story/alcohol-detection-alert/scene-3-instinct-idea.png',
  problemStatement:
    '/assets/problem-story/alcohol-detection-alert/problem-statement-v1.png',
} as const;

export const alcoholDetectionProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'Guarding the Ambulance Gate',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'rush-bay',
      sceneNumber: 1,
      title: 'Rush at the Emergency Bay',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'On a busy night at the emergency entrance, Mr. Arora coordinated a line of ambulances, knowing every minute could decide a patient’s survival.',
    },
    {
      id: 'doubt-driver',
      sceneNumber: 2,
      title: 'A Doubt About the Driver',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'When one driver returned looking unsteady and smelling unusual, Mr. Arora felt a quiet doubt about whether he was fit to take the next urgent call.',
    },
    {
      id: 'instinct-idea',
      sceneNumber: 3,
      title: 'From Instinct to Idea',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'A critical call came in and Mr. Arora switched the case to another driver, trusting his instinct. That night he realised instinct was not enough — the ambulance bay needed a simple device to check a driver’s breath and give a clear warning before they left.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'At a busy city hospital, Mr. Arora coordinates multiple ambulances that must leave quickly for critical calls, often with different drivers on each trip. Without a simple way to check if any driver has consumed alcohol before driving, there is a hidden risk that an impaired driver could delay response time or endanger already fragile patients during transport.',
    studentChallenge:
      'Design and build an Alcohol Detection System that can quickly screen an ambulance driver’s breath and give a clear warning signal when alcohol is detected, so Mr. Arora can make safer, science-based decisions before sending any ambulance back on the road.',
    highlightTerms: [
      { term: 'Alcohol Detection System', className: 'font-bold' },
      { term: 'MQ3 Sensor', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'LED', className: 'font-bold' },
      { term: 'Buzzer', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
