import type { Class9ProjectContent } from '../class9ProjectContent';

function storyImg(scene: 1 | 2 | 3 | 4) {
  return `/assets/problem-story/defense-protection-system/scene-${scene}.png?v=story3`;
}

export const defenseProjectContent: Class9ProjectContent = {
  labRoute: 'class9defence',
  story: {
    storyTitle: 'The Fence That Failed Silently',
    storySubtitle: 'Problem Story',
    problemStatementBackgroundUrl:
      '/assets/problem-story/defense-protection-system/problem-statement-v1.png?v=story3',
    scenes: [
      {
        id: 'perimeter-too-large',
        sceneNumber: 1,
        title: 'A Perimeter Too Large to Watch Continuously',
        imageUrl: storyImg(1),
        narration:
          'The remote research station protected sensitive communication and monitoring equipment. Its long perimeter fence was checked through scheduled patrols, but the limited security team could not observe every section continuously. Any damage occurring between patrol rounds could remain unnoticed for several hours.',
      },
      {
        id: 'storm-opening',
        sceneNumber: 2,
        title: 'The Storm Creates an Unnoticed Opening',
        imageUrl: storyImg(2),
        narration:
          'A powerful night storm pushed a falling branch against the perimeter, forcing part of the fence out of position. Because no system monitored its physical alignment, the control room received no warning. The damage was discovered only during the next patrol, leaving the protected compound exposed throughout the night.',
      },
      {
        id: 'laser-alignment',
        sceneNumber: 3,
        title: 'Riya’s Laser Alignment System',
        imageUrl: storyImg(3),
        narration:
          'Riya proposed monitoring vulnerable fence sections using a laser and LDR. While the fence remained correctly positioned, the beam would reach the sensor continuously. If storm damage, impact or displacement disturbed the alignment, the Arduino would immediately activate a visible and audible warning—allowing the security team to respond without waiting for the next patrol.',
      },
    ],
    problemStatement: {
      title: 'Problem Statement',
      body: 'The remote defence research station depends on scheduled patrols to inspect its long perimeter fence. If a storm, falling object or external impact damages the fence between patrol rounds, the opening may remain unnoticed for several hours. The station requires an automatic monitoring system that can detect when a vulnerable fence section moves out of alignment and immediately warns the control team.',
      studentChallenge:
        'Build a Laser Security System using an Arduino Uno, laser diode, LDR sensor, OLED display, LED and buzzer. The laser should remain aligned with the LDR while the fence is secure. If the beam is interrupted or moves away from the sensor, the system should display a fence-damage warning on the OLED and activate the LED and buzzer.',
      highlightTerms: [
        { term: 'Laser Security System', className: 'font-bold' },
        { term: 'Arduino Uno', className: 'font-bold' },
        { term: 'laser diode', className: 'font-bold' },
        { term: 'LDR sensor', className: 'font-bold' },
        { term: 'OLED', className: 'font-bold' },
        { term: 'LED', className: 'font-bold' },
        { term: 'buzzer', className: 'font-bold' },
      ],
    },
    startCta: 'Start Quiz',
  },
  quiz: {
    title: 'Pre-Assembly Quiz',
    greetingLine: 'Hey defender!',
    missionLine:
      'A storm opened the perimeter fence and nobody knew until the next patrol. Can a laser and LDR warn the control room the moment the fence moves out of alignment?',
    introLine:
      'Before we build, let’s check how the laser diode, LDR, OLED, LED, and buzzer work together to warn the control team.',
    startCta: 'Start Quiz',
    completeCta: 'Start Building! 🔧',
    completeMessage: 'Great work — you are ready to build your Laser Security System.',
    questions: [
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
    ],
  },
  circuit: {
    title: 'Laser Protection System — Circuit Assembly',
    components: [
      'Arduino Uno',
      'Laser Diode Sensor',
      'LDR Sensor',
      'OLED Display',
      'LED',
      'Buzzer',
      'Jumper Wires',
    ],
    connections: [
      { id: '1', from: 'Laser VCC Pin', to: 'Arduino 5V Pin' },
      { id: '2', from: 'Laser GND Pin', to: 'Arduino GND Pin' },
      { id: '3', from: 'Laser Signal Pin', to: 'Arduino Digital Pin 2' },
      { id: '4', from: 'OLED VCC Pin', to: 'Arduino 5V Pin' },
      { id: '5', from: 'OLED GND Pin', to: 'Arduino GND Pin' },
      { id: '6', from: 'OLED SDA Pin', to: 'Arduino Analog A4 Pin' },
      { id: '7', from: 'OLED SCL Pin', to: 'Arduino Analog A5 Pin' },
      { id: '8', from: 'LED Long Leg', to: 'Arduino Digital Pin 7' },
      { id: '9', from: 'LED Short Leg', to: 'Arduino GND Pin' },
      { id: '10', from: 'Buzzer Positive Pin', to: 'Arduino Digital Pin 8' },
      { id: '11', from: 'Buzzer Negative Pin', to: 'Arduino GND Pin' },
      { id: '12', from: 'LDR DO Pin', to: 'Arduino Digital Pin 9' },
      { id: '13', from: 'LDR VCC Pin', to: 'Arduino 5V Pin' },
      { id: '14', from: 'LDR GND Pin', to: 'Arduino GND Pin' },
    ],
  },
  finale: {
    happyEnding: {
      sceneNumber: 4,
      title: 'The Fence Is Watched Again',
      imageUrl: storyImg(4),
      narration:
        'With the laser aimed at the LDR, the vulnerable fence section is watched all night. If a storm, impact, or displacement breaks the alignment, the OLED shows the warning and the LED and buzzer call the control team at once. The compound is no longer left exposed until the next patrol.',
    },
    messageLines: [
      'Excellent work, defender! Your Laser Security System warns the control room as soon as the fence beam is interrupted.',
      'You used an Arduino, laser diode, LDR, OLED, LED and buzzer so a damaged fence is never silent again.',
    ],
    primaryCta: 'Complete Project',
  },
};
