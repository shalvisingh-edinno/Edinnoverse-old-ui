import type { DomainId } from '@edinnoverse/config';
import { getDomainLabel } from '@edinnoverse/config';

export type Class9LabRoute =
  | 'class9agritech'
  | 'class9smartinfra'
  | 'class9mobility'
  | 'class9defence'
  | 'class9aerospace'
  | 'class9it'
  | 'class9health';

export interface Class9DiyProject {
  id: string;
  labRoute: Class9LabRoute;
  wiringSessionKey: string;
  emoji: string;
  /** Must match LMS `GET …/projects` title when diyLink is null. */
  title: string;
  desc: string;
  domainId: DomainId;
  domainLabel: string;
  projectNum: number;
}

/** Class 9 DIY projects — titles match LMS project titles. */
export const CLASS_9_DIY_PROJECTS: Class9DiyProject[] = [
  {
    id: 'crop-ripeness-analyzer',
    labRoute: 'class9agritech',
    wiringSessionKey: 'class9-crop-ripeness',
    emoji: '🍅',
    title: 'Crop Ripeness Analyzer',
    desc: 'Arduino Uno · Color Sensor · OLED · LED',
    domainId: 'agritech',
    domainLabel: getDomainLabel('agritech'),
    projectNum: 1,
  },
  {
    id: 'automated-waste-segregation',
    labRoute: 'class9smartinfra',
    wiringSessionKey: 'class9-waste-segregation',
    emoji: '♻️',
    title: 'Automated Waste Segregation',
    desc: 'Arduino Uno · Soil Sensor · Ultrasonic · Servo · OLED',
    domainId: 'smart-infra',
    domainLabel: getDomainLabel('smart-infra'),
    projectNum: 2,
  },
  {
    id: 'emergency-braking-system',
    labRoute: 'class9mobility',
    wiringSessionKey: 'class9-emergency-braking',
    emoji: '🛑',
    title: 'Emergency Braking System',
    desc: 'Arduino Uno · Ultrasonic · L293D · OLED · LED · Buzzer',
    domainId: 'mobility',
    domainLabel: getDomainLabel('mobility'),
    projectNum: 3,
  },
  {
    id: 'defense-protection-system',
    labRoute: 'class9defence',
    wiringSessionKey: 'class9-defense-protection',
    emoji: '🛡️',
    title: 'Laser Protection System',
    desc: 'Arduino Uno · Laser Diode · LDR · OLED · LED · Buzzer',
    domainId: 'defence',
    domainLabel: getDomainLabel('defence'),
    projectNum: 4,
  },
  {
    id: 'space-debris-detection',
    labRoute: 'class9aerospace',
    wiringSessionKey: 'class9-space-debris',
    emoji: '🛰️',
    title: 'Space Debris Detection System',
    desc: 'Arduino Uno · Ultrasonic · OLED · LED · Buzzer',
    domainId: 'aerospace',
    domainLabel: getDomainLabel('aerospace'),
    projectNum: 5,
  },
  {
    id: 'smart-employee-login',
    labRoute: 'class9it',
    wiringSessionKey: 'class9-employee-login',
    emoji: '🪪',
    title: 'Smart Employee Login System',
    desc: 'Arduino Uno · RFID Reader · OLED · LED',
    domainId: 'it-ai',
    domainLabel: getDomainLabel('it-ai'),
    projectNum: 6,
  },
  {
    id: 'patient-assistance-alert',
    labRoute: 'class9health',
    wiringSessionKey: 'class9-patient-assistance',
    emoji: '🩺',
    title: 'Patient Assistance Alert System',
    desc: 'Arduino Uno · Touch Sensor · OLED · LED · Buzzer',
    domainId: 'health',
    domainLabel: getDomainLabel('health'),
    projectNum: 7,
  },
];

export function getClass9ProjectByLabRoute(labRoute: string): Class9DiyProject | undefined {
  return CLASS_9_DIY_PROJECTS.find((project) => project.labRoute === labRoute);
}

export function isClass9LabRoute(labRoute: string): labRoute is Class9LabRoute {
  return CLASS_9_DIY_PROJECTS.some((project) => project.labRoute === labRoute);
}

export function resolveClass9LabRouteFromLink(link: string): Class9LabRoute | undefined {
  const normalized = link.trim().toLowerCase();
  const match = CLASS_9_DIY_PROJECTS.find(
    (item) =>
      item.labRoute.toLowerCase() === normalized ||
      item.id.toLowerCase() === normalized ||
      item.title.toLowerCase() === normalized,
  );
  return match?.labRoute;
}
