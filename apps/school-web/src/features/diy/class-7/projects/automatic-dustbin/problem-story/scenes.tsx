import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/automatic-dustbin/scene-1-daily-waste.png',
  scene2: '/assets/problem-story/automatic-dustbin/scene-2-sticky-lid.png',
  scene3: '/assets/problem-story/automatic-dustbin/scene-3-society-meeting.png',
  scene4: '/assets/problem-story/automatic-dustbin/scene-4-aarav-idea.png',
  problemStatement:
    '/assets/problem-story/automatic-dustbin/problem-statement-v1.png',
} as const;

export const automaticDustbinProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Basement Dustbin That Everyone Blamed',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'daily-waste',
      sceneNumber: 1,
      title: 'The Daily Waste Drop',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Every day at Lotus Residency, families brought their waste to a common dustbin corner in the basement, right next to the parking area.',
    },
    {
      id: 'sticky-lid',
      sceneNumber: 2,
      title: 'No One Wants to Touch the Lid',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'The dustbin lid soon became sticky and dirty. People did not like touching it, so they left their bags on top of the closed bin or on the floor nearby — turning the corner into a messy, smelly spot.',
    },
    {
      id: 'society-meeting',
      sceneNumber: 3,
      title: 'Complaints in the Society Meeting',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Soon, residents complained about the smell, insects, and the risk to children’s health. Everyone blamed the dustbin area — but almost no one admitted that they avoided touching the lid themselves.',
    },
    {
      id: 'aarav-idea',
      sceneNumber: 4,
      title: 'Aarav’s Automatic Dustbin Idea',
      imageUrl: SCENE_IMAGES.scene4,
      narration:
        'Aarav realised the problem wasn’t just people — it was the design. He imagined an Automatic Dustbin that could sense when someone brought a garbage bag near, open its lid on its own, and then close again — no touching, fewer excuses, and a much cleaner basement.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'At Lotus Residency, all families are supposed to drop their daily waste in a common dustbin area in the basement. But the dustbin lid quickly becomes dirty and sticky, and most people do not like touching it. As a result, many residents leave their garbage bags on top of the closed bin or on the floor nearby, which leads to bad smell, insects, and an unhygienic corner right next to the parking area. The society needs a smarter, contactless dustbin that can open its lid automatically when someone brings a waste bag close, so people can throw garbage properly without touching the lid, keeping the basement cleaner and safer for everyone.',
    studentChallenge:
      'Build an Automatic Dustbin using an Arduino Uno, an ultrasonic sensor, a servo motor, an LED, and a buzzer, so that when a person brings their hand or garbage bag close, the sensor detects it, the lid opens automatically, gives a clear signal using the LED and buzzer, and then closes again after a short delay — providing a clean, touch-free way to dispose of waste in the apartment basement.',
    highlightTerms: [
      { term: 'ultrasonic sensor', className: 'font-bold' },
      { term: 'servo motor', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'LED', className: 'font-bold' },
      { term: 'buzzer', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
