import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_6_DEFAULT_PARTS } from '../../shared/defaultParts';

export const tempMonitorConfig: DiyProjectConfig = {
  id: 'temperature-monitor',
  classLevel: 6,
  title: 'DIY Lab — Patient Room Temperature Monitoring System',
  emoji: '🌡',
  subtitle: 'Arduino Uno · DHT11 · LCD · Buzzer',
  completionTitle: 'Circuit Complete! Temperature Monitor Active',
  completionDescription: 'DHT11 reads temperature → LCD displays reading → buzzer alerts when too hot!',
  parts: CLASS_6_DEFAULT_PARTS,
  journey: {
    assembly: {
      emoji: '🌡',
      headline: 'Excellent work, engineer!',
      title: 'You have successfully assembled the Patient Room Temperature System.',
      messageLines: [
        'Your DHT11 sensor, LCD, and buzzer are wired to the Arduino.',
        'Next, program the logic that watches the ward temperature and warns the nurse.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '🏥',
      headline: 'Program complete!',
      title: 'Your ward temperature monitor logic is ready to deploy.',
      messageLines: [
        'Your DHT11 reads the room temperature — the LCD shows it live and the buzzer sounds when it gets too hot.',
        'Test your system in the City Care Hospital Ward 3 simulation!',
      ],
      primaryCta: 'Launch Simulation',
    },
  },
};
