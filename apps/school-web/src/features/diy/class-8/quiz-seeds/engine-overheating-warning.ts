/**
 * LMS seed payload for Engine Overheating Warning System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8mobility`.
 */
export const ENGINE_OVERHEATING_WARNING_QUIZ_QUESTIONS = [
  {
    id: 'eow-q1',
    question: 'What is a DHT11 sensor?',
    options: [
      { id: 'a', label: 'A sensor that measures distance' },
      { id: 'b', label: 'A sensor that measures fuel level' },
      { id: 'c', label: 'A sensor that measures temperature and humidity' },
      { id: 'd', label: 'A sensor that measures sound' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'eow-q2',
    question: 'Where else are sensors like the DHT11 used?',
    options: [
      { id: 'a', label: 'Mobile phone chargers' },
      { id: 'b', label: 'Washing machines' },
      { id: 'c', label: 'Weather stations' },
      { id: 'd', label: 'Traffic signals' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'eow-q3',
    question: "Why does this project's engine warning system matter?",
    options: [
      { id: 'a', label: 'The engine gets too hot, and the driver may not notice it in time' },
      { id: 'b', label: 'The tyres go flat' },
      { id: 'c', label: 'The headlights stop working' },
      { id: 'd', label: 'The car runs out of fuel' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'eow-q4',
    question: 'What is this project designed to build?',
    options: [
      { id: 'a', label: 'To check tyre pressure' },
      { id: 'b', label: 'To play music while driving' },
      { id: 'c', label: "To measure the car's speed" },
      { id: 'd', label: 'To show engine temperature and warn when it gets too hot' },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'eow-q5',
    question: 'Where are similar engine temperature monitoring systems used?',
    options: [
      { id: 'a', label: 'In cars, trucks, buses, and industrial vehicles' },
      { id: 'b', label: 'Only in airplanes' },
      { id: 'c', label: 'Only in bicycles' },
      { id: 'd', label: 'Only in boats' },
    ],
    correctOptionId: 'a',
  },
] as const;
