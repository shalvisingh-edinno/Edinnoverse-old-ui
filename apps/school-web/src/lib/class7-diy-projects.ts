import type { DomainId } from '@edinnoverse/config';
import { getDomainLabel } from '@edinnoverse/config';

export type Class7LabRoute =
  | 'class7agritech'
  | 'class7smartinfra'
  | 'class7mobility'
  | 'class7defence'
  | 'class7aerospace'
  | 'class7it'
  | 'class7alcohol';

export interface Class7DiyProject {
  id: string;
  labRoute: Class7LabRoute;
  wiringSessionKey: string;
  emoji: string;
  title: string;
  desc: string;
  domainId: DomainId;
  domainLabel: string;
  projectNum: number;
}

/** Class 7 DIY projects — dashboard cards + isolated lab theme routing. */
export const CLASS_7_DIY_PROJECTS: Class7DiyProject[] = [
  {
    id: 'smart-rainwater-conservation',
    labRoute: 'class7agritech',
    wiringSessionKey: 'class7-smart-rainwater',
    emoji: '🌧️',
    title: 'Smart Rainwater Conservation System',
    desc: 'Rain Sensor · Servo Motor · Arduino Uno',
    domainId: 'agritech',
    domainLabel: getDomainLabel('agritech'),
    projectNum: 1,
  },
  {
    id: 'automatic-dustbin',
    labRoute: 'class7smartinfra',
    wiringSessionKey: 'class7-smart-infra',
    emoji: '🔌',
    title: 'Automatic Dustbin',
    desc: 'Ultrasonic Sensor · Servo · LED · Buzzer',
    domainId: 'smart-infra',
    domainLabel: getDomainLabel('smart-infra'),
    projectNum: 2,
  },
  {
    id: 'display-parking-distance',
    labRoute: 'class7mobility',
    wiringSessionKey: 'class7-mobility',
    emoji: '🅿️',
    title: 'Display Parking Distance',
    desc: 'Ultrasonic Sensor · OLED · LEDs · Buzzer',
    domainId: 'mobility',
    domainLabel: getDomainLabel('mobility'),
    projectNum: 3,
  },
  {
    id: 'smoke-alert',
    labRoute: 'class7defence',
    wiringSessionKey: 'class7-defence',
    emoji: '🛡️',
    title: 'Smoke Alert System',
    desc: 'MQ2 Sensor · LED · Buzzer',
    domainId: 'defence',
    domainLabel: getDomainLabel('defence'),
    projectNum: 4,
  },
  {
    id: 'aircraft-launch-countdown',
    labRoute: 'class7aerospace',
    wiringSessionKey: 'class7-aerospace',
    emoji: '🚀',
    title: 'Aircraft Launch Countdown System',
    desc: '7-Segment · LED · Buzzer · Motor',
    domainId: 'aerospace',
    domainLabel: getDomainLabel('aerospace'),
    projectNum: 5,
  },
  {
    id: 'password-authentication',
    labRoute: 'class7it',
    wiringSessionKey: 'class7-it',
    emoji: '💻',
    title: 'Password Authentication System',
    desc: 'Keypad · LCD · LED · Buzzer',
    domainId: 'it-ai',
    domainLabel: getDomainLabel('it-ai'),
    projectNum: 6,
  },
  {
    id: 'alcohol-detection',
    labRoute: 'class7alcohol',
    wiringSessionKey: 'class7-alcohol-detection',
    emoji: '🍷',
    title: 'Alcohol Detection System',
    desc: 'MQ3 Sensor · LED · Buzzer',
    domainId: 'health',
    domainLabel: getDomainLabel('health'),
    projectNum: 7,
  },
];

export function getClass7ProjectByLabRoute(labRoute: string): Class7DiyProject | undefined {
  return CLASS_7_DIY_PROJECTS.find((project) => project.labRoute === labRoute);
}

export function isClass7LabRoute(labRoute: string): labRoute is Class7LabRoute {
  return CLASS_7_DIY_PROJECTS.some((project) => project.labRoute === labRoute);
}
