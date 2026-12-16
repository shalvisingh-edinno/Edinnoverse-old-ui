import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const secureAccessConfig: DiyProjectConfig = {
  id: 'secure-access-it',
  classLevel: 7,
  title: 'DIY Lab — Password Authentication System',
  emoji: '💻',
  subtitle: 'Arduino Uno · 4×4 Keypad · LCD I2C · Password check',
  completionTitle: 'Circuit Complete! Access System Active',
  completionDescription:
    'All wiring connections correct. Keypad entry → LCD shows Access Granted or Access Denied!',
  parts: CLASS_7_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '💻',
      headline: 'Excellent work, innovator!',
      title: 'You have successfully assembled the Password Authentication System.',
      messageLines: [
        'Every secure system starts with the right hardware connections.',
        'Now teach your Arduino how to check passwords and respond with clear access signals.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '🔐',
      headline: 'Amazing job!',
      title: 'You have successfully programmed your Password Authentication System.',
      messageLines: [
        'Your system now knows how to grant or deny access based on the entered code.',
        'Test it at the Control Room door in the simulation!',
      ],
      primaryCta: 'Run Simulation',
    },
  },
};
