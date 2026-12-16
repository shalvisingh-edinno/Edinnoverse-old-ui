/**
 * LMS seed payload for Rainwater Tank Monitoring System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8agritech`.
 */
export const RAINWATER_TANK_MONITORING_QUIZ_QUESTIONS = [
  {
    id: 'rtm-q1',
    question: 'What is an ultrasonic sensor?',
    options: [
      { id: 'a', label: 'A sensor that measures distance using sound waves' },
      { id: 'b', label: 'A sensor that measures light intensity' },
      { id: 'c', label: 'A sensor that measures water quality' },
      { id: 'd', label: 'A sensor that measures temperature' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'rtm-q2',
    question: 'How does an ultrasonic sensor determine how far an object is?',
    options: [
      { id: 'a', label: 'By sending a sound signal and waiting for it to bounce back' },
      { id: 'b', label: 'By tasting the water' },
      { id: 'c', label: 'By using a camera to see the water' },
      { id: 'd', label: 'By weighing the water' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'rtm-q3',
    question: 'Why do rainwater tanks need a smart monitoring system?',
    options: [
      { id: 'a', label: 'Because tanks need electricity to hold water' },
      {
        id: 'b',
        label:
          'Because tanks are often underground or closed, making it hard to check the water level manually',
      },
      { id: 'c', label: 'Because tanks make too much noise' },
      { id: 'd', label: 'Because tanks need to be painted regularly' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'rtm-q4',
    question: 'Why is an OLED display used in this project?',
    options: [
      { id: 'a', label: 'To play music' },
      { id: 'b', label: 'To charge the Arduino' },
      { id: 'c', label: 'To store rainwater' },
      { id: 'd', label: 'To show the water level information' },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'rtm-q5',
    question: 'Where are rainwater harvesting systems used?',
    options: [
      { id: 'a', label: 'Only in space stations' },
      { id: 'b', label: 'In homes, schools, apartments, farms, and commercial buildings' },
      { id: 'c', label: 'Only in hospitals' },
      { id: 'd', label: 'Only in cars' },
    ],
    correctOptionId: 'b',
  },
] as const;
