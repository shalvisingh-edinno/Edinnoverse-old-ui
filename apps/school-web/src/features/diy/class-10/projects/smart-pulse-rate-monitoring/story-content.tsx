import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { DiyHappyEndingConfig } from '@/features/diy/shared/happy-ending/types';

const SCENE_IMAGES = {
  scene1: '/assets/problem-story/smart-pulse-rate-monitoring/scene-1.jpg',
  scene2: '/assets/problem-story/smart-pulse-rate-monitoring/scene-2.jpg',
  scene3: '/assets/problem-story/smart-pulse-rate-monitoring/scene-3.jpg',
  problemStatement: '/assets/problem-story/smart-pulse-rate-monitoring/problem-statement.jpg',
  happyEnding: '/assets/problem-story/smart-pulse-rate-monitoring/happy-ending.jpg',
} as const;

export const smartPulseRateStory: DiyProblemStoryConfig = {
  storyTitle: 'The Recovery Walk That Needed Better Monitoring',
  storySubtitle: 'Problem Story',
  problemStatementBackgroundUrl: SCENE_IMAGES.problemStatement,
  scenes: [
    {
      id: 'walking-towards-recovery',
      sceneNumber: 1,
      title: 'Walking Towards Recovery',
      imageUrl: SCENE_IMAGES.scene1,
      narration:
        'The community wellness centre organised guided walking sessions for people who wanted to rebuild their strength after illness. Meera supervised the sessions and manually recorded the number of laps completed by every participant.',
    },
    {
      id: 'exhausted-participant',
      sceneNumber: 2,
      title: 'An Exhausted Participant Needs Attention',
      imageUrl: SCENE_IMAGES.scene2,
      narration:
        'Managing several participants made it difficult for Meera to maintain accurate lap records and conduct pulse checks at suitable intervals. When Ravi became unusually exhausted after completing several rounds, the walking session had to be stopped so that his condition could be checked.',
    },
    {
      id: 'monitoring-station',
      sceneNumber: 3,
      title: 'A Monitoring Station for Safer Sessions',
      imageUrl: SCENE_IMAGES.scene3,
      narration:
        'Meera proposed developing a Smart Pulse Rate Monitoring System that could automatically count completed laps and provide a fingertip pulse check at the track-side monitoring station. The system would help the instructor maintain clear activity records and identify when a participant required rest or further attention.',
    },
  ],
  problemStatement: {
    title: 'Problem Statement',
    body: "At a community wellness centre, participants rebuilding their stamina complete guided walking sessions around a circular track. Manually recording every participant's laps while conducting regular pulse checks can be difficult, particularly during group sessions. Since a fingertip pulse sensor requires the participant to stop and place a finger on it, a system is needed that can count laps automatically and provide pulse checks at planned intervals. It should display the lap count and pulse reading and alert the instructor when the reading exceeds the configured limit.",
    studentChallenge:
      'Build a Smart Pulse Rate Monitoring System that uses an IR sensor to count every completed lap. After a predefined number of laps, the participant should stop at the monitoring station and place a finger on the pulse sensor. The OLED should display the lap count and pulse reading, while the LED and buzzer should activate if the measured pulse exceeds the configured limit.',
    highlightTerms: [
      { term: 'Smart Pulse Rate Monitoring System', className: 'font-bold' },
      { term: 'IR sensor', className: 'font-bold' },
      { term: 'pulse sensor', className: 'font-bold' },
      { term: 'OLED', className: 'font-bold' },
      { term: 'LED and buzzer', className: 'font-bold' },
    ],
  },
  startCta: 'Start Quiz',
};

export const smartPulseRateQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'The community wellness centre needs your help!',
  missionLine:
    "Meera can count laps manually, but monitoring every participant's walking progress and pulse during a group session is difficult. Your mission is to create a system that counts each completed lap and checks the participant's pulse when they stop at the monitoring station.",
  introLine:
    'Before assembling the project, let us see how well you understand its components and purpose.',
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Smart Pulse Rate Monitoring System.',
};

export const smartPulseRateHappyEnding: DiyHappyEndingConfig = {
  sceneNumber: 4,
  title: 'Every Participant Attended To',
  imageUrl: SCENE_IMAGES.happyEnding,
  caption:
    'Meera recorded the participants’ walking progress and pulse checks. Those who could continue completed their planned walks, while an alert prompted her to end one participant’s activity and provide attention.',
  narration:
    'Meera recorded the participants’ walking progress and pulse checks. Those who could continue completed their planned walks, while an alert prompted her to end one participant’s activity and provide attention.',
  messageLines: [
    'You completed every required pulse check and helped Meera attend to the participants.',
    'An alert did not mean a failed mission. Recognising it and ending the walk appropriately was part of completing the task.',
  ],
  finishCta: 'Continue',
};
