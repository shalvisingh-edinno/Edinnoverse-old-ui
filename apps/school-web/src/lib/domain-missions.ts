import type { DomainId } from '@edinnoverse/config';

export interface MissionComponent {
  name: string;
  emoji: string;
}

export interface DomainMission {
  id: string;
  index: number;
  title: string;
  description: string;
  badge: 'NON-PROGRAMMABLE' | 'PROGRAMMABLE' | 'SIMULATION';
  classLevel: string;
  componentsLabel: string;
  componentKit: MissionComponent[];
  wiringSubtitle: string;
  labRoute?: string;
}

const total = (missions: Omit<DomainMission, 'index'>[]): DomainMission[] =>
  missions.map((mission, index) => ({ ...mission, index: index + 1 }));

const AEROSPACE_MISSIONS = total([
  {
    id: 'aero-tilt-alert',
    title: 'Spacecraft Tilt Alert',
    description: 'Build a tilt detection alarm for a spacecraft model. The tilt sensor triggers the LED and buzzer when the ship tilts too far.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'Tilt + LED + Buzzer',
    componentKit: [
      { name: 'Tilt Sensor', emoji: '📐' },
      { name: 'LED', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Tilt + LED + Buzzer',
  },
  {
    id: 'aero-launch-countdown',
    title: 'Launch Countdown System',
    description: 'Wire a 7-segment display, LED, buzzer, and servo motor for a realistic spacecraft launch countdown sequence.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 7',
    componentsLabel: '7-Segment + LED + Buzzer + Servo',
    componentKit: [
      { name: '7-Segment', emoji: '🔢' },
      { name: 'LED', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
      { name: 'Servo', emoji: '⚙️' },
    ],
    wiringSubtitle: 'Launch countdown circuit',
    labRoute: 'class7aerospace',
  },
  {
    id: 'aero-cabin-air',
    title: 'Cabin Air Quality Monitor',
    description: 'Monitor spacecraft cabin air using gas and temperature sensors with visual LED status indicators.',
    badge: 'PROGRAMMABLE',
    classLevel: 'Class 7',
    componentsLabel: 'Gas Sensor + DHT11 + LED',
    componentKit: [
      { name: 'Gas Sensor', emoji: '🌫️' },
      { name: 'DHT11', emoji: '🌡️' },
      { name: 'LED', emoji: '💡' },
    ],
    wiringSubtitle: 'Cabin air monitoring',
  },
]);

const AGRITECH_MISSIONS = total([
  {
    id: 'agri-soil-dry',
    title: 'Soil Dryness Detection',
    description: 'Detect dry soil with a moisture sensor and trigger LED and buzzer alerts for smart irrigation.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'Moisture Sensor + LED + Buzzer',
    componentKit: [
      { name: 'Moisture Sensor', emoji: '🌱' },
      { name: 'LED', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Soil moisture alert',
    labRoute: 'diylab',
  },
  {
    id: 'agri-rainwater',
    title: 'Smart Rainwater Conservation System',
    description:
      'Detect rain with a rain sensor and open a servo-driven harvesting gate so clean water is stored for the fields automatically.',
    badge: 'PROGRAMMABLE',
    classLevel: 'Class 7',
    componentsLabel: 'Rain Sensor + Servo + Arduino Uno',
    componentKit: [
      { name: 'Rain Sensor', emoji: '🌧️' },
      { name: 'Servo Motor', emoji: '⚙️' },
      { name: 'Arduino Uno', emoji: '🔌' },
    ],
    wiringSubtitle: 'Smart rainwater gate',
    labRoute: 'class7agritech',
  },
]);

const SMART_INFRA_MISSIONS = total([
  {
    id: 'infra-motion-light',
    title: 'Motion Detection Light',
    description: 'Automatically illuminate spaces when PIR motion is detected — ideal for smart building automation.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'PIR Sensor + LED',
    componentKit: [
      { name: 'PIR Sensor', emoji: '👁️' },
      { name: 'LED', emoji: '💡' },
    ],
    wiringSubtitle: 'PIR + LED',
    labRoute: 'diylab2',
  },
  {
    id: 'infra-visitor-counter',
    title: 'Smart Visitor Counter',
    description: 'Count building visitors with IR sensors and display totals on an LCD for facility management.',
    badge: 'PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'IR Sensor + LCD',
    componentKit: [
      { name: 'IR Sensor', emoji: '📡' },
      { name: 'LCD', emoji: '📟' },
    ],
    wiringSubtitle: 'Visitor counting',
    labRoute: 'diylab6',
  },
]);

const MOBILITY_MISSIONS = total([
  {
    id: 'mob-headlight',
    title: 'Auto Headlight System',
    description: 'Use an LDR sensor to automatically activate headlights when ambient light drops, like a real vehicle.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'LDR + LED',
    componentKit: [
      { name: 'LDR Sensor', emoji: '☀️' },
      { name: 'LED', emoji: '💡' },
    ],
    wiringSubtitle: 'LDR headlight',
    labRoute: 'diylab3',
  },
  {
    id: 'mob-obstacle',
    title: 'Obstacle Alert System',
    description: 'Measure distance with ultrasonic sensors and alert drivers when obstacles are too close.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'Ultrasonic + LED + Buzzer',
    componentKit: [
      { name: 'Ultrasonic', emoji: '📡' },
      { name: 'LED', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Obstacle detection',
    labRoute: 'diylab5',
  },
]);

const DEFENCE_MISSIONS = total([
  {
    id: 'def-intrusion',
    title: 'Intrusion Alert System',
    description: 'Secure perimeters with IR sensors that trigger LED and buzzer alarms when movement is detected.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'PIR Sensor + LED + Buzzer',
    componentKit: [
      { name: 'PIR Sensor', emoji: '📡' },
      { name: 'LED', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Intrusion alert',
    labRoute: 'diylab4',
  },
  {
    id: 'def-perimeter',
    title: 'Perimeter Defence Grid',
    description: 'Build a multi-sensor defence circuit for tactical surveillance and emergency response training.',
    badge: 'PROGRAMMABLE',
    classLevel: 'Class 7',
    componentsLabel: 'IR + Ultrasonic + Buzzer',
    componentKit: [
      { name: 'IR Sensor', emoji: '📡' },
      { name: 'Ultrasonic', emoji: '📶' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Defence circuit',
    labRoute: 'class7defence',
  },
]);

const IT_AI_MISSIONS = total([
  {
    id: 'it-data-logger',
    title: 'Sensor Data Logger',
    description: 'Capture sensor readings and display processed values on LCD for intelligent data pipelines.',
    badge: 'PROGRAMMABLE',
    classLevel: 'Class 7',
    componentsLabel: 'DHT11 + LCD + LED',
    componentKit: [
      { name: 'DHT11', emoji: '🌡️' },
      { name: 'LCD', emoji: '📟' },
      { name: 'LED', emoji: '💡' },
    ],
    wiringSubtitle: 'Data logging circuit',
    labRoute: 'class7it',
  },
  {
    id: 'it-neural-demo',
    title: 'AI Signal Classifier',
    description: 'Prototype an intelligent automation demo that classifies sensor signals and triggers outputs.',
    badge: 'SIMULATION',
    classLevel: 'Class 7',
    componentsLabel: 'Multi-Sensor + LED Array',
    componentKit: [
      { name: 'Sensors', emoji: '📡' },
      { name: 'LED Array', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'AI signal routing',
  },
]);

const HEALTH_MISSIONS = total([
  {
    id: 'health-temp',
    title: 'Patient Room Temperature Monitoring System',
    description: 'Monitor patient temperature with DHT11, show readings on an LCD 16x2 I2C display, and alert caregivers with a buzzer when fever is detected.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 6',
    componentsLabel: 'DHT11 + LCD 16x2 I2C Display + Buzzer',
    componentKit: [
      { name: 'DHT11', emoji: '🌡️' },
      { name: 'LCD 16x2 I2C Display', emoji: '📟' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Vital monitoring',
    labRoute: 'diylab7',
  },
  {
    id: 'health-alcohol',
    title: 'Alcohol Detection Alert',
    description: 'Detect alcohol levels with MQ3 gas sensor and trigger safety alerts in clinical environments.',
    badge: 'NON-PROGRAMMABLE',
    classLevel: 'Class 7',
    componentsLabel: 'MQ3 + LED + Buzzer',
    componentKit: [
      { name: 'MQ3 Sensor', emoji: '🍷' },
      { name: 'LED', emoji: '💡' },
      { name: 'Buzzer', emoji: '🔔' },
    ],
    wiringSubtitle: 'Safety alert circuit',
    labRoute: 'diylab8',
  },
]);

export const DOMAIN_MISSIONS: Record<DomainId, DomainMission[]> = {
  aerospace: AEROSPACE_MISSIONS,
  agritech: AGRITECH_MISSIONS,
  'smart-infra': SMART_INFRA_MISSIONS,
  mobility: MOBILITY_MISSIONS,
  defence: DEFENCE_MISSIONS,
  'it-ai': IT_AI_MISSIONS,
  health: HEALTH_MISSIONS,
};

export function getDomainMissions(domainId: DomainId) {
  return DOMAIN_MISSIONS[domainId];
}
