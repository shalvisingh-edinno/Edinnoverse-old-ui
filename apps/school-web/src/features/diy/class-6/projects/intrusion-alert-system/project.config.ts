import type { DiyProjectConfig } from '../../../registry/types';

export const intrusionAlertConfig: DiyProjectConfig = {
  id: 'intrusion-alert-system',
  classLevel: 6,
  title: 'DIY Lab — Intrusion Alert System',
  emoji: '🚨',
  subtitle: 'Arduino Uno · PIR · LED · Buzzer',
  completionTitle: 'Circuit Complete! Intrusion Alert Active',
  completionDescription: 'PIR detects intruder → LED and buzzer alert!',
  parts: [
    { id: 'partA', label: 'Assemble' },
    { id: 'partB', label: 'Block Programming' },
    { id: 'partC', label: 'Simulation' },
  ],
  journey: {
    assembly: {
      emoji: '🚨',
      headline: 'Excellent work, engineer!',
      title: 'You have successfully assembled the Intrusion Alert System.',
      messageLines: [
        'Your PIR sensor, LED, and buzzer are wired to the Arduino.',
        'Next, program the logic that detects motion and triggers the alarm.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '🚨',
      headline: 'Program complete!',
      title: 'Your intrusion alert logic is ready to deploy.',
      messageLines: [
        'Your PIR sensor reads motion in the corridor — LED and buzzer turn ON instantly when an intruder is detected.',
        'Test your Intrusion Alert System in the bank corridor simulation!',
      ],
      primaryCta: 'Launch Simulation',
    },
  },
};
