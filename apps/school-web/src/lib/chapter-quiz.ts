export interface ChapterQuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  section?: string;
}

/** Assessment time limit (5 minutes). */
export const CHAPTER_QUIZ_DURATION_SECONDS = 300;

export const CHAPTER_QUIZ_DURATION_MINUTES = CHAPTER_QUIZ_DURATION_SECONDS / 60;

const DEFAULT_CHAPTER_QUIZ_QUESTIONS: ChapterQuizQuestion[] = [
  {
    question: 'Which sensor is commonly used to measure soil moisture in Agri-Tech projects?',
    options: ['Ultrasonic sensor', 'Moisture sensor', 'LDR sensor', 'Gas sensor'],
    correctAnswer: 1,
    explanation:
      'Moisture sensors are specifically designed to measure the water content in soil, making them ideal for agricultural applications.',
  },
  {
    question: 'What is the main benefit of calibrating a sensor?',
    options: ['Make it look better', 'Reduce battery usage', 'Improve accuracy of readings', 'Change its color'],
    correctAnswer: 2,
    explanation:
      'Calibration ensures that sensor readings are accurate and reliable, which is crucial for making informed decisions based on sensor data.',
  },
  {
    question: 'Motion sensors in security systems are mainly used to...',
    options: ['Play music', 'Detect movement', 'Measure temperature', 'Control lights only'],
    correctAnswer: 1,
    explanation:
      'Motion sensors in security systems are primarily used to detect unauthorized movement and trigger appropriate security responses.',
  },
  {
    question: 'What is the typical range of a standard PIR motion sensor?',
    options: ['1-2 meters', '5-8 meters', '15-20 meters', '50+ meters'],
    correctAnswer: 1,
    explanation:
      'Standard PIR (Passive Infrared) motion sensors typically have a detection range of 5-8 meters, making them suitable for room-level security.',
  },
  {
    question: 'Which factor affects sensor accuracy the most?',
    options: ['Sensor color', 'Environmental conditions', 'Brand name', 'Package design'],
    correctAnswer: 1,
    explanation:
      'Environmental conditions such as temperature, humidity, and electromagnetic interference can significantly impact sensor accuracy.',
  },
];

/** Grade 6 — Chapter 8: Arduino Programming and Sensor Integration */
const CHAPTER_8_QUIZ_QUESTIONS: ChapterQuizQuestion[] = [
  {
    section: 'Section 1: Multiple Choice Questions',
    question: 'What is Arduino Uno?',
    options: [
      'A computer game',
      'A small electronic board that controls projects',
      'A type of battery',
      'A sensor',
    ],
    correctAnswer: 1,
    explanation: 'Arduino Uno is a small microcontroller board used as the brain of electronic projects.',
  },
  {
    question: 'What is embedded coding?',
    options: [
      'Drawing pictures on a computer',
      'Writing instructions for smart devices and machines',
      'Playing games on Arduino',
      'Connecting wires',
    ],
    correctAnswer: 1,
    explanation: 'Embedded coding means writing programs that run on microcontrollers inside smart devices.',
  },
  {
    question: 'What are sensors used for?',
    options: [
      'To decorate circuits',
      'To store electricity',
      'To detect changes in the surroundings and send information',
      'To charge batteries',
    ],
    correctAnswer: 2,
    explanation: 'Sensors detect environmental changes such as light, motion, temperature, or moisture.',
  },
  {
    question: 'Which of the following is an example of a digital signal?',
    options: [
      'Temperature changing throughout the day',
      'Volume knob of a TV',
      'Light switch ON and OFF',
      'Soil moisture value',
    ],
    correctAnswer: 2,
    explanation: 'Digital signals have only two states — ON or OFF — like a light switch.',
  },
  {
    question: 'Which tool is used to write and upload programs to Arduino Uno?',
    options: ['Paint', 'Arduino IDE', 'Calculator', 'Browser'],
    correctAnswer: 1,
    explanation: 'Arduino IDE is the software used to write, compile, and upload code to Arduino boards.',
  },
  {
    section: 'Section 2: True or False',
    question: 'Arduino Uno acts like the brain of an electronic project and can control devices such as LEDs and motors.',
    options: ['True', 'False'],
    correctAnswer: 0,
    explanation: 'Arduino Uno processes code and sends signals to control output devices like LEDs and motors.',
  },
  {
    question: 'Sensors help Arduino understand changes in the surrounding environment.',
    options: ['True', 'False'],
    correctAnswer: 0,
    explanation: 'Sensors provide input data so Arduino can respond to real-world conditions.',
  },
  {
    question: 'A digital signal can have many values between 0 and 1023.',
    options: ['True', 'False'],
    correctAnswer: 1,
    explanation:
      'Digital signals have only two states (HIGH/LOW). Values between 0 and 1023 come from analog readings.',
  },
  {
    question: 'Arduino IDE is used to write and upload programs to an Arduino Uno board.',
    options: ['True', 'False'],
    correctAnswer: 0,
    explanation: 'Arduino IDE is the official development environment for Arduino programming.',
  },
  {
    question: 'An LED is an input device used to detect temperature.',
    options: ['True', 'False'],
    correctAnswer: 1,
    explanation: 'An LED is an output device that emits light; temperature is measured by sensors like thermistors.',
  },
];

/** Only Chapter 8 assessment content is available in the LMS right now. */
export const AVAILABLE_CHAPTER_ASSESSMENT_ID = 8;

const CHAPTER_QUIZ_BY_ID: Record<number, ChapterQuizQuestion[]> = {
  [AVAILABLE_CHAPTER_ASSESSMENT_ID]: CHAPTER_8_QUIZ_QUESTIONS,
};

export function isChapterAssessmentAvailable(chapterId: number): boolean {
  return chapterId === AVAILABLE_CHAPTER_ASSESSMENT_ID;
}

export function getChapterQuizQuestions(chapterId: number): ChapterQuizQuestion[] {
  if (!isChapterAssessmentAvailable(chapterId)) return [];
  return CHAPTER_QUIZ_BY_ID[chapterId] ?? [];
}

export function getChapterQuizQuestionCount(chapterId: number): number {
  return getChapterQuizQuestions(chapterId).length;
}

/** @deprecated Use getChapterQuizQuestionCount(chapterId) for per-chapter counts */
export const CHAPTER_QUIZ_QUESTION_COUNT = DEFAULT_CHAPTER_QUIZ_QUESTIONS.length;
