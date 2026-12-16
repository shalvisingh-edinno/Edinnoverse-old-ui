import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';
const SCENE_IMAGES = {
  scene1: '/assets/problem-story/smart-satellite-landing/scene-1.jpg',
  scene2: '/assets/problem-story/smart-satellite-landing/scene-2.jpg',
  scene3: '/assets/problem-story/smart-satellite-landing/scene-3.jpg',
  problemStatement: '/assets/problem-story/smart-satellite-landing/problem-statement.jpg',
  happyEnding: '/assets/problem-story/smart-satellite-landing/happy-ending.jpg',
} as const;

export const smartSatelliteLandingStory: DiyProblemStoryConfig = {
  storyTitle: 'The Command That Arrived Too Late',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'distant-landing-mission',
      sceneNumber: 1,
      title: 'Aarav Joins the Landing Tests',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Aarav was an aerospace-engineering intern helping test a model research lander for a future distant mission. The testing facility simulated the communication delays that could affect commands sent from Earth.',
    },
    {
      id: 'correction-too-late',
      sceneNumber: 2,
      title: 'The Legs Are Not Ready',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'During one trial, the simulated delay held back the command to deploy the landing legs. The model approached the surface before its legs were ready, forcing the team to stop the test.',
    },
    {
      id: 'decisions-onboard',
      sceneNumber: 3,
      title: 'Aarav Proposes an Automatic Response',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Aarav proposed a prototype that would measure the distance below the model and position its landing legs automatically at a preset threshold. A display and buzzer would indicate the response, without waiting for a remote command.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: 'Communication delays can prevent remotely issued commands from reaching a lander at the required moment. During Aarav’s Earth-based trial, the landing-leg command arrived too late, leaving the model unprepared as it approached the testing surface.\n\nA prototype is needed that measures the distance below the model and automatically positions its landing legs when the programmed threshold is reached.',
    studentChallenge:
      'Create a Smart Satellite Landing Guidance System that monitors a model lander’s distance from the surface, displays the reading, gives a warning and automatically positions its landing legs as it approaches the ground—helping it prepare for touchdown without waiting for a remote command.',
    highlightTerms: [
      { term: 'Smart Satellite Landing Guidance', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'ultrasonic sensor', className: 'font-bold' },
      { term: 'four servo motors', className: 'font-bold' },
      { term: 'buzzer', className: 'font-bold' },
      { term: 'OLED display', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const smartSatelliteLandingQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine:
    'A delayed command forced the lander to abort its mission. Can a smart onboard system measure the approaching surface and prepare all four landing legs without waiting for instructions from Earth?',
  introLine:
    'Before we start building, let’s check how the ultrasonic sensor, Arduino Uno, OLED, buzzer and servo motors work together to guide a safer landing.',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Smart Satellite Landing Guidance system.',
};

export const smartSatelliteLandingHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'Landing Trials Completed',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'The spacecraft completed its landing trials with automatic leg positioning and controlled thrust. Aarav’s team saw how the guidance response and the learner’s flight decisions worked together.',
  narration:
    'The spacecraft completed its landing trials with automatic leg positioning and controlled thrust. Aarav’s team saw how the guidance response and the learner’s flight decisions worked together.',
  messageLines: [
    'You judged the terrain, managed thrust and protected the spacecraft when an approach needed stopping.',
    'Your guidance system positioned the legs automatically for touchdown.',
  ],
  finishCta: 'Submit Project',
};
