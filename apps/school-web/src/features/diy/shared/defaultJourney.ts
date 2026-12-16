import type { DiyJourneyConfig } from '../registry/types';

export function buildDefaultJourney(projectTitle: string, emoji: string): DiyJourneyConfig {
  const shortName = projectTitle.replace(/^DIY Lab —\s*/i, '').trim();
  return {
    assembly: {
      emoji,
      headline: 'Excellent work, innovator!',
      title: `You have successfully assembled the ${shortName}.`,
      messageLines: [
        'Every great invention starts with building the hardware correctly.',
        'Now that your circuit is ready, it\'s time to teach it how to think.',
      ],
      primaryCta: 'Continue to Block Programming',
    },
    blockProgramming: {
      emoji: '💡',
      headline: 'Amazing job!',
      title: `You have successfully programmed your ${shortName}.`,
      messageLines: [
        'Your hardware now knows exactly what to do when conditions change.',
        'Next, see your creation solve a real problem in the virtual world.',
      ],
      primaryCta: 'Run Simulation',
    },
  };
}
