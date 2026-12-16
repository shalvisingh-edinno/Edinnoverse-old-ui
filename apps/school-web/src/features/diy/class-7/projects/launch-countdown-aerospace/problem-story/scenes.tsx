import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/launch-countdown-aerospace/scene-1-first-launch.png',
  scene2: '/assets/problem-story/launch-countdown-aerospace/scene-2-many-clocks.png',
  scene3: '/assets/problem-story/launch-countdown-aerospace/scene-3-arjun-challenge.png',
  problemStatement:
    '/assets/problem-story/launch-countdown-aerospace/problem-statement-v1.png',
} as const;

export const launchCountdownProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Day Arjun Learned Why Countdown Matters',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'first-launch',
      sceneNumber: 1,
      title: 'Arjun Watches His First Launch',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'In a modest launch control room filled with analog clocks and paper checklists, Arjun watched his very first rocket launch from the back of the room, standing quietly beside his mentor.',
    },
    {
      id: 'many-clocks',
      sceneNumber: 2,
      title: 'One Voice, Many Clocks',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'There was no shared countdown device. One officer called out the numbers, but each team followed its own clock to arm engines, start data recording, or watch safety panels. The rocket did launch — but some systems reacted a few seconds late, and for a moment the room did not share the same “time picture” of the launch.',
    },
    {
      id: 'arjun-challenge',
      sceneNumber: 3,
      title: 'A Challenge for Arjun',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        "After the test, Arjun overheard the senior engineer say, 'A launch countdown isn’t just a voice — each second tells different teams exactly when to act. We need one clear time reference that everyone can see and trust.' As they left, Arjun’s mentor turned to him and said, 'Think about how you would design that.' That night, Arjun imagined a dedicated countdown device where every team could follow the same numbers and feel the exact launch moment through light, sound, and motion — no separate clocks, no guessing, just one shared countdown.",
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'At a small rocket launch station, one officer called the countdown aloud while different teams followed their own clocks. The rocket still launched, but some actions like data recording and safety checks started a few seconds late, so not everyone reacted at the exact launch moment. The station needs one clear countdown system that shows the same time to all teams and gives a strong signal at launch, so every action happens in sync.',
    studentChallenge:
      'Build a Launch Countdown Simulation using an Arduino Uno, a 7‑segment display, a servo motor, an LED, and a buzzer, so that the display counts down and, at zero, the LED lights up, the buzzer sounds, and a small “rocket” or tower arm moves to clearly mark the launch moment for everyone.',
    highlightTerms: [
      { term: '7‑segment display', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'servo motor', className: 'font-bold' },
      { term: 'LED', className: 'font-bold' },
      { term: 'buzzer', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
