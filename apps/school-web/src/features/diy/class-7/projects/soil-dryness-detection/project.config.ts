import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const soilDrynessDetectionConfig: DiyProjectConfig = {
  id: 'soil-dryness-detection',
  classLevel: 7,
  title: 'DIY Lab — Smart Soil Display System',
  emoji: '🌱',
  subtitle: 'Arduino Uno · Soil Sensor · LED · OLED Display',
  completionTitle: 'Circuit Complete! Soil Dryness System Active',
  completionDescription: 'All 11 connections correct. Sensor reads soil moisture → LED and OLED display update!',
  parts: CLASS_7_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🌱',
      headline: 'Excellent work, innovator!',
      title: 'You have successfully assembled the Soil Dryness Detection System.',
      messageLines: [
        'Every great invention starts with building the hardware correctly.',
        'Now that your circuit is ready, it\'s time to teach it how to think.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '💡',
      headline: 'Amazing job!',
      title: 'You have successfully programmed your Soil Dryness Detection System.',
      messageLines: [
        'Your hardware now knows exactly what to do when the soil becomes dry.',
        'Test your LED and OLED display in the smart soil simulation!',
      ],
      primaryCta: 'Launch Simulation',
    },
  },
};
