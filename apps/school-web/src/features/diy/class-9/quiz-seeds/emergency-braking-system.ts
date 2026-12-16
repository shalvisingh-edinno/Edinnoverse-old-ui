/**
 * LMS seed payload for Emergency Braking System pre-assembly quiz.
 * Upload to the LMS project linked to labRoute `class9mobility`.
 */
export const EMERGENCY_BRAKING_QUIZ_QUESTIONS = [
  {
    id: 'ebs-q1',
    question: 'Which sensor helps the robot car detect obstacles?',
    options: [
      { id: 'a', label: 'Soil Moisture Sensor' },
      { id: 'b', label: 'Ultrasonic Sensor' },
      { id: 'c', label: 'Color Sensor' },
      { id: 'd', label: 'Touch Sensor' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'ebs-q2',
    question: 'What does an ultrasonic sensor measure?',
    options: [
      { id: 'a', label: 'Light' },
      { id: 'b', label: 'Temperature' },
      { id: 'c', label: 'Distance' },
      { id: 'd', label: 'Colour' },
    ],
    correctOptionId: 'c',
  },
  {
    id: 'ebs-q3',
    question: 'How does an ultrasonic sensor detect an object?',
    options: [
      { id: 'a', label: 'By using sound waves' },
      { id: 'b', label: 'By using water' },
      { id: 'c', label: 'By using light only' },
      { id: 'd', label: 'By using heat' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'ebs-q4',
    question: 'Which animal uses sound waves to find objects, just like an ultrasonic sensor?',
    options: [
      { id: 'a', label: 'Dog' },
      { id: 'b', label: 'Bat' },
      { id: 'c', label: 'Cow' },
      { id: 'd', label: 'Rabbit' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'ebs-q5',
    question: 'What happens when the robot car detects an obstacle at a dangerous distance?',
    options: [
      { id: 'a', label: 'The car moves faster' },
      { id: 'b', label: 'The car changes colour' },
      { id: 'c', label: 'The system stops the motor and alerts the driver' },
      { id: 'd', label: 'The sensor turns off' },
    ],
    correctOptionId: 'c',
  },
] as const;
