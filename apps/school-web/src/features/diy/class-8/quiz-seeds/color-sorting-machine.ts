/**
 * LMS seed payload for Color Sorting Machine pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8it`.
 */
export const COLOR_SORTING_MACHINE_QUIZ_QUESTIONS = [
  {
    id: 'csm-q1',
    question: 'What is a color sensor?',
    options: [
      { id: 'a', label: 'A device that measures temperature' },
      { id: 'b', label: 'A device that identifies colors by detecting reflected light' },
      { id: 'c', label: 'A device that weighs objects' },
      { id: 'd', label: 'A device that measures sound' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'csm-q2',
    question: 'Which real-world machine similarly uses colour sensors?',
    options: [
      { id: 'a', label: 'Washing machines' },
      { id: 'b', label: 'Fruit sorting machines' },
      { id: 'c', label: 'Mobile phone cameras' },
      { id: 'd', label: 'Air conditioners' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'csm-q3',
    question: 'Which component connects the Arduino Uno to the other parts in this project?',
    options: [
      { id: 'a', label: 'OLED Display' },
      { id: 'b', label: 'Jumper Wires' },
      { id: 'c', label: 'Color Sensor' },
      { id: 'd', label: 'Servo Motor' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'csm-q4',
    question:
      'A warehouse worker keeps mixing up red, blue, and green packages while sorting them by hand. How does this project solve that problem?',
    options: [
      { id: 'a', label: 'It weighs each package before shipping' },
      {
        id: 'b',
        label: 'It automatically detects the color and sorts the object into the correct position',
      },
      { id: 'c', label: 'It prints labels on the boxes' },
      { id: 'd', label: 'It packs the boxes for delivery' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'csm-q5',
    question: 'Where are color sorting machines commonly used in real life, according to the eBook?',
    options: [
      { id: 'a', label: 'Only in hospitals' },
      { id: 'b', label: 'Only in libraries' },
      {
        id: 'c',
        label: 'Warehouses, packaging industries, recycling plants, and food processing factories',
      },
      { id: 'd', label: 'Only in schools' },
    ],
    correctOptionId: 'c',
  },
] as const;
