import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_6_DEFAULT_PARTS } from '../../shared/defaultParts';

export const autoHeadlightConfig: DiyProjectConfig = {
  id: 'auto-headlight-system',
  classLevel: 6,
  title: 'DIY Lab — Automatic Car Headlight',
  emoji: '🚗',
  subtitle: 'Arduino Uno · LDR Sensor · LED',
  completionTitle: 'Circuit Complete! Auto Headlight Active',
  completionDescription: 'LDR senses darkness → headlights turn on automatically!',
  parts: CLASS_6_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🚗',
      headline: 'Excellent work, innovator!',
      title: 'You have successfully assembled the Automatic Car Headlight circuit.',
      messageLines: [
        'Your LDR sensor and headlight LED are wired to the Arduino.',
        'Next, program the logic that reads light and switches the headlight ON in the dark.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '💡',
      headline: 'Program complete!',
      title: 'Your auto headlight logic is ready to deploy.',
      messageLines: [
        'Your code reads the LDR on A0, prints lightValue to Serial, and turns the headlight ON when lightValue > 500.',
        "Test Kabir's night drive in the simulation — see the headlights respond to darkness!",
      ],
      primaryCta: 'Launch Simulation',
    },
  },
};
