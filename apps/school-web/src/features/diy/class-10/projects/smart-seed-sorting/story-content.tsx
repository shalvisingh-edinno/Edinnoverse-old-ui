import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/smart-seed-sorting/scene-1.jpg',
  scene2: '/assets/problem-story/smart-seed-sorting/scene-2.jpg',
  scene3: '/assets/problem-story/smart-seed-sorting/scene-3.jpg',
  scene4: '/assets/problem-story/smart-seed-sorting/scene-4.jpg',
  happyEnding: '/assets/problem-story/smart-seed-sorting/happy-ending.jpg',
} as const;

export const smartSeedSortingStory: DiyProblemStoryConfig = {
  storyTitle: 'The Storm at the Seed Processing Centre',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.scene3,
  scenes: [
    {
      id: 'seeds-prepared',
      sceneNumber: 1,
      title: 'Seeds Prepared for Packaging',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Green Harvest processed large quantities of seeds for farmers across the region. Before packaging, workers separated them according to color so that every batch remained consistent and properly organized.',
    },
    {
      id: 'unexpected-storm',
      sceneNumber: 2,
      title: 'An Unexpected Storm',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'An unexpected storm forced the workers to move the trays quickly. During the emergency movement, one trolley slipped and several color-based batches became mixed.',
    },
    {
      id: 'manual-sorting',
      sceneNumber: 3,
      title: 'Manual Sorting Becomes Unreliable',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Sorting thousands of seeds manually requires too much time and produces inconsistent results. An incorrectly sorted shipment could lead to rejected orders, customer complaints and financial loss for the organization.',
    },
    {
      id: 'meera-solution',
      sceneNumber: 4,
      title: 'Meera Proposes a Smart Solution',
      imageUrl: SCENE_IMAGES.scene4,
      narration:
        'Meera proposed a Smart Seed Sorting Machine that could detect each seed’s Color, display its category and automatically direct it into the correct container. Seeds whose Color could not be identified clearly would be separated for manual inspection.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: 'An unexpected storm caused several Color-based seed batches at Green Harvest Seed Processing Centre to become mixed. Sorting thousands of seeds manually would be slow and inconsistent, creating a risk of incorrect packaging, rejected orders, and customer dissatisfaction. The center needs an automated system that can identify seeds by Color and separate them accurately before packaging.',
    studentChallenge:
      'Build a Smart Seed Sorting Machine using an Arduino Uno, Color sensor, OLED display, LED, buzzer and servo motor. The system should detect each seed’s Color, display the identified category, provide a feedback signal and rotate the servo gate to direct the seed into the correct container. Unidentified seeds should be marked for manual review.',
    highlightTerms: [
      { term: 'Smart Seed Sorting Machine', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'Color sensor', className: 'font-bold' },
      { term: 'OLED display', className: 'font-bold' },
      { term: 'servo motor', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const smartSeedSortingQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine:
    'Green Harvest needs a machine that can sort storm-mixed seeds by color before packaging. Your Smart Seed Sorting Machine will scan each seed and send it to the right container.',
  introLine:
    'Before we start building, let’s check how the color sensor, servo, OLED, LED, buzzer, and Arduino Uno work together.',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Smart Seed Sorting Machine.',
  questions: [
    {
      id: 'sss-q1',
      question: 'Which component detects the color of the seeds?',
      options: [
        { id: 'a', label: 'Servo Motor' },
        { id: 'b', label: 'Color Sensor' },
        { id: 'c', label: 'OLED Display' },
        { id: 'd', label: 'Buzzer' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'sss-q2',
      question: 'Which component moves seeds to the correct jar?',
      options: [
        { id: 'a', label: 'Color Sensor' },
        { id: 'b', label: 'OLED Display' },
        { id: 'c', label: 'Servo Motor' },
        { id: 'd', label: 'Buzzer' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'sss-q3',
      question: 'Which component shows information about the seeds?',
      options: [
        { id: 'a', label: 'Buzzer' },
        { id: 'b', label: 'LED' },
        { id: 'c', label: 'OLED Display' },
        { id: 'd', label: 'Servo Motor' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'sss-q4',
      question: 'Which board controls the components in this project?',
      options: [
        { id: 'a', label: 'Arduino Uno' },
        { id: 'b', label: 'OLED Display' },
        { id: 'c', label: 'Color Sensor' },
        { id: 'd', label: 'Servo Motor' },
      ],
      correctOptionId: 'a',
    },
    {
      id: 'sss-q5',
      question: 'What does the buzzer provide for this project?',
      options: [
        { id: 'a', label: 'Color detection' },
        { id: 'b', label: 'Sound alert' },
        { id: 'c', label: 'Seed movement' },
        { id: 'd', label: 'Information display' },
      ],
      correctOptionId: 'b',
    },
  ],
};

export const smartSeedSortingHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 5,
  title: 'The Shipment Is Ready Again',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'With the Smart Seed Sorting Machine, Green Harvest successfully separated the storm-mixed seeds according to their detected colors. Recognized seeds reached their correct containers, while unidentified seeds were safely kept aside for further inspection. The order was packaged on time, unnecessary rejection was prevented, and farmers received a more consistently sorted seed batch.',
  narration:
    'With the Smart Seed Sorting Machine, Green Harvest successfully separated the storm-mixed seeds according to their detected colors. Recognized seeds reached their correct containers, while unidentified seeds were safely kept aside for further inspection. The order was packaged on time, unnecessary rejection was prevented, and farmers received a more consistently sorted seed batch.',
  messageLines: [
    'Excellent work, innovator! You used color sensing, Arduino processing and a servo-controlled gate to sort the complete seed batch.',
    'Your solution helped Green Harvest reduce manual errors, protect its customer orders and keep unidentified seeds aside for proper review. Mission accomplished!',
  ],
  finishCta: 'Submit Project',
};
