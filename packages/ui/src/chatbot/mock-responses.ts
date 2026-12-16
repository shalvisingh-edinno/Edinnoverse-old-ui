import type { RagQueryResponse } from './types';

const MOCK_ANSWERS: Array<{ keywords: string[]; answer: string; sources?: string[] }> = [
  {
    keywords: ['login', 'class code', 'password', 'sign in'],
    answer:
      'Students can log in with a class code from their teacher or with email. If you forgot your class code, ask your teacher or school coordinator.',
    sources: ['Edinnoverse Help — Student Login'],
  },
  {
    keywords: ['xp', 'badge', 'streak', 'leaderboard', 'gamification'],
    answer:
      'Edinnoverse rewards learning with XP, badges, streaks, and leaderboards. Complete lessons, DIY labs, and quizzes to earn more XP.',
    sources: ['Edinnoverse Help — Gamification'],
  },
  {
    keywords: ['planet', 'course', 'lms', 'chapter'],
    answer:
      'Course Planet is your main learning hub. Open a domain chapter to watch videos, read ebooks, take quizzes, and launch DIY labs.',
    sources: ['Edinnoverse Help — Course Planet'],
  },
  {
    keywords: ['dustbin', 'ultrasonic', 'servo', 'sensor', 'lid'],
    answer:
      'The Automatic Dustbin project uses an ultrasonic sensor to detect nearby objects and a servo to open the lid. Wire the sensor, servo, LED, and buzzer, then program a distance threshold in the block editor.',
    sources: ['DIY Lab — Automatic Dustbin'],
  },
  {
    keywords: ['diy', 'lab', 'arduino', 'wiring', 'circuit'],
    answer:
      'DIY Virtual Labs guide you through assembly, block programming, and a 3D simulation. Follow the green wiring hints and test your code in the simulation arena.',
    sources: ['Edinnoverse Help — DIY Virtual Lab'],
  },
  {
    keywords: ['fee', 'payment', 'upi', 'pay'],
    answer:
      'Fees and payments are managed in Portal → Fees. Card, bank transfer, and UPI are supported.',
    sources: ['Edinnoverse Help — Fees'],
  },
  {
    keywords: ['teacher', 'contact', 'message', 'inbox'],
    answer:
      'Message your teacher from Portal → Inbox. They typically reply within one school day.',
    sources: ['Edinnoverse Help — Contact'],
  },
];

function normalize(text: string): string {
  return text.toLowerCase().trim();
}

export function getMockRagResponse(question: string): RagQueryResponse {
  const q = normalize(question);

  const match = MOCK_ANSWERS.find((entry) =>
    entry.keywords.some((keyword) => q.includes(keyword)),
  );

  if (match) {
    return { answer: match.answer, sources: match.sources };
  }

  return {
    answer:
      "I'm still learning! For now I can answer guided questions from the buttons below, or try asking about login, planets, DIY labs, gamification, or fees.\n\nOnce our knowledge base is connected, I'll give richer answers to free-text questions.",
    sources: ['Edibot — offline preview'],
  };
}
