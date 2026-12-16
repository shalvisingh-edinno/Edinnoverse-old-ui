/**
 * LMS seed payload for Aircraft B-Scope Radar Display pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8aerospace`.
 */
export const AIRCRAFT_B_SCOPE_RADAR_QUIZ_QUESTIONS = [
  {
    id: 'abs-q1',
    question: 'What is a servo motor?',
    options: [
      { id: 'a', label: 'A motor that charges the battery' },
      { id: 'b', label: 'A motor that measures temperature' },
      { id: 'c', label: 'A motor that can rotate to a specific angle with high accuracy' },
      { id: 'd', label: 'A motor that only spins in one direction' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'abs-q2',
    question: 'What do servo motors help move in real aircraft?',
    options: [
      { id: 'a', label: 'The fuel tank' },
      { id: 'b', label: 'The landing lights' },
      { id: 'c', label: 'Aircraft control surfaces' },
      { id: 'd', label: 'The passenger seats' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'abs-q3',
    question: 'Which component gives a sound alert when the radar detects an object?',
    options: [
      { id: 'a', label: 'Buzzer' },
      { id: 'b', label: 'OLED Display' },
      { id: 'c', label: 'Wires' },
      { id: 'd', label: 'Servo Motor' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'abs-q4',
    question:
      "A pilot is flying through cloudy weather and can't easily see other aircraft nearby. How would this radar project help?",
    options: [
      { id: 'a', label: "It reduces the aircraft's fuel usage" },
      { id: 'b', label: 'It helps the aircraft fly faster' },
      {
        id: 'c',
        label: "It detects nearby objects and shows their position when eyesight isn't enough",
      },
      { id: 'd', label: "It controls the aircraft's temperature" },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'abs-q5',
    question: 'Who uses radar displays in real life to monitor aircraft positions?',
    options: [
      { id: 'a', label: 'Only students' },
      { id: 'b', label: 'Only doctors' },
      { id: 'c', label: 'Pilots, air traffic controllers, and defence personnel' },
      { id: 'd', label: 'Only farmers' },
    ],
    correctOptionId: 'c',
  },
] as const;
