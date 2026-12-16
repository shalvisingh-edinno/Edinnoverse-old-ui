import type { ChatbotTree } from '@edinnoverse/ui/chatbot';

export const DUSTBIN_TREE: ChatbotTree = {
  dustbin_root: {
    bot: "Hi! I'm here to help with the Automatic Dustbin DIY lab 🗑️ What do you need?",
    options: [
      { label: '🔌 Wiring help', next: 'dustbin_wiring' },
      { label: '💻 Block programming', next: 'dustbin_code' },
      { label: '🎮 Simulation tips', next: 'dustbin_sim' },
      { label: '🧩 How it works', next: 'dustbin_concept' },
      { label: '🌐 Edinnoverse help', next: 'platform' },
    ],
  },
  dustbin_wiring: {
    bot: 'Connect the ultrasonic sensor (TRIG & ECHO), servo signal pin, LED, and buzzer to your Arduino Uno. Match each wire colour to the lab diagram — green lines mean correct connections.',
    options: [
      { label: 'Sensor not detecting?', next: 'dustbin_sensor' },
      { label: '⬅ Back', next: 'dustbin_root' },
    ],
  },
  dustbin_sensor: {
    bot: 'Check that TRIG and ECHO are on the correct digital pins, and that the sensor faces outward from the lid. Objects should be within about 15 cm to trigger.',
    options: [{ label: '⬅ Back', next: 'dustbin_wiring' }],
  },
  dustbin_code: {
    bot: 'Your program should read distance from the ultrasonic sensor. When something is close, rotate the servo to open the lid and turn on the LED and buzzer.',
    options: [
      { label: 'Threshold distance?', next: 'dustbin_threshold' },
      { label: '⬅ Back', next: 'dustbin_root' },
    ],
  },
  dustbin_threshold: {
    bot: 'A common threshold is 10–15 cm. If the lid opens too easily, increase the distance value in your blocks.',
    options: [{ label: '⬅ Back', next: 'dustbin_code' }],
  },
  dustbin_sim: {
    bot: 'In the Lotus Residency simulation, walk your character near the dustbin with waste. The lid should open, the LED glow, and the buzzer sound when your program runs correctly.',
    options: [{ label: '⬅ Back', next: 'dustbin_root' }],
  },
  dustbin_concept: {
    bot: 'An automatic dustbin uses a proximity sensor to detect a hand or bag, then a servo motor lifts the lid — no touching a dirty surface!',
    options: [{ label: '⬅ Back', next: 'dustbin_root' }],
  },
  platform: {
    bot: 'Switching to general Edinnoverse help. What would you like to know?',
    options: [
      { label: '🎓 Course Planets', next: 'planets' },
      { label: '🧑‍🎓 Student Login', next: 'login' },
      { label: '⬅ Back to dustbin', next: 'dustbin_root' },
    ],
  },
  planets: {
    bot: 'Edinnoverse has 7 core sections: Course Planet, Coding Arena, DIY Virtual Lab, Collaborations, My Own Space, Events, and Career Hub.',
    options: [{ label: '⬅ Back', next: 'platform' }],
  },
  login: {
    bot: 'Students log in with a class code shared by their teacher, or directly via email if independent.',
    options: [{ label: '⬅ Back', next: 'platform' }],
  },
};

export const DUSTBIN_START_NODE = 'dustbin_root';
