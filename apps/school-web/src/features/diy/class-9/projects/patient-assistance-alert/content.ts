import type { Class9ProjectContent } from '../class9ProjectContent';
import { PATIENT_ASSISTANCE_QUIZ_QUESTIONS } from '../../quiz-seeds/patient-assistance-alert';

function storyImg(name: 'scene-1' | 'scene-2' | 'scene-3' | 'scene-4' | 'problem-statement') {
  return `/assets/problem-story/patient-assistance-alert/${name}.jpg?v=story1`;
}

export const patientAssistanceProjectContent: Class9ProjectContent = {
  labRoute: 'class9health',
  story: {
    storyTitle: 'When One Touch Could Have Prevented a Fall',
    storySubtitle: 'Problem Story',
    problemStatementBackgroundUrl:
      '/assets/problem-story/patient-assistance-alert/problem-statement.jpg?v=story5',
    scenes: [
      {
        id: 'recovering-without-a-voice',
        sceneNumber: 1,
        title: 'Recovering Without a Voice',
        imageUrl: storyImg('scene-1'),
        narration:
          'Kabir was recovering after throat surgery and had been advised not to speak so his voice could heal properly. When someone was nearby, he could communicate with gestures — but from his bed, he had no simple way to call for assistance.',
      },
      {
        id: 'the-moment-help-was-needed',
        sceneNumber: 2,
        title: 'The Moment Help Was Needed',
        imageUrl: storyImg('scene-2'),
        narration:
          'One afternoon, Kabir suddenly began feeling weak and needed assistance. He tried to call someone, but his recovering voice was too faint to be heard. With no other way to send a request, he started trying to reach the doorway himself. A passing attendant noticed him just in time — otherwise, a simple need for help could have turned into a serious fall.',
      },
      {
        id: 'a-safer-way-to-ask',
        sceneNumber: 3,
        title: 'A Safer Way to Ask for Help',
        imageUrl: '/assets/problem-story/patient-assistance-alert/scene-3.jpg?v=story2',
        narration:
          'The incident showed that Kabir did not need another person watching him all the time — he needed a reliable way to ask for help whenever he chose. A bedside touch sensor could turn one simple touch into a clear visual and audible alert at the nurse station, allowing him to request assistance without speaking or leaving the bed.',
      },
    ],
    problemStatement: {
      title: 'Problem Statement',
      body: 'Patients who are temporarily unable or advised not to speak may find it difficult to call hospital staff when they need assistance. If they try to leave the bed to find help, they may put themselves at risk.',
      studentChallenge:
        'Build a Patient Assistance Alert System using an Arduino Uno, touch sensor, OLED display, LED and buzzer. When the patient touches the bedside sensor, the OLED should display “PATIENT NEEDS HELP” and the LED and buzzer should activate at the nurse station.',
      highlightTerms: [
        { term: 'Patient Assistance Alert System', className: 'font-bold' },
        { term: 'Arduino Uno', className: 'font-bold' },
        { term: 'touch sensor', className: 'font-bold' },
        { term: 'OLED display', className: 'font-bold' },
        { term: 'LED', className: 'font-bold' },
        { term: 'buzzer', className: 'font-bold' },
      ],
    },
    startCta: 'Start Quiz',
  },
  quiz: {
    title: 'Pre-Assembly Quiz',
    greetingLine: 'Hey healthcare innovator!',
    missionLine:
      'A patient’s call for help was not heard through the sealed isolation-room door. Can a touch-based alert system help the nursing team respond sooner?',
    introLine: 'Let’s check your understanding before building the system!',
    startCta: 'Start Quiz',
    completeCta: 'Start Building! 🔧',
    completeMessage: 'Great work — you are ready to build your Patient Assistance Alert System.',
    questions: PATIENT_ASSISTANCE_QUIZ_QUESTIONS,
  },
  circuit: {
    title: 'Patient Assistance Alert System — Circuit Assembly',
    components: ['Arduino Uno', 'Touch Sensor', 'OLED Display', 'LED', 'Buzzer', 'Jumper Wires'],
    connections: [
      { id: '1', from: 'Touch Sensor VCC Pin', to: 'Arduino 5V Pin' },
      { id: '2', from: 'Touch Sensor GND Pin', to: 'Arduino GND Pin' },
      { id: '3', from: 'Touch Sensor OUT Pin', to: 'Arduino Digital Pin 2' },
      { id: '4', from: 'OLED VCC Pin', to: 'Arduino 5V Pin' },
      { id: '5', from: 'OLED GND Pin', to: 'Arduino GND Pin' },
      { id: '6', from: 'OLED SDA Pin', to: 'Arduino Analog A4 Pin' },
      { id: '7', from: 'OLED SCL Pin', to: 'Arduino Analog A5 Pin' },
      { id: '8', from: 'LED Long Leg', to: 'Arduino Digital Pin 7' },
      { id: '9', from: 'LED Short Leg', to: 'Arduino GND Pin' },
      { id: '10', from: 'Buzzer Positive Pin', to: 'Arduino Digital Pin 8' },
      { id: '11', from: 'Buzzer Negative Pin', to: 'Arduino GND Pin' },
    ],
  },
  finale: {
    happyEnding: {
      sceneNumber: 4,
      title: 'Every Call Reaches the Nurse',
      imageUrl: storyImg('scene-4'),
      narration:
        'With the Patient Assistance Alert System installed beside each bed, patients could request help with one simple touch. Every alert became visible and audible at the nurse station, allowing Nurse Aditi to identify pending requests and attend each patient in order. Patients no longer needed to call out or leave their beds to seek assistance.',
    },
    messageLines: [
      'Excellent work, healthcare innovator! Your touch-based alert system helped every patient send a clear request directly to the nurse station.',
      'You used an Arduino, touch sensor, OLED, LED and buzzer to make patient communication safer and more reliable. Your project shows how simple HealthTech solutions can improve patient care.',
    ],
    primaryCta: 'Complete Project',
  },
};
