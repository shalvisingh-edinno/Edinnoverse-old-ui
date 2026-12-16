/**
 * LMS seed payload for Smart Employee Check-In System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class9it`.
 */
export const EMPLOYEE_LOGIN_QUIZ_QUESTIONS = [
  {
    id: 'sel-q1',
    question: 'Which component is used to identify an employee using a card?',
    options: [
      { id: 'a', label: 'OLED Display' },
      { id: 'b', label: 'RFID Reader and Tags' },
      { id: 'c', label: 'Jumper Wires' },
      { id: 'd', label: 'LED' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'sel-q2',
    question: 'What does the OLED display show in this project?',
    options: [
      { id: 'a', label: 'Motor speed' },
      { id: 'b', label: 'Room temperature' },
      { id: 'c', label: 'Employee fingerprints' },
      { id: 'd', label: 'Login and logout messages' },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'sel-q3',
    question: 'Which board controls the components in the project?',
    options: [
      { id: 'a', label: 'Arduino Uno' },
      { id: 'b', label: 'RFID Card' },
      { id: 'c', label: 'OLED Display' },
      { id: 'd', label: 'LED' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'sel-q4',
    question: 'What happens when an employee scans a valid RFID card?',
    options: [
      { id: 'a', label: 'The login or logout status is displayed' },
      { id: 'b', label: 'The OLED is disconnected' },
      { id: 'c', label: 'The RFID card is erased' },
      { id: 'd', label: 'The Arduino turns off' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'sel-q5',
    question: 'What are jumper wires mainly used for in this project?',
    options: [
      { id: 'a', label: 'Reading RFID cards' },
      { id: 'b', label: 'Connecting components' },
      { id: 'c', label: 'Displaying messages' },
      { id: 'd', label: 'Storing employee information' },
    ],
    correctOptionId: 'b',
  },
];
