import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const alcoholDetectionConfig: DiyProjectConfig = {
  id: 'alcohol-detection-alert',
  classLevel: 7,
  title: 'DIY Lab — Alcohol Detection System',
  emoji: '🏥',
  subtitle: 'Arduino Uno · MQ3 Gas Sensor · LED · Buzzer',
  completionTitle: 'Circuit Complete! Alcohol Detection System Active',
  completionDescription: 'All 7 connections correct. MQ3 reads alcohol → LED lights + Buzzer alerts on detection!',
  parts: CLASS_7_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🏥',
      headline: 'Great job, innovator!',
      title: 'You have successfully assembled the Alcohol Detection System.',
      messageLines: [
        'You’ve now wired a small health-tech checkpoint that can “listen” to a driver’s breath and send its reading to the Arduino.',
        'With your sensor connected to the board, and the LED and buzzer ready, this model can now warn Mr. Arora if an ambulance driver’s breath contains alcohol above a set level.',
        'Next, we’ll bring your circuit to life with code so that safe drivers keep the system quiet, and risky readings trigger a clear light and sound alert before the ambulance leaves.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '🍷',
      headline: 'Amazing job!',
      title: 'You have successfully programmed your Alcohol Detection System.',
      messageLines: [
        'Your Arduino now knows when to turn on the LED and buzzer if the MQ3 sensor detects alcohol above your threshold.',
        'Test it at the hospital ambulance bay in the simulation!',
      ],
      primaryCta: 'Run Simulation',
    },
  },
};
