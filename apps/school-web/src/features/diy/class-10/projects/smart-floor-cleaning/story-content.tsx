import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/smart-floor-cleaning/scene-1.jpg',
  scene2: '/assets/problem-story/smart-floor-cleaning/scene-2.jpg',
  scene3: '/assets/problem-story/smart-floor-cleaning/scene-3-v2.jpg',
  problemStatement: '/assets/problem-story/smart-floor-cleaning/problem-statement-v2.jpg',
  happyEnding: '/assets/problem-story/smart-floor-cleaning/happy-ending.jpg',
} as const;

export const smartFloorCleaningStory: DiyProblemStoryConfig = {
  storyTitle: 'The Floor That Never Stayed Clean',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'busy-building',
      sceneNumber: 1,
      title: 'A Building That Never Stops Moving',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Every day, hundreds of people visited the Passport Seva Kendra for applications, document verification and other official work. From morning until evening, visitors moved through its corridors and waiting areas. With every passing hour, dust and light dry dirt collected across the floors.',
    },
    {
      id: 'cleaning-behind',
      sceneNumber: 2,
      title: 'Cleaning That Couldn’t Keep Up',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'The cleaning staff worked at regular intervals, but the floor did not stay clean for long. As one section was cleaned, visitors carried dirt across it again, while another passage still needed attention. The staff could not repeatedly wipe every busy area throughout the day while also managing their other cleaning duties.',
    },
    {
      id: 'robot-idea',
      sceneNumber: 3,
      title: 'Can Cleaning Move on Its Own?',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'The supervisor began to imagine a small robot that could support the cleaning team. What if it could move through designated floor areas, wipe away loose dust and light dry dirt, and respond automatically to obstacles ahead? A simple wiping pad could clean along its travelled path, while a sensor and controller helped it move around nearby obstacles. The robot could handle repeated dry wiping while the staff attended to larger litter, spills and other cleaning tasks.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: 'The Passport Seva Kendra receives a continuous flow of visitors throughout the day, causing loose dust and light dry dirt to repeatedly accumulate across its corridors and waiting areas. Cleaning staff work at intervals, but they cannot continuously revisit every busy section while managing their other duties.\n\nThe facility needs a Smart Floor Cleaning Robot that can support repeated dry wiping, detect nearby obstacles and respond through programmed movement while cleaning the floor along its travelled path.',
    studentChallenge:
      'Build a Smart Floor Cleaning Robot using an Arduino Uno, ultrasonic sensor, L293D motor driver, DC motors, OLED display, LED and buzzer. Fit a simple dry-wiping pad beneath the robot’s chassis as a physical cleaning attachment. The ultrasonic sensor should continuously check the space ahead. When an obstacle comes within the programmed detection distance, the Arduino should control the motors through the L293D motor driver according to the programmed obstacle-avoidance logic. The OLED should display the programmed status information, while the LED and buzzer provide the corresponding indications. As the robot moves, its wiping pad should clean loose dust and light dry dirt along its travelled path, helping the cleaning staff maintain the Passport Seva Kendra’s designated floor areas.',
    highlightTerms: [
      { term: 'Smart Floor Cleaning Robot', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'ultrasonic sensor', className: 'font-bold' },
      { term: 'L293D motor driver', className: 'font-bold' },
      { term: 'OLED display', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const smartFloorCleaningQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine:
    'Keeping a busy Passport Seva Kendra clean is difficult when people are moving through the building all day. Your Smart Floor Cleaning Robot can help the cleaning team by moving through the floor area and detecting obstacles before it reaches them.',
  introLine:
    'Before we build it, let’s check how the ultrasonic sensor, Arduino, motor driver, DC motors, OLED, LED and buzzer work together to make the robot move safely and intelligently.',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Smart Floor Cleaning Robot.',
  questions: [
    {
      id: 'sfc-q1',
      question: 'Which component helps the robot detect obstacles?',
      options: [
        { id: 'a', label: 'OLED Display' },
        { id: 'b', label: 'Ultrasonic Sensor' },
        { id: 'c', label: 'DC Motor' },
        { id: 'd', label: 'Buzzer' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'sfc-q2',
      question: 'Which component moves the cleaning robot?',
      options: [
        { id: 'a', label: 'Ultrasonic Sensor' },
        { id: 'b', label: 'OLED Display' },
        { id: 'c', label: 'DC Motor' },
        { id: 'd', label: 'LED' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'sfc-q3',
      question: 'What is the main function of the L293D Motor Driver?',
      options: [
        { id: 'a', label: 'Display distance' },
        { id: 'b', label: 'Detect obstacles' },
        { id: 'c', label: 'Control the DC motors' },
        { id: 'd', label: 'Produce sound' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'sfc-q4',
      question: "Which component displays the robot's status?",
      options: [
        { id: 'a', label: 'OLED Display' },
        { id: 'b', label: 'Ultrasonic Sensor' },
        { id: 'c', label: 'DC Motor' },
        { id: 'd', label: 'L293D Motor Driver' },
      ],
      correctOptionId: 'a',
    },
    {
      id: 'sfc-q5',
      question: 'What does the buzzer provide when an obstacle is detected?',
      options: [
        { id: 'a', label: 'A sound alert' },
        { id: 'b', label: 'Motor power' },
        { id: 'c', label: 'Distance measurement' },
        { id: 'd', label: 'Cleaning action' },
      ],
      correctOptionId: 'a',
    },
  ],
};

export const smartFloorCleaningHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'The Floors Stay Cleaner',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'The supervisor inspects the cleaned areas while visitors continue receiving services. The cleaning staff attend to their other duties, and the robot rests at its starting station.',
  narration:
    'The supervisor inspects the cleaned areas while visitors continue receiving services. The cleaning staff attend to their other duties, and the robot rests at its starting station.',
  messageLines: [
    'You tested the cleaning action, observed how the robot changed its path around obstacles and managed cleaning during a busy working day.',
    'By checking unfinished areas and arranging further passes, you helped the cleaning staff maintain the facility.',
  ],
  finishCta: 'Submit Project',
};
