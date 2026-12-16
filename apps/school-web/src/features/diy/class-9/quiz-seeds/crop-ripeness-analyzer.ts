/**
 * LMS seed payload for Crop Ripeness Analyzer pre-assembly quiz.
 * Upload to the LMS project linked to labRoute `class9agritech`.
 */
export const CROP_RIPENESS_ANALYZER_QUIZ_QUESTIONS = [
  {
    id: 'cra-q1',
    question: 'Which component detects the colour of a fruit?',
    options: [
      { id: 'a', label: 'LED' },
      { id: 'b', label: 'Color Sensor' },
      { id: 'c', label: 'Jumper Wires' },
      { id: 'd', label: 'Arduino USB Cable' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'cra-q2',
    question: 'What does the Arduino Uno do in this project?',
    options: [
      { id: 'a', label: 'It controls the project.' },
      { id: 'b', label: 'It detects fruit colour by itself.' },
      { id: 'c', label: 'It connects wires only.' },
      { id: 'd', label: 'It grows crops.' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'cra-q3',
    question: 'Which component shows the crop status as text or a message?',
    options: [
      { id: 'a', label: 'Color Sensor' },
      { id: 'b', label: 'LED' },
      { id: 'c', label: 'OLED Display' },
      { id: 'd', label: 'Jumper Wires' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'cra-q4',
    question: 'Which everyday object uses a display similar to an OLED display?',
    options: [
      { id: 'a', label: 'Spoon' },
      { id: 'b', label: 'Smartwatch' },
      { id: 'c', label: 'Pencil' },
      { id: 'd', label: 'Water bottle' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'cra-q5',
    question: 'What is the main purpose of the Crop Ripeness Analyzer?',
    options: [
      { id: 'a', label: 'To water crops automatically' },
      { id: 'b', label: 'To count farmers' },
      { id: 'c', label: 'To check crop colour and help identify ripeness' },
      { id: 'd', label: 'To plant seeds' },
    ],
    correctOptionId: 'c',
  },
] as const;
