import type { ChatbotTree, ChatbotTreeConfig } from './types';

export const PLATFORM_TREE: ChatbotTree = {
  root: {
    bot: "Hi, I'm Edibot 👋 I can help with Edinnoverse. What would you like to know?",
    options: [
      { label: '🎓 Course Planets', next: 'planets' },
      { label: '🧑‍🎓 Student Login', next: 'login' },
      { label: '🎮 Gamification', next: 'gamification' },
      { label: '💰 Fees & Payments', next: 'fees' },
      { label: '📧 Contact Teacher', next: 'teacher' },
    ],
  },
  planets: {
    bot: 'Edinnoverse has 7 core sections: Course Planet, Coding Arena, DIY Virtual Lab, Collaborations, My Own Space, Events, and Career Hub.',
    options: [
      { label: 'Tell me more', next: 'planets_detail' },
      { label: '⬅ Back', next: 'root' },
    ],
  },
  planets_detail: {
    bot: 'Each planet is an industry-themed domain. Students explore STEM topics, earn XP, and connect classroom learning to real careers.',
    options: [{ label: '⬅ Back', next: 'planets' }],
  },
  login: {
    bot: 'Students log in with a class code shared by their teacher, or directly via email if independent.',
    options: [
      { label: 'I forgot my class code', next: 'classcode' },
      { label: '⬅ Back', next: 'root' },
    ],
  },
  classcode: {
    bot: 'Ask your teacher or class coordinator for the class code. You can also contact support.',
    options: [{ label: '⬅ Back', next: 'login' }],
  },
  gamification: {
    bot: 'Edinnoverse uses XP, badges, streaks, and leaderboards to motivate learners across all planets.',
    options: [{ label: '⬅ Back', next: 'root' }],
  },
  fees: {
    bot: 'Payments are handled through Portal → Fees. We accept card, bank transfer, and UPI.',
    options: [{ label: '⬅ Back', next: 'root' }],
  },
  teacher: {
    bot: 'Message your teacher through Portal → Inbox. They usually reply within one school day.',
    options: [{ label: '⬅ Back', next: 'root' }],
  },
};

export const PLATFORM_START_NODE = 'root';

export const DEFAULT_TREE_CONFIG: ChatbotTreeConfig = {
  tree: PLATFORM_TREE,
  startNode: PLATFORM_START_NODE,
  subtitle: 'Ask about Edinnoverse',
};

export function resolvePlatformTree(_pathname: string): ChatbotTreeConfig {
  return DEFAULT_TREE_CONFIG;
}
