import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';

export const displayParkingDistancePreAssemblyQuiz: DiyPreAssemblyQuizConfig = {
  title: 'Pre-Assembly Quiz',
  greetingLine: 'Hey innovator!',
  missionLine:
    'Your Display Parking Distance project will act like a mini parking assistant, measuring how far the car is from an obstacle and guiding the driver with lights, sound, and a clear distance display.',
  introLine:
    "Before you start building, let's quickly check how well you understand why smart distance sensing matters.",
  startCta: 'Start Quiz',
  completeCta: 'Start Building! 🔧',
  completeMessage:
    'Great job, innovator! Your circuit now works like a mini parking assistant that measures distance, lights up the right LED, beeps the buzzer, and shows the gap on the OLED so drivers know when to stop.',
  questions: [
    {
      id: 'oled-purpose',
      question: 'Why does the parking system show the distance on the OLED display?',
      options: [
        { id: 'a', label: 'To decorate the vehicle dashboard' },
        { id: 'b', label: 'To help the driver know how far the obstacle is' },
        { id: 'c', label: 'To increase the vehicle speed' },
        { id: 'd', label: 'To charge the Arduino' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'small-distance-action',
      question: 'What is the safest action when the OLED shows a very small distance value?',
      options: [
        { id: 'a', label: 'Move the vehicle closer' },
        { id: 'b', label: 'Ignore the reading' },
        { id: 'c', label: 'Stop or slow down the vehicle carefully' },
        { id: 'd', label: 'Turn OFF the sensor' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'audible-warning',
      question: 'Which component gives an audible warning when the vehicle gets too close to an object?',
      options: [
        { id: 'a', label: 'OLED Display' },
        { id: 'b', label: 'Ultrasonic Sensor' },
        { id: 'c', label: 'Buzzer' },
        { id: 'd', label: 'Jumper Wire' },
      ],
      correctOptionId: 'c',
    },
    {
      id: 'why-leds',
      question: 'Why are different LEDs used in this project?',
      options: [
        { id: 'a', label: 'To make the circuit colorful' },
        { id: 'b', label: 'To show different parking safety levels' },
        { id: 'c', label: 'To increase sensor range' },
        { id: 'd', label: 'To measure vehicle speed' },
      ],
      correctOptionId: 'b',
    },
    {
      id: 'sensor-blocked',
      question: 'If the ultrasonic sensor is blocked or disconnected, what is most likely to happen?',
      options: [
        { id: 'a', label: 'Distance readings may become incorrect' },
        { id: 'b', label: 'OLED brightness will increase' },
        { id: 'c', label: 'Vehicle speed will decrease' },
        { id: 'd', label: 'LEDs will change color automatically' },
      ],
      correctOptionId: 'a',
    },
  ],
};
