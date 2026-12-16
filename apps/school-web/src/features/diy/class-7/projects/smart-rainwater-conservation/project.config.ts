import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const smartRainwaterConfig: DiyProjectConfig = {
  id: 'smart-rainwater-conservation',
  classLevel: 7,
  title: 'DIY Lab — Smart Rainwater Conservation System',
  emoji: '🌧️',
  subtitle: 'Arduino Uno · Rain Sensor · Servo Motor',
  completionTitle: 'Circuit Complete! Smart Harvesting Gate Ready',
  completionDescription:
    'All 6 connections correct. Rain sensor reads rainfall → servo opens the storage inlet gate automatically!',
  parts: CLASS_7_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🌧️',
      headline: 'Great job, innovator!',
      title: 'You have successfully assembled the Smart Rainwater Conservation System.',
      messageLines: [
        'You’ve wired a rain sensor and a servo so Mr. Deshmukh’s shed can react the moment the first drops fall.',
        'With power, ground, the analog rain reading on A0, and the servo signal on pin 8, your harvesting gate is ready to open and close on its own.',
        'Next, we’ll program the Arduino so rain opens the inlet for clean water — and dry weather closes it again.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '💧',
      headline: 'Amazing job!',
      title: 'You have successfully programmed your Smart Rainwater Conservation System.',
      messageLines: [
        'Your Arduino now opens the gate when rain is detected and closes it when the shower stops.',
        'Test it on Mr. Deshmukh’s farm in the simulation!',
      ],
      primaryCta: 'Run Simulation',
    },
  },
};
