import type { DiyProjectConfig } from '../../../registry/types';

export const displayParkingDistanceConfig: DiyProjectConfig = {
  id: 'display-parking-distance',
  classLevel: 7,
  title: 'DIY Lab — Display Parking Distance',
  emoji: '🅿️',
  subtitle: 'Arduino Uno · Ultrasonic · OLED · RGB LEDs · Buzzer',
  completionTitle: 'Circuit Complete! Parking Assistant Active',
  completionDescription:
    'Ultrasonic reading → OLED distance display + green/blue/red LEDs + buzzer warning.',
  parts: [
    { id: 'partA', label: 'Assemble' },
    { id: 'partB', label: 'Block Programming' },
    { id: 'partC', label: 'Simulation' },
  ],
  journey: {
    assembly: {
      emoji: '🅿️',
      headline: 'Great job, innovator!',
      title: 'Parking Circuit Assembled',
      messageLines: [
        'Your circuit now works like a mini parking assistant that measures distance, lights up the right LED, beeps the buzzer, and shows the gap on the OLED so drivers know when to stop.',
      ],
      primaryCta: "Let's Code",
    },
    blockProgramming: {
      emoji: '💻',
      headline: 'Fantastic work, innovator!',
      title: 'Parking Distance Program Complete',
      messageLines: [
        'You’ve turned Mr. Mehta’s risky parking area into a smarter space where an ultrasonic sensor, LEDs, buzzer, and OLED now guide drivers safely.',
        'Your Display Parking Distance system shows how Mobility and Automotive Tech can make everyday parking easier and prevent small accidents before they happen.',
      ],
      primaryCta: 'Run Simulation',
    },
  },
};
