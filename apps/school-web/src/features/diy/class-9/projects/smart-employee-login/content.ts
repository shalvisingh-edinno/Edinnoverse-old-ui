import type { Class9ProjectContent } from '../class9ProjectContent';
import { EMPLOYEE_LOGIN_QUIZ_QUESTIONS } from '../../quiz-seeds/smart-employee-login';

function storyImg(name: 'scene-1' | 'scene-2' | 'scene-3' | 'scene-4' | 'problem-statement-v1') {
  return `/assets/problem-story/smart-employee-login/${name}.jpg?v=story1`;
}

export const employeeLoginProjectContent: Class9ProjectContent = {
  labRoute: 'class9it',
  story: {
    storyTitle: 'The Unrecorded Entry',
    storySubtitle: 'Problem Story',
    problemStatementBackgroundUrl:
      '/assets/problem-story/smart-employee-login/problem-statement-v1.jpg?v=story2',
    scenes: [
      {
        id: 'confidential-ai-project',
        sceneNumber: 1,
        title: 'A Confidential AI Project',
        imageUrl: storyImg('scene-1'),
        narration:
          'An AI research company was developing confidential technology that could help predict floods and other natural disasters. Only registered employees were permitted to enter the research laboratory, but the company depended on a manual entry logbook to record who entered and left the restricted area.',
      },
      {
        id: 'untraceable-breach',
        sceneNumber: 2,
        title: 'The Untraceable Data Breach',
        imageUrl: storyImg('scene-2'),
        narration:
          'One morning, Meera received a security alert reporting that confidential project files had been opened and copied after working hours. She immediately checked the manual entry logbook, but incomplete details and unclear signatures made it impossible to identify who had entered the laboratory. The incident revealed a serious weakness in the company’s entry-recording process.',
      },
      {
        id: 'traceable-login',
        sceneNumber: 3,
        title: 'Creating a Traceable Login System',
        imageUrl: storyImg('scene-3'),
        narration:
          'To prevent another untraceable entry, Meera proposed a Smart Employee Login System. Every employee would scan a registered RFID card before entering the laboratory. The system would verify the card, display the access status and create a clear login record, improving accountability and helping protect the company’s confidential AI research.',
      },
    ],
    problemStatement: {
      title: 'Problem Statement',
      body: 'Confidential AI project data was accessed without authorisation, but incomplete entries in the manual entry logbook made it impossible to identify who had entered the restricted laboratory.',
      studentChallenge:
        'Build a Smart Employee Login System that verifies RFID cards, displays the access status and records authorised employee logins.',
      highlightTerms: [
        { term: 'Smart Employee Login System', className: 'font-bold' },
        { term: 'RFID', className: 'font-bold' },
        { term: 'OLED', className: 'font-bold' },
        { term: 'LED', className: 'font-bold' },
      ],
    },
    startCta: 'Start Quiz',
  },
  quiz: {
    title: 'Pre-Assembly Quiz: Smart Employee Check-In System',
    greetingLine: 'Hey technology innovator!',
    missionLine:
      'An incomplete manual entry log made the security breach difficult to trace. Can an RFID-based login system create a safer and more reliable entry process?',
    introLine: 'Let’s check your understanding before building the system!',
    startCta: 'Start Quiz',
    completeCta: 'Start Building! 🔧',
    completeMessage: 'Great work — you are ready to build your Smart Employee Login System.',
    questions: EMPLOYEE_LOGIN_QUIZ_QUESTIONS,
  },
  circuit: {
    title: 'Smart Employee Login System — Circuit Assembly',
    components: ['Arduino Uno', 'RFID Reader', 'RFID Cards and Tags', 'OLED Display', 'LED', 'Jumper Wires'],
    connections: [
      { id: '1', from: 'RFID Reader SDA Pin', to: 'Arduino Digital Pin 10' },
      { id: '2', from: 'RFID Reader SCK Pin', to: 'Arduino Digital Pin 13' },
      { id: '3', from: 'RFID Reader MOSI Pin', to: 'Arduino Digital Pin 11' },
      { id: '4', from: 'RFID Reader MISO Pin', to: 'Arduino Digital Pin 12' },
      { id: '5', from: 'RFID Reader RST Pin', to: 'Arduino Digital Pin 9' },
      { id: '6', from: 'RFID Reader 3.3V Pin', to: 'Arduino 3.3V Pin' },
      { id: '7', from: 'RFID Reader GND Pin', to: 'Arduino GND Pin' },
      { id: '8', from: 'OLED Display VCC Pin', to: 'Arduino 5V Pin' },
      { id: '9', from: 'OLED Display GND Pin', to: 'Arduino GND Pin' },
      { id: '10', from: 'OLED Display SDA Pin', to: 'Arduino Analog A4 Pin' },
      { id: '11', from: 'OLED Display SCL Pin', to: 'Arduino Analog A5 Pin' },
      { id: '12', from: 'LED Long Leg', to: 'Arduino Digital Pin 7' },
      { id: '13', from: 'LED Short Leg', to: 'Arduino GND Pin' },
    ],
  },
  finale: {
    happyEnding: {
      sceneNumber: 4,
      title: 'Every Entry Is Traceable',
      imageUrl: storyImg('scene-4'),
      narration:
        'With the Smart Employee Login System in place, employees consistently recorded their entry and exit by scanning their RFID cards. The completed digital records gave Meera a clearer and more traceable view of laboratory activity, improving accountability and helping the company protect its confidential AI research.',
    },
    messageLines: [
      'Excellent work, technology innovator! Your RFID system successfully recorded employee login and logout events and created a clear entry record for the laboratory.',
      'You used an Arduino, RFID reader, OLED and LED to improve accountability and replace an unreliable manual process with a smarter digital solution!',
    ],
    primaryCta: 'Complete Project',
  },
};
