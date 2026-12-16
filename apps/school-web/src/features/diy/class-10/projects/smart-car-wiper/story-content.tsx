import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/smart-car-wiper/scene-1.jpg',
  scene2: '/assets/problem-story/smart-car-wiper/scene-2.jpg',
  scene3: '/assets/problem-story/smart-car-wiper/scene-3.jpg',
  problemStatement: '/assets/problem-story/smart-car-wiper/problem-statement.jpg',
  happyEnding: '/assets/problem-story/smart-car-wiper/happy-ending.jpg',
} as const;

export const smartCarWiperStory: DiyProblemStoryConfig = {
  storyTitle: 'A Clear View for Every Emergency Journey',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'urgent-transfer',
      sceneNumber: 1,
      title: 'An Urgent Hospital Transfer',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Riya was completing a student internship with the hospital’s vehicle-maintenance team when an urgent patient transfer was announced. Sameer prepared the ambulance and set off towards the city hospital, while the medical team cared for the patient inside.',
    },
    {
      id: 'changing-rain',
      sceneNumber: 2,
      title: 'Rain That Kept Changing',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'The weather changed several times during the journey. Whenever water collected on the windshield, Sameer operated the wipers to restore his view. He adjusted his speed to the road conditions, watched traffic and navigated junctions—but repeatedly switching the wipers on and off added another task that needed his attention.',
    },
    {
      id: 'riya-idea',
      sceneNumber: 3,
      title: 'Sameer’s Experience Becomes Riya’s Idea',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Listening to Sameer, Riya wondered whether the wipers could respond to water automatically. She proposed a student prototype that would detect water, move two wiper arms across a model windshield and display the system’s status. When the sensor became dry, the wipers would return to rest. Her idea would demonstrate how automatic sensing could reduce repeated manual adjustments during a journey.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: 'Drivers travelling through changing weather must repeatedly operate their windshield wipers as rain starts and stops. During Sameer’s hospital-transfer journey, water collecting on the windshield affected visibility, while manual wiper adjustments added to his driving tasks.\n\nAn automatic wiper system is needed that responds when water reaches its rain sensor, activates the wipers and returns them to rest when the sensor becomes dry. A student prototype can demonstrate this behaviour using a model windshield.',
    studentChallenge:
      'Build a Smart Car Wiper System using an Arduino Uno, rain sensor, two servo motors and an OLED display. When rain is detected, both servo-controlled wipers should move across the windshield, and the OLED should display the rainy status. When the sensor becomes dry, the wipers should return to their resting position and the display should show that the windshield is clear.',
    highlightTerms: [
      { term: 'Smart Car Wiper System', className: 'font-bold' },
      { term: 'Arduino Uno', className: 'font-bold' },
      { term: 'rain sensor', className: 'font-bold' },
      { term: 'two servo motors', className: 'font-bold' },
      { term: 'OLED display', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const smartCarWiperQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine:
    'Sameer needs a clear windshield without repeatedly adjusting the wipers during an emergency journey.',
  introLine:
    'Can you identify how the rain sensor, Arduino and servo motors will work together to help him?',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Smart Car Wiper System.',
  questions: [
    {
      id: 'scw-q1',
      question: 'Which component detects rain in this project?',
      options: [
        { id: 'a', label: 'OLED Display' },
        { id: 'b', label: 'Servo Motor' },
        { id: 'c', label: 'Rain Sensor' },
        { id: 'd', label: 'Jumper Wires' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'scw-q2',
      question: 'What happens when rain is detected?',
      options: [
        { id: 'a', label: 'The OLED turns off' },
        { id: 'b', label: 'The wipers start moving' },
        { id: 'c', label: 'The Arduino stops working' },
        { id: 'd', label: 'The sensor disconnects' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'scw-q3',
      question: 'Which component acts as the car wiper?',
      options: [
        { id: 'a', label: 'Rain Sensor' },
        { id: 'b', label: 'Servo Motor' },
        { id: 'c', label: 'OLED Display' },
        { id: 'd', label: 'Jumper Wires' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'scw-q4',
      question: 'What information is shown on the OLED display?',
      options: [
        { id: 'a', label: 'Rain status and wiper status' },
        { id: 'b', label: 'Motor size' },
        { id: 'c', label: 'Battery color' },
        { id: 'd', label: 'Wire length' },
      ],
      correctOptionId: 'a',
    },
    {
      id: 'scw-q5',
      question: 'Which board controls the components in this project?',
      options: [
        { id: 'a', label: 'OLED Display' },
        { id: 'b', label: 'Rain Sensor' },
        { id: 'c', label: 'Arduino Uno' },
        { id: 'd', label: 'Servo Motor' },
      ],
      correctOptionId: 'c',
    },
  ],
};

export const smartCarWiperHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'A Clear Windshield for the Next Call',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'The ambulance is parked at the city hospital. The medical team receives the patient while Sameer completes the arrival process. A short replay shows water reaching the sensor, automatic wiping and the learner adjusting driving to the conditions.',
  narration:
    'The ambulance is parked at the city hospital. The medical team receives the patient while Sameer completes the arrival process. A short replay shows water reaching the sensor, automatic wiping and the learner adjusting driving to the conditions.',
  messageLines: [
    'You completed the journey while your system responded to rain and splashes automatically.',
    'The sensor controlled wiping, and your steering and braking helped Sameer reach the hospital.',
  ],
  finishCta: 'Submit Project',
};
