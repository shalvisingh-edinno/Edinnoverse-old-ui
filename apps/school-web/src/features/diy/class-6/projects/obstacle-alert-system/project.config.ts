import type { DiyProjectConfig } from '../../../registry/types';

export const obstacleAlertConfig: DiyProjectConfig = {
  id: 'obstacle-alert-system',
  classLevel: 6,
  title: 'DIY Lab — Obstacle Alert System',
  emoji: '📏',
  subtitle: 'Arduino Uno · Ultrasonic · LED · Buzzer',
  completionTitle: 'Circuit Complete! Obstacle Alert Active',
  completionDescription: 'Ultrasonic measures distance → alerts when obstacle is close!',
  parts: [
    { id: 'partA', label: 'Assemble' },
    { id: 'partB', label: 'Block Programming' },
    { id: 'partC', label: 'Virtual Deployment Arena' },
  ],
  journey: {
    assembly: {
      emoji: '📏',
      headline: 'Excellent work, engineer!',
      title: 'You have successfully assembled the Obstacle Alert System.',
      messageLines: [
        'Your ultrasonic sensor, LED, and buzzer are wired and ready.',
        'Next, program the Arduino logic that detects obstacles.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '🚀',
      headline: 'Program complete!',
      title: 'Your Obstacle Alert logic is ready to deploy.',
      messageLines: [
        'Your code reads distance and triggers alerts when obstacles are too close.',
        'Deploy your exact circuit onto the Mars Exploration Rover!',
      ],
      primaryCta: 'Deploy to Mars Arena',
    },
  },
};
