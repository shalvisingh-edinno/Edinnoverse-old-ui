import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/fire-response-robot/scene-1.jpg',
  scene2: '/assets/problem-story/fire-response-robot/scene-2.jpg',
  scene3: '/assets/problem-story/fire-response-robot/scene-3.jpg',
  problemStatement: '/assets/problem-story/fire-response-robot/problem-statement.jpg',
  happyEnding: '/assets/problem-story/fire-response-robot/happy-ending.jpg',
} as const;

export const fireResponseStory: DiyProblemStoryConfig = {
  storyTitle: 'The Fire Beneath the Rubble',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'technical-volunteer',
      sceneNumber: 1,
      title: 'Aanya and the Fire Response Team',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Aanya was a robotics engineering student volunteering with the city’s fire-response unit. She helped its technical-support team prepare equipment and learned how technology supported emergency operations. One afternoon, the unit received a call about a fire inside a building. The response crew left immediately, with Aanya accompanying the technical-support team.',
    },
    {
      id: 'hidden-fire',
      sceneNumber: 2,
      title: 'The Fire Blocks the Rescue Approach',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'At the building, the crew found flames affecting the route they needed to approach. They also learned that people were trapped beyond a passage blocked by fallen debris. Clearing the passage would help the team reach them, but the nearby fire first needed to be brought under control. Aanya saw that the challenge involved two separate tasks: controlling the flames, then assessing and clearing the route for rescue.',
    },
    {
      id: 'fire-responder-upgrade',
      sceneNumber: 3,
      title: 'Aanya Proposes a Mobile Fire Responder',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'While reviewing the incident, Aanya wondered whether a robot could support the initial firefighting response. She proposed a mobile device that the crew could position facing a fire, with a hose continuously supplying water. In an incident like this one, controlling the flames could help the team proceed with assessment, debris clearance and rescue. The same firefighting function could also support other emergencies where no blocked passage or trapped occupants were involved.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: 'Fire can prevent response teams from approaching affected areas. In the incident Aanya witnessed, flames also delayed clearing a blocked passage to reach trapped people. A mobile robot is needed that can be deployed towards different fire locations, detect flames and automatically spray water to help control them.',
    studentChallenge:
      'Build an Autonomous Fire Response Robot that can move through areas unsafe for rescuers, use a flame sensor to detect fire, and provide an alert. When a flame is detected, the robot should approach from a safe distance, use the servo motor to aim the nozzle, and activate the water pump through the relay to control the early-stage fire until the rescue team arrives.',
    highlightTerms: [
      { term: 'Autonomous Fire Response Robot', className: 'font-bold' },
      { term: 'flame sensor', className: 'font-bold' },
      { term: 'servo motor', className: 'font-bold' },
      { term: 'water pump', className: 'font-bold' },
      { term: 'relay', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const fireResponseQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine: 'Think like a rescue engineer!',
  introLine:
    'How will your robot detect the flame, warn the team, move towards the correct location, aim the nozzle, and activate the water pump without placing a rescuer in danger?',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Autonomous Fire Response Robot.',
  questions: [
    {
      id: 'frr-q1',
      question: 'Which component detects the flame in the Autonomous Fire Response Robot?',
      options: [
        { id: 'a', label: 'Relay Module' },
        { id: 'b', label: 'Flame Sensor' },
        { id: 'c', label: 'Water Pump' },
        { id: 'd', label: 'Motor Driver' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'frr-q2',
      question: 'What is the main purpose of the relay module in this project?',
      options: [
        { id: 'a', label: 'Detect the fire' },
        { id: 'b', label: 'Move the robot' },
        { id: 'c', label: 'Turn the water pump ON and OFF' },
        { id: 'd', label: 'Detect obstacles' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'frr-q3',
      question: 'Which component sprays water to help control the fire?',
      options: [
        { id: 'a', label: 'Flame Sensor' },
        { id: 'b', label: 'Water Pump' },
        { id: 'c', label: 'Buzzer' },
        { id: 'd', label: 'LED' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'frr-q4',
      question: 'Which component helps the robot move using its motors?',
      options: [
        { id: 'a', label: 'L293D Motor Driver' },
        { id: 'b', label: 'Flame Sensor' },
        { id: 'c', label: 'Relay Module' },
        { id: 'd', label: 'Water Pump' },
      ],
      correctOptionId: 'a',
    },
    {
      id: 'frr-q5',
      question: 'What does the robot do after detecting a flame?',
      options: [
        { id: 'a', label: 'Moves toward the fire and sprays water' },
        { id: 'b', label: 'Moves away and stops' },
        { id: 'c', label: 'Turns off all components' },
        { id: 'd', label: 'Only displays a message' },
      ],
      correctOptionId: 'a',
    },
  ],
};

export const fireResponseHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'The Robot That Entered Where Rescuers Could Not',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'Mission Complete — Hidden fires controlled, rescue team protected and the site secured.',
  narration:
    'The flames were extinguished, the passage was cleared, and the trapped people were brought out. Aanya’s robot helped control the fire, allowing the crew to complete the rescue.',
  messageLines: [
    'Mission Complete — Hidden fires controlled, rescue team protected and the site secured.',
  ],
  showSceneHeading: true,
  finishCta: 'Complete Project',
};
