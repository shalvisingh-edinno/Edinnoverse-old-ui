import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/defence-security-alert/scene-1-smell-unexpected.png',
  scene2: '/assets/problem-story/defence-security-alert/scene-2-briefing-room.png',
  scene3: '/assets/problem-story/defence-security-alert/scene-3-vikram-challenge.png',
  problemStatement:
    '/assets/problem-story/defence-security-alert/problem-statement-v1.png',
} as const;

export const smokeAlertProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Smoke That Couldn’t Be Seen in Time',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'smell-unexpected',
      sceneNumber: 1,
      title: 'The Smell Nobody Expected',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'One evening at the forward army base, a soldier walking past the ammunition and equipment storage room noticed a faint burning smell. When the duty officer opened the door, a thin wisp of smoke was already rising from a melted wire behind the stacked equipment. There were no flames yet — but just a little later, the entire room could have been filled with smoke.',
    },
    {
      id: 'briefing-realisation',
      sceneNumber: 2,
      title: 'The Briefing Room Realisation',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        "In the briefing that followed, one officer said — 'We only noticed it because someone could smell it. If this had started at night, we might have seen it far too late.' Another remembered — 'Last year, that student Vikram helped us build the Intrusion Alert System. He said he wanted to design more safety solutions for the base.'",
    },
    {
      id: 'vikram-challenge',
      sceneNumber: 3,
      title: 'A New Challenge for Vikram',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        "The officers called Vikram back to the base. They didn't tell him what to build — they simply showed him the room and said, 'Do you have a solution for this too?' Vikram looked at the closed door, thought about the smoke gathering silently in the dark, and walked away with one clear thought — the base needed an early warning the moment smoke appeared, before anyone could smell it, and long before it became a fire.",
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      'Inside a forward army base, the “Equipment & Ammunition” room stores important supplies and sensitive crates. One evening, a damaged wire on a heater or charger began to melt and release smoke behind a stack of boxes. Soldiers only noticed when a burning smell reached the corridor, and by then the room had already started filling with smoke. If this had happened at night or when the corridor was empty, the fire risk could have grown silently before anyone saw it. The base needs a simple Smoke Alert System inside the room that can sense smoke early and immediately warn soldiers outside with a clear light and sound signal, so they can act before a small fault becomes a dangerous fire.',
    studentChallenge:
      'Build a Smoke Alert System using an Arduino Uno, an MQ2 smoke sensor, an LED and a buzzer, so that when smoke in the room crosses a safe limit, the sensor detects it, the LED turns ON, and the buzzer sounds a loud warning to alert soldiers near the ammunition room.',
    highlightTerms: [
      { term: 'MQ2 smoke sensor', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'LED', className: 'font-bold' },
      { term: 'buzzer', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
