/**
 * LMS seed payload for Smart Drip Level Monitoring System pre-assembly quiz.
 * Questions are served by GET /lms/quizzes/by-lms-project — upload these to the
 * LMS project linked to labRoute `class8health`.
 */
export const SMART_DRIP_LEVEL_MONITORING_QUIZ_QUESTIONS = [
  {
    id: 'sdl-q1',
    question: 'What is an OLED display module?',
    options: [
      { id: 'a', label: 'A device that measures distance' },
      { id: 'b', label: 'A device that produces sound alerts' },
      { id: 'c', label: 'A device that pumps liquid' },
      { id: 'd', label: 'A small screen that shows text, numbers, and messages clearly' },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'sdl-q2',
    question: 'Which everyday device is given as an example of using an OLED display?',
    options: [
      { id: 'a', label: 'Ceiling fans' },
      { id: 'b', label: 'Refrigerators' },
      { id: 'c', label: 'Washing machines' },
      { id: 'd', label: 'Smartwatches' },
    ],
    correctOptionId: 'd',
  },
  {
    id: 'sdl-q3',
    question: 'Which component sounds an alert when the liquid level drops?',
    options: [
      { id: 'a', label: 'Buzzer' },
      { id: 'b', label: 'Jumper Wires' },
      { id: 'c', label: 'Arduino Uno' },
      { id: 'd', label: 'OLED Display' },
    ],
    correctOptionId: 'a',
  },
  {
    id: 'sdl-q4',
    question:
      "A nurse is caring for many patients and can't continuously watch every IV bottle. How does this project help in that situation?",
    options: [
      { id: 'a', label: "It measures the patient's temperature" },
      {
        id: 'b',
        label: 'It monitors the liquid level and alerts staff before the bottle runs empty',
      },
      { id: 'c', label: 'It calls the doctor automatically' },
      { id: 'd', label: 'It refills the IV bottle automatically' },
    ],
    correctOptionId: 'b',
  },
  {
    id: 'sdl-q5',
    question: 'Where can this type of drip monitoring system be used in real life?',
    options: [
      { id: 'a', label: 'Only in restaurants' },
      { id: 'b', label: 'Only in gyms' },
      { id: 'c', label: 'Only in schools' },
      {
        id: 'd',
        label: 'Hospitals, clinics, emergency care units, and home healthcare setups',
      },
    ],
    correctOptionId: 'd',
  },
] as const;
