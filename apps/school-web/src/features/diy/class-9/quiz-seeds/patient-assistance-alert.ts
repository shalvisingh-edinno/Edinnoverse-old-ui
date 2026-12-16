/**
 * LMS seed payload for Patient Assistance Alert System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class9health`.
 */
export const PATIENT_ASSISTANCE_QUIZ_QUESTIONS = [
  {
    id: 'paa-q1',
    question: 'What is the main purpose of the Patient Assistance Alert System?',
    options: [
      { id: 'a', label: 'To play music' },
      { id: 'b', label: 'To help patients request assistance' },
      { id: 'c', label: 'To water plants' },
      { id: 'd', label: 'To measure rainfall' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'paa-q2',
    question: 'Which component is used to detect a patient’s touch?',
    options: [
      { id: 'a', label: 'LDR Sensor' },
      { id: 'b', label: 'Touch Sensor' },
      { id: 'c', label: 'Flame Sensor' },
      { id: 'd', label: 'Sound Sensor' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'paa-q3',
    question: 'What happens when a patient touches the sensor?',
    options: [
      { id: 'a', label: 'An alert is activated' },
      { id: 'b', label: 'The system turns off' },
      { id: 'c', label: 'The motor starts running' },
      { id: 'd', label: 'The lights disappear' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'paa-q4',
    question: 'Which device can also detect touch like the touch sensor?',
    options: [
      { id: 'a', label: 'Smartphone screen' },
      { id: 'b', label: 'Water bottle' },
      { id: 'c', label: 'Fan' },
      { id: 'd', label: 'Torch' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'paa-q5',
    question: 'Which component displays the alert message in this project?',
    options: [
      { id: 'a', label: 'OLED Display' },
      { id: 'b', label: 'Jumper Wire' },
      { id: 'c', label: 'Battery' },
      { id: 'd', label: 'Switch' },
    ],
    correctOptionId: 'a',
  },
];
