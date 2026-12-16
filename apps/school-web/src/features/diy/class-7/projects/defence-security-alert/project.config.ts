import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const defenceSecurityConfig: DiyProjectConfig = {
  id: 'defence-security-alert',
  classLevel: 7,
  title: 'DIY Lab — Smoke Alert System',
  emoji: '🛡️',
  subtitle: 'Arduino Uno · MQ2 Sensor · LED · Buzzer',
  completionTitle: 'Circuit Complete! Smoke Alert System Active',
  completionDescription: 'All 7 connections correct. MQ2 detects smoke → LED lights + buzzer alerts soldiers!',
  parts: CLASS_7_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🛡️',
      headline: 'Well done!',
      title: 'Your Smoke Alert System circuit is ready.',
      messageLines: [
        'The MQ2 sensor can now smell smoke in the room, and the Arduino is connected to the warning LED and buzzer.',
        'Next, we’ll write the code that decides when the smoke level is too high and triggers the light and alarm to warn soldiers in time.',
      ],
      primaryCta: "Let's Code",
    },
    blockProgramming: {
      emoji: '💨',
      headline: 'Amazing job!',
      title: 'You have successfully programmed your Smoke Alert System.',
      messageLines: [
        'Your Arduino now reads the MQ2 sensor and turns on the LED and buzzer when smoke crosses your threshold.',
        'Test it at the forward operating base game zone in the simulation!',
      ],
      primaryCta: 'Run Simulation',
    },
  },
};
