import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_6_DEFAULT_PARTS } from '../../shared/defaultParts';

export const visitorCounterConfig: DiyProjectConfig = {
  id: 'visitor-counter',
  classLevel: 6,
  title: 'DIY Lab — Automatic Visitor Counting System',
  emoji: '🚶',
  subtitle: 'Arduino Uno · IR Sensor · LED · LCD',
  completionTitle: 'Circuit Complete! Visitor Counter Active',
  completionDescription: 'IR counts visitors → LCD displays total!',
  parts: CLASS_6_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🚶',
      headline: 'Excellent work, engineer!',
      title: 'You have successfully assembled the Automatic Visitor Counter System.',
      messageLines: [
        'Your IR sensor, LCD, and LED are wired to the Arduino.',
        'Next, program the logic that counts each visitor automatically.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '📺',
      headline: 'Program complete!',
      title: 'Your visitor counter logic is ready to deploy.',
      messageLines: [
        'Your IR sensor detects each person at the entrance — the LCD shows the real count instantly.',
        'Test your system at the Museum of Wonders entrance simulation!',
      ],
      primaryCta: 'Launch Simulation',
    },
  },
};
