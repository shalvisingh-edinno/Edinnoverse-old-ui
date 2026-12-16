import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/food-delivery-robot/scene-1.jpg',
  scene2: '/assets/problem-story/food-delivery-robot/scene-2.jpg',
  scene3: '/assets/problem-story/food-delivery-robot/scene-3.jpg',
  problemStatement: '/assets/problem-story/food-delivery-robot/problem-statement.jpg',
  happyEnding: '/assets/problem-story/food-delivery-robot/happy-ending.jpg',
} as const;

export const foodDeliveryRobotStory: DiyProblemStoryConfig = {
  storyTitle: 'Meals for the Exhibition Teams',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'busy-hotel-mealtime',
      sceneNumber: 1,
      title: 'A Busy Exhibition Day',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'Isha was helping organise her school’s science exhibition. Students like Aarav needed to remain at their project tables to explain their work, so volunteers helped bring them their meals.',
    },
    {
      id: 'human-errors',
      sceneNumber: 2,
      title: 'Aarav’s Meal Is Ready, but Waiting',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'Aarav’s Veg Pizza was ready, but the volunteers were busy with other duties. Isha noticed that carrying meals repeatedly across the hall had become difficult, leaving prepared orders waiting at the counter.',
    },
    {
      id: 'manager-proposes-robot',
      sceneNumber: 3,
      title: 'Isha Proposes a Delivery Circuit',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Isha proposed a Food Delivery Robot that would carry prepared meals around a continuous marked circuit and display the delivery details. Volunteers would load packages as it passed the counter, and students would collect their matching orders before returning to their presentations.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: 'During the school exhibition, students need to remain at their project tables while volunteers manage several duties. Repeatedly carrying meals from the collection counter adds to the volunteers’ workload, and prepared orders can remain waiting.\n\nA food-carrying robot is needed to follow a closed marked route between the counter and exhibition tables while displaying the assigned delivery details. Volunteers would remain responsible for checking, loading and collecting each meal.',
    studentChallenge:
      'Create a Food Delivery Robot that carries a prepared meal along a continuous marked loop and displays the assigned table, recipient and order details, helping volunteers transport food while students remain at their exhibition tables.',
    highlightTerms: [
      { term: 'Food Delivery Robot', className: 'font-bold' },
      { term: 'two IR sensors', className: 'font-bold' },
      { term: '2WD chassis', className: 'font-bold' },
      { term: 'L293D motor driver', className: 'font-bold' },
      { term: 'OLED', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const foodDeliveryRobotQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'The hotel needs your help!',
  missionLine:
    'During peak hours, room-service orders are sometimes delayed or taken towards the wrong room. Your mission is to develop a Food Delivery Robot that can follow a marked route and display the correct delivery information.',
  introLine:
    'Before assembling the robot, let us check how well you understand the project and its components. Are you ready for the pre-assembly quiz?',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Food Delivery Robot.',
};

export const foodDeliveryRobotHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'Meals Reach the Exhibition Teams',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'The robot transported the food packages along the exhibition route while students collected their meals and continued presenting. The pantry keeper prepared each dispatch and helped resolve packages that needed another trip.',
  narration:
    'The robot transported the food packages along the exhibition route while students collected their meals and continued presenting. The pantry keeper prepared each dispatch and helped resolve packages that needed another trip.',
  messageLines: [
    'You used automatic line following to transport several orders together.',
    'Your package choices and pickup timing helped the meals reach their intended students.',
  ],
  finishCta: 'Continue',
};
