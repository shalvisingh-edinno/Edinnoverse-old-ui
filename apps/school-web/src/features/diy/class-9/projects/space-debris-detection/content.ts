import type { Class9ProjectContent } from '../class9ProjectContent';
import { SPACE_DEBRIS_QUIZ_QUESTIONS } from '../../quiz-seeds/space-debris-detection';

function storyImg(scene: 1 | 2 | 3 | 4) {
  return `/assets/problem-story/space-debris-detection/scene-${scene}.png?v=story1`;
}

export const spaceDebrisProjectContent: Class9ProjectContent = {
  labRoute: 'class9aerospace',
  story: {
    storyTitle: 'Protecting the Earth-Watch Mission',
    storySubtitle: 'Problem Story',
    problemStatementBackgroundUrl:
      '/assets/problem-story/space-debris-detection/problem-statement-v1.png?v=story1',
    scenes: [
      {
        id: 'earth-watch-satellite',
        sceneNumber: 1,
        title: 'A Satellite with an Important Mission',
        imageUrl: storyImg(1),
        narration:
          'A space agency was preparing to launch the Earth-Watch Satellite—a mission designed to monitor drought, detect forest fires and provide valuable information about changing crop conditions. The satellite’s observations would help scientists and disaster-management teams respond to environmental threats.',
      },
      {
        id: 'debris-near-orbit',
        sceneNumber: 2,
        title: 'Danger Along the Planned Orbit',
        imageUrl: storyImg(2),
        narration:
          'During the final safety review, the mission team discovered several pieces of space debris near the satellite’s planned orbit. Even a small fragment travelling at orbital speed could seriously damage the satellite and bring the important environmental mission to an early end.',
      },
      {
        id: 'early-warning-prototype',
        sceneNumber: 3,
        title: 'An Early-Warning Prototype',
        imageUrl: storyImg(3),
        narration:
          'Riya proposed developing a ground-based Space Debris Detection System prototype. The ultrasonic sensor would represent the satellite’s proximity-detection equipment by measuring the distance of approaching model debris. If an object entered the danger range, the system would display its distance and immediately activate visual and audible warnings for the mission team.',
      },
    ],
    problemStatement: {
      title: 'Problem Statement',
      body: 'Space debris near the Earth-Watch Satellite’s planned orbit could damage it and disrupt its environmental-monitoring mission. The mission team needs an early-warning prototype that detects approaching model debris and alerts them when it enters the danger range.',
      studentChallenge:
        'Build a Space Debris Detection System prototype that measures the distance of approaching debris and activates an OLED warning, LED and buzzer when it gets too close.',
      highlightTerms: [
        { term: 'Space Debris Detection System', className: 'font-bold' },
        { term: 'Arduino Uno', className: 'font-bold' },
        { term: 'ultrasonic sensor', className: 'font-bold' },
        { term: 'OLED', className: 'font-bold' },
        { term: 'LED', className: 'font-bold' },
        { term: 'buzzer', className: 'font-bold' },
      ],
    },
    startCta: 'Start Quiz',
  },
  quiz: {
    title: 'Pre-Assembly Quiz',
    greetingLine: 'Hey mission scientist!',
    missionLine:
      'Space debris could damage the Earth-Watch Satellite and interrupt its important environmental mission. Can an early-warning system detect approaching debris before it gets too close?',
    introLine: 'Let’s check your understanding before building the prototype!',
    startCta: 'Start Quiz',
    completeCta: 'Start Building! 🔧',
    completeMessage: 'Great work — you are ready to build your Space Debris Detection System.',
    questions: SPACE_DEBRIS_QUIZ_QUESTIONS,
  },
  circuit: {
    title: 'Space Debris Detection System — Circuit Assembly',
    components: ['Arduino Uno', 'Ultrasonic Sensor', 'OLED Display', 'LED', 'Buzzer', 'Jumper Wires'],
    connections: [
      { id: '1', from: 'Ultrasonic Sensor VCC Pin', to: 'Arduino 5V Pin' },
      { id: '2', from: 'Ultrasonic Sensor GND Pin', to: 'Arduino GND Pin' },
      { id: '3', from: 'Ultrasonic Sensor Trig Pin', to: 'Arduino Digital Pin 9' },
      { id: '4', from: 'Ultrasonic Sensor Echo Pin', to: 'Arduino Digital Pin 10' },
      { id: '5', from: 'OLED Display VCC Pin', to: 'Arduino 5V Pin' },
      { id: '6', from: 'OLED Display GND Pin', to: 'Arduino GND Pin' },
      { id: '7', from: 'OLED Display SDA Pin', to: 'Arduino Analog A4 Pin' },
      { id: '8', from: 'OLED Display SCL Pin', to: 'Arduino Analog A5 Pin' },
      { id: '9', from: 'LED Long Leg', to: 'Arduino Digital Pin 7' },
      { id: '10', from: 'LED Short Leg', to: 'Arduino GND Pin' },
      { id: '11', from: 'Buzzer Positive Pin', to: 'Arduino Digital Pin 6' },
      { id: '12', from: 'Buzzer GND Pin', to: 'Arduino GND Pin' },
    ],
  },
  finale: {
    happyEnding: {
      sceneNumber: 4,
      title: 'The Earth-Watch Mission Continues',
      imageUrl: storyImg(4),
      narration:
        'With the Space Debris Detection System providing an early warning, the approaching debris was identified in time and the Earth-Watch Satellite was moved to safety. The satellite continued its mission without interruption, sending valuable information about forest fires, drought and crop conditions back to Earth.',
    },
    messageLines: [
      'Outstanding work, space innovator! Your detection system warned the mission team when debris entered the danger range, helping them move the satellite to safety.',
      'You used an ultrasonic sensor, Arduino, OLED, LED and buzzer to demonstrate how early detection can protect an important space mission. Thanks to your successful decisions, the Earth-Watch Satellite can continue monitoring our planet!',
    ],
    primaryCta: 'Complete Project',
  },
};
