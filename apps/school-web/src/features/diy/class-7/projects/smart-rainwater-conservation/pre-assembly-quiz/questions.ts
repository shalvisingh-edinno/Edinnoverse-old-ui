/**
 * LMS seed payload for Smart Rainwater Conservation System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class7agritech`.
 */
export const SMART_RAINWATER_QUIZ_QUESTIONS = [
  {
    id: 'rw-q1',
    question: 'Why is a rain sensor used in this project?',
    options: [
      { id: 'a', label: 'To measure temperature' },
      { id: 'b', label: 'To detect raindrops on its surface' },
      { id: 'c', label: 'To produce electricity' },
      { id: 'd', label: 'To increase water pressure' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'rw-q2',
    question: 'What is the main role of the servo motor in this project?',
    options: [
      { id: 'a', label: 'To detect rain' },
      { id: 'b', label: 'To store rainwater' },
      { id: 'c', label: 'To move the protective cover automatically' },
      { id: 'd', label: 'To measure the water level' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'rw-q3',
    question: 'Which component acts as the brain of the Smart Rainwater Conservation System?',
    options: [
      { id: 'a', label: 'Rain Sensor' },
      { id: 'b', label: 'Servo Motor' },
      { id: 'c', label: 'Arduino Uno' },
      { id: 'd', label: 'Jumper Wires' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'rw-q4',
    question: 'Why are jumper wires needed in this project?',
    options: [
      { id: 'a', label: 'To make sounds' },
      { id: 'b', label: 'To connect the electronic components' },
      { id: 'c', label: 'To collect rainwater' },
      { id: 'd', label: 'To cool the Arduino' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'rw-q5',
    question: 'What is the biggest benefit of using this smart rainwater conservation system?',
    options: [
      { id: 'a', label: 'It changes the weather.' },
      { id: 'b', label: 'It helps protect collected rainwater automatically.' },
      { id: 'c', label: 'It makes plants grow instantly.' },
      { id: 'd', label: 'It charges the battery using rain.' },
    ],
    correctOptionId: 'b',
  },
] as const;
