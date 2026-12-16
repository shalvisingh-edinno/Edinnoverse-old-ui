import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';

export const automaticDustbinPreAssemblyQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine:
    'Your Automatic Dustbin will use a distance sensor and a servo motor so the lid opens by itself when someone brings a garbage bag close — clean, quick, and contactless.',
  introLine:
    "Before we start building, let's check how well you understand sensors, lid movement, and why touchless dustbins make shared spaces safer.",
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage: 'Great work — you are ready to build your Automatic Dustbin.',
};
