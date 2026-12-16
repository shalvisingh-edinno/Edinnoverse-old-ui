import type { DiyProjectConfig } from '../../../registry/types';

export const soilDrynessConfig: DiyProjectConfig = {
  id: 'soil-dryness-indicator',
  classLevel: 6,
  title: 'DIY Lab — Soil Dryness Detection System',
  emoji: '🌱',
  subtitle: 'Arduino Uno · Soil Moisture Sensor · LED',
  completionTitle: 'Circuit Complete! Soil Indicator Active',
  completionDescription: 'All connections correct. Sensor reads moisture → LED alerts when soil is dry!',
  parts: [
    { id: 'partA', label: 'Assemble' },
    { id: 'partB', label: 'Block Programming' },
    { id: 'partC', label: 'Virtual Deployment Arena' },
  ],
  journey: {
    assembly: {
      emoji: '🌱',
      headline: 'Excellent work, innovator!',
      title: 'You have successfully assembled the Soil Dryness Detection System.',
      messageLines: [
        'Your soil moisture sensor and LED are wired to the Arduino.',
        'Next, program the logic that reads moisture and alerts when soil is dry.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '💡',
      headline: 'Program complete!',
      title: 'Your soil dryness logic is ready to deploy.',
      messageLines: [
        'Your code reads the sensor on A0 and turns on the LED when moisture drops below the threshold.',
        'Deploy your indicator on the football ground in the Virtual Deployment Arena!',
      ],
      primaryCta: 'Launch Simulation',
    },
  },
};
