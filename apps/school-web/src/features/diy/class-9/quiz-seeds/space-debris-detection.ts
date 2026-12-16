/**
 * LMS seed payload for Space Debris Detection System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class9aerospace`.
 */
export const SPACE_DEBRIS_QUIZ_QUESTIONS = [
  {
    id: 'sdd-q1',
    question: 'What problem does the Space Debris Detection System help solve?',
    options: [
      { id: 'a', label: 'It helps plants grow faster.' },
      { id: 'b', label: 'It detects objects that may come close to satellites.' },
      { id: 'c', label: 'It cleans roads.' },
      { id: 'd', label: 'It controls classroom lights.' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'sdd-q2',
    question: 'Which component displays the distance and warning messages?',
    options: [
      { id: 'a', label: 'OLED Display' },
      { id: 'b', label: 'Buzzer' },
      { id: 'c', label: 'Jumper Wire' },
      { id: 'd', label: 'Battery' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'sdd-q3',
    question: 'What does the system detect near a satellite model?',
    options: [
      { id: 'a', label: 'Water drops' },
      { id: 'b', label: 'Space debris or nearby objects' },
      { id: 'c', label: 'Fruit colour' },
      { id: 'd', label: 'Soil moisture' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'sdd-q4',
    question: 'Which component can provide a sound alert when debris comes too close?',
    options: [
      { id: 'a', label: 'Buzzer' },
      { id: 'b', label: 'OLED Display' },
      { id: 'c', label: 'Jumper Wire' },
      { id: 'd', label: 'Switch' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'sdd-q5',
    question: 'Why is detecting space debris important?',
    options: [
      { id: 'a', label: 'It helps protect working satellites from nearby objects.' },
      { id: 'b', label: 'It makes satellites colorful.' },
      { id: 'c', label: 'It increases the size of the Earth.' },
      { id: 'd', label: 'It helps cook food in space.' },
    ],
    correctOptionId: 'a',
  },
];
