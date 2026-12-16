/**
 * LMS seed payload for Automated Waste Segregation pre-assembly quiz.
 * Upload to the LMS project linked to labRoute `class9smartinfra`.
 */
export const AUTOMATED_WASTE_SEGREGATION_QUIZ_QUESTIONS = [
  {
    id: 'aws-q1',
    question: 'Which sensor detects whether waste is wet or dry?',
    options: [
      { id: 'a', label: 'Ultrasonic Sensor' },
      { id: 'b', label: 'Soil Moisture Sensor' },
      { id: 'c', label: 'Color Sensor' },
      { id: 'd', label: 'Touch Sensor' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'aws-q2',
    question: 'What does an ultrasonic sensor help detect?',
    options: [
      { id: 'a', label: 'Color of waste' },
      { id: 'b', label: 'Moisture in waste' },
      { id: 'c', label: 'Distance or presence of an object' },
      { id: 'd', label: 'Temperature of waste' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'aws-q3',
    question: 'Which component moves waste towards the correct dustbin?',
    options: [
      { id: 'a', label: 'OLED Display' },
      { id: 'b', label: 'Jumper Wires' },
      { id: 'c', label: 'Servo Motor' },
      { id: 'd', label: 'Soil Sensor' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'aws-q4',
    question: 'Which animal uses sound waves to find objects, just like an ultrasonic sensor?',
    options: [
      { id: 'a', label: 'Bat' },
      { id: 'b', label: 'Cow' },
      { id: 'c', label: 'Elephant' },
      { id: 'd', label: 'Rabbit' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'aws-q5',
    question: 'What is the main purpose of the Automated Waste Segregation project?',
    options: [
      { id: 'a', label: 'To grow plants' },
      { id: 'b', label: 'To separate wet and dry waste automatically' },
      { id: 'c', label: 'To measure air quality' },
      { id: 'd', label: 'To detect fruit colors' },
    ],
    correctOptionId: 'b',
  },
] as const;
