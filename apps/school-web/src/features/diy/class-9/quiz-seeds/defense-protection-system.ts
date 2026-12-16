/**
 * LMS seed payload for Laser Protection System pre-assembly quiz.
 * Upload to the LMS project linked to labRoute `class9defence`.
 */
export const DEFENSE_PROTECTION_QUIZ_QUESTIONS = [
  {
    id: 'dps-q1',
    question: 'What is the main purpose of the Defence Protection System?',
    options: [
      { id: 'a', label: 'To water plants' },
      { id: 'b', label: 'To detect unauthorized entry' },
      { id: 'c', label: 'To measure temperature' },
      { id: 'd', label: 'To control traffic' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'dps-q2',
    question: 'Which component creates an invisible security line using a laser beam?',
    options: [
      { id: 'a', label: 'OLED Display' },
      { id: 'b', label: 'Buzzer' },
      { id: 'c', label: 'Laser Diode Sensor' },
      { id: 'd', label: 'Jumper Wires' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'dps-q3',
    question: 'What happens when someone blocks the laser security beam?',
    options: [
      { id: 'a', label: 'The system detects the interruption' },
      { id: 'b', label: 'The system starts watering plants' },
      { id: 'c', label: 'The Arduino turns off permanently' },
      { id: 'd', label: 'The screen breaks' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'dps-q4',
    question: 'Which component produces an alert sound when an intruder is detected?',
    options: [
      { id: 'a', label: 'Buzzer' },
      { id: 'b', label: 'RFID Card' },
      { id: 'c', label: 'Laser Diode Sensor' },
      { id: 'd', label: 'OLED Display' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'dps-q5',
    question: 'Where can similar security systems be used in real life?',
    options: [
      { id: 'a', label: 'Military facilities and museums' },
      { id: 'b', label: 'Playgrounds only' },
      { id: 'c', label: 'Kitchens only' },
      { id: 'd', label: 'Swimming pools only' },
    ],
    correctOptionId: 'a',
  },
];
