/**
 * LMS seed payload for Flood Level Monitoring System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8defence`.
 */
export const FLOOD_LEVEL_MONITORING_QUIZ_QUESTIONS = [
  {
    id: 'flm-q1',
    question: 'What is a buzzer?',
    options: [
      { id: 'a', label: 'A component that stores water' },
      { id: 'b', label: 'A component that lights up a room' },
      { id: 'c', label: 'A component that measures distance' },
      { id: 'd', label: 'A component that produces sound when it receives power' },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'flm-q2',
    question: 'Which everyday system uses a buzzer as an example?',
    options: [
      { id: 'a', label: 'Streetlight' },
      { id: 'b', label: 'Fire alarm system' },
      { id: 'c', label: 'Weather balloon' },
      { id: 'd', label: 'Doorbell camera' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'flm-q3',
    question: "Why does this project's flood warning system matter?",
    options: [
      {
        id: 'a',
        label: 'Water levels can rise quickly, and people may not notice the danger in time',
      },
      { id: 'b', label: 'LEDs need to be replaced often' },
      { id: 'c', label: 'Rivers run dry in summer' },
      { id: 'd', label: 'Buzzers stop working in rain' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'flm-q4',
    question: 'Which component acts as the main board that all other components connect to?',
    options: [
      { id: 'a', label: 'Jumper Wires' },
      { id: 'b', label: 'Arduino Uno' },
      { id: 'c', label: 'Ultrasonic Sensor' },
      { id: 'd', label: 'Buzzer' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'flm-q5',
    question: 'Which component is used to connect all the other parts to the Arduino Uno?',
    options: [
      { id: 'a', label: 'LED' },
      { id: 'b', label: 'Jumper Wires' },
      { id: 'c', label: 'Ultrasonic Sensor' },
      { id: 'd', label: 'Buzzer' },
    ],
    correctOptionId: 'b',
  },
] as const;
