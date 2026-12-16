import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/display-parking-distance/scene-1-close-call.png',
  scene2: '/assets/problem-story/display-parking-distance/scene-2-mirrors-not-enough.png',
  scene3: '/assets/problem-story/display-parking-distance/scene-3-mehta-plan.png',
  scene4: '/assets/problem-story/display-parking-distance/scene-4-happy-ending.png',
  problemStatement:
    '/assets/problem-story/display-parking-distance/problem-statement-v1.png',
} as const;

export const displayParkingDistanceProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Parking Lot That Ran on Guesswork',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'close-call',
      sceneNumber: 1,
      title: 'The Parking Lot Close Call',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'In a busy residential parking area, drivers often depended only on mirrors and guesswork while reversing. One evening, a car stopped just in time — only a few centimetres from a wall and a child’s bicycle — showing how easy it was to misjudge parking distance in tight spaces.',
    },
    {
      id: 'mirrors-not-enough',
      sceneNumber: 2,
      title: 'Mirrors and “Feel” Are Not Enough',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'Some drivers parked too far and wasted space, while others came so close that even a tiny mistake caused scratches and dents. Without any distance display or warning sound, neither drivers nor security staff had a clear way to tell when a car was safely spaced and when it was about to hit something.',
    },
    {
      id: 'mehta-plan',
      sceneNumber: 3,
      title: 'Mr. Mehta Plans a Smart Parking Display',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'After seeing repeated close calls, Mr. Mehta realised the parking area needed more than careful mirrors and luck. He began planning a smart parking distance system that could sense how far the car was from an obstacle, light up green, blue, or red LEDs, beep faster as the car got closer, and show the exact distance on a display — giving drivers a clear, technology-based guide before any bumper touched the wall.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'In a crowded apartment parking lot, drivers rely only on mirrors and guesswork while reversing, which often leads to close calls with walls, pillars, and parked bicycles. Mr. Mehta has seen cars stop just a few centimetres before impact and others leave large wasted gaps, and there is no simple system to show drivers the exact distance left or to warn them clearly when they are too close to an obstacle.',
    studentChallenge:
      'Design and build a Display Parking Distance system that uses automation to measure the distance behind a vehicle, show it on an OLED screen, light up coloured LEDs for safe, caution, and danger zones, and use a buzzer to warn drivers as they get too close, so Mr. Mehta’s parking lot becomes safer and easier to use.',
    highlightTerms: [
      { term: 'ultrasonic sensor', className: 'font-bold' },
      { term: 'OLED', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'LEDs', className: 'font-bold' },
      { term: 'buzzer', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
