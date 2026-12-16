/**
 * LMS seed payload for Smart Drainage Monitoring System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8smartinfra`.
 */
export const SMART_DRAINAGE_MONITORING_QUIZ_QUESTIONS = [
  {
    id: 'sdm-q1',
    question: 'What is a rain sensor?',
    options: [
      { id: 'a', label: 'A device that detects the presence of rain or water droplets' },
      { id: 'b', label: 'A device that measures wind speed' },
      { id: 'c', label: 'A device that measures temperature' },
      { id: 'd', label: 'A device that stores rainwater' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'sdm-q2',
    question: 'Which everyday device uses a rain sensor as an example?',
    options: [
      { id: 'a', label: 'Streetlights' },
      { id: 'b', label: 'Automatic car wipers' },
      { id: 'c', label: 'Air conditioners' },
      { id: 'd', label: 'Mobile phone cameras' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'sdm-q3',
    question: 'Why does the city need a smart drainage monitoring system?',
    options: [
      { id: 'a', label: 'Drains run out of water in summer' },
      { id: 'b', label: 'Drains make too much noise' },
      { id: 'c', label: 'Drains need to be painted' },
      {
        id: 'd',
        label:
          'Water collects in drains during heavy rain, and people may not notice the danger in time',
      },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'sdm-q4',
    question: 'What is this project designed to do?',
    options: [
      { id: 'a', label: 'To generate electricity' },
      { id: 'b', label: 'To clean the drainage channel' },
      { id: 'c', label: 'To pump water out of the drain' },
      {
        id: 'd',
        label: 'To check rainfall and water levels and warn people before overflow',
      },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'sdm-q5',
    question: 'Where are smart drainage monitoring systems used?',
    options: [
      { id: 'a', label: 'Only in deserts' },
      { id: 'b', label: 'In cities, highways, tunnels, and flood-prone areas' },
      { id: 'c', label: 'Only in airplanes' },
      { id: 'd', label: 'Only in swimming pools' },
    ],
    correctOptionId: 'b',
  },
] as const;
