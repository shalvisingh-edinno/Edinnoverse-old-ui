import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const automaticDustbinConfig: DiyProjectConfig = {
  id: 'automatic-dustbin',
  classLevel: 7,
  title: 'DIY Lab — Automatic Dustbin',
  emoji: '🗑️',
  subtitle: 'Arduino Uno · Ultrasonic Sensor · Servo · LED · Buzzer',
  completionTitle: 'Circuit Complete! Smart Dustbin Active',
  completionDescription: 'All 11 connections correct. Ultrasonic detects object → servo opens lid, LED & buzzer alert!',
  parts: CLASS_7_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🗑️',
      headline: 'Nice work!',
      title: 'Your Automatic Dustbin circuit is ready.',
      messageLines: [
        'The sensor can now detect a nearby hand or bag, and the servo can move the lid.',
        'You’ve also wired the LED and buzzer, so the dustbin can signal clearly when it opens.',
        'Let’s move to coding and teach this dustbin exactly when to open and close.',
      ],
      primaryCta: "Let's Code",
    },
    blockProgramming: {
      emoji: '💻',
      headline: 'Amazing job!',
      title: 'You have successfully programmed your Automatic Dustbin.',
      messageLines: [
        'Your Arduino now reads the ultrasonic sensor and opens the lid with LED and buzzer when someone brings waste close.',
        'Test it in the Lotus Residency basement simulation!',
      ],
      primaryCta: 'Run Simulation',
    },
  },
};
