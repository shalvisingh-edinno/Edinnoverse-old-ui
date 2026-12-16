import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/smart-rainwater-conservation/scene-1-water-lost.png',
  scene2: '/assets/problem-story/smart-rainwater-conservation/scene-2-manual-too-late.png',
  scene3: '/assets/problem-story/smart-rainwater-conservation/scene-3-smart-gate-idea.png',
  problemStatement:
    '/assets/problem-story/smart-rainwater-conservation/problem-statement-v1.png',
} as const;

export const smartRainwaterProblemStory: DiyProblemStoryConfig = {
  storyTitle: 'The Well That Waited for the Rain',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'water-lost',
      sceneNumber: 1,
      title: 'A Village Running Dry',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        "In Meera's village, the wells were getting deeper every year and the borewells were running dry. The village had built a recharge well beside the panchayat hall, so that rain from its roof could soak back into the ground and refill the wells. But the recharge well had to stay covered with a heavy lid. An open pit was dangerous for children and animals, and it quickly filled up with plastic and garbage.",
    },
    {
      id: 'manual-too-late',
      sceneNumber: 2,
      title: 'The Lid That Was Always Closed',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'Whenever it rained, someone had to run to the recharge well and lift the heavy lid. But the rain came suddenly: at night, during market hours, or when the caretaker was out in the fields. By the time anyone reached the well, the shower was over, and the rain the village needed had flowed away down the street drain.',
    },
    {
      id: 'smart-gate-idea',
      sceneNumber: 3,
      title: "Meera's Idea",
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Meera realised the lid needed to open by itself the moment rain began, and close again as soon as it stopped, keeping the well safe and clean when it was dry. She also remembered from science class that the first rain off a roof carries dust and leaves. A small first-flush pipe could catch that dirty water before the clean rain reached the well.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body:
      "Meera's village depends on wells and borewells that are running dry. A recharge well beside the panchayat hall can send rooftop rainwater back into the ground, but it must stay covered with a heavy lid for safety and cleanliness. Rain arrives suddenly, at night or when no one is nearby, so the lid is rarely opened in time. Most of the rainwater flows into the street drain instead of refilling the village's groundwater.",
    studentChallenge:
      "Build a Smart Rainwater Conservation System using an Arduino Uno, a rain sensor and a servo motor, so that the recharge-well lid opens automatically the moment rain is detected and closes again when the rain stops. This keeps the well safe when it is dry, and sends every shower back into the ground to refill the village's wells.",
    highlightTerms: [
      { term: 'Smart Rainwater Conservation System', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'rain sensor', className: 'font-bold' },
      { term: 'servo motor', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};
