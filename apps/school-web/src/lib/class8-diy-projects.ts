import type { DomainId } from '@edinnoverse/config';
import { getDomainLabel } from '@edinnoverse/config';

export type Class8LabRoute =
  | 'class8agritech'
  | 'class8smartinfra'
  | 'class8mobility'
  | 'class8defence'
  | 'class8aerospace'
  | 'class8it'
  | 'class8health';

export interface Class8DiyProject {
  id: string;
  labRoute: Class8LabRoute;
  wiringSessionKey: string;
  emoji: string;
  /** Must match LMS `GET …/projects` title when diyLink is null. */
  title: string;
  desc: string;
  domainId: DomainId;
  domainLabel: string;
  projectNum: number;
}

/** Class 8 Chapter 8 DIY projects — titles match UAT LMS project titles. */
export const CLASS_8_DIY_PROJECTS: Class8DiyProject[] = [
  {
    id: 'rainwater-tank-monitoring',
    labRoute: 'class8agritech',
    wiringSessionKey: 'class8-rainwater-tank',
    emoji: '🌧️',
    title: 'Rainwater Tank Monitoring System',
    desc: 'Arduino Uno · Ultrasonic · OLED · LED · Buzzer',
    domainId: 'agritech',
    domainLabel: getDomainLabel('agritech'),
    projectNum: 1,
  },
  {
    id: 'smart-drainage-monitoring',
    labRoute: 'class8smartinfra',
    wiringSessionKey: 'class8-smart-drainage',
    emoji: '💧',
    title: 'Smart Drainage Monitoring System',
    desc: 'Arduino Uno · Rain Sensor · Ultrasonic · Buzzer',
    domainId: 'smart-infra',
    domainLabel: getDomainLabel('smart-infra'),
    projectNum: 2,
  },
  {
    id: 'engine-overheating-warning',
    labRoute: 'class8mobility',
    wiringSessionKey: 'class8-engine-overheat',
    emoji: '🚗',
    title: 'Engine Overheating Warning System',
    desc: 'Arduino Uno · DHT11 · OLED · LED · Buzzer',
    domainId: 'mobility',
    domainLabel: getDomainLabel('mobility'),
    projectNum: 3,
  },
  {
    id: 'flood-level-monitoring',
    labRoute: 'class8defence',
    wiringSessionKey: 'class8-flood-level',
    emoji: '🌊',
    title: 'Flood Level Monitoring System',
    desc: 'Arduino Uno · Ultrasonic · RGB LEDs · Buzzer',
    domainId: 'defence',
    domainLabel: getDomainLabel('defence'),
    projectNum: 4,
  },
  {
    id: 'aircraft-b-scope-radar',
    labRoute: 'class8aerospace',
    wiringSessionKey: 'class8-b-scope-radar',
    emoji: '✈️',
    title: 'Aircraft B-Scope Radar Display',
    desc: 'Arduino Uno · Ultrasonic · Servo · OLED · Buzzer',
    domainId: 'aerospace',
    domainLabel: getDomainLabel('aerospace'),
    projectNum: 5,
  },
  {
    id: 'color-sorting-machine',
    labRoute: 'class8it',
    wiringSessionKey: 'class8-color-sorting',
    emoji: '🎨',
    title: 'Color Sorting Machine',
    desc: 'Arduino Uno · Color Sensor · Servo · OLED',
    domainId: 'it-ai',
    domainLabel: getDomainLabel('it-ai'),
    projectNum: 6,
  },
  {
    id: 'smart-drip-level-monitoring',
    labRoute: 'class8health',
    wiringSessionKey: 'class8-smart-drip',
    emoji: '💉',
    title: 'Smart Drip Level Monitoring System',
    desc: 'Arduino Uno · Ultrasonic · OLED · LED · Buzzer',
    domainId: 'health',
    domainLabel: getDomainLabel('health'),
    projectNum: 7,
  },
];

export function getClass8ProjectByLabRoute(labRoute: string): Class8DiyProject | undefined {
  return CLASS_8_DIY_PROJECTS.find((project) => project.labRoute === labRoute);
}

export function isClass8LabRoute(labRoute: string): labRoute is Class8LabRoute {
  return CLASS_8_DIY_PROJECTS.some((project) => project.labRoute === labRoute);
}

export function resolveClass8LabRouteFromLink(link: string): Class8LabRoute | undefined {
  const normalized = link.trim().toLowerCase();
  const match = CLASS_8_DIY_PROJECTS.find(
    (item) =>
      item.labRoute.toLowerCase() === normalized ||
      item.id.toLowerCase() === normalized ||
      item.title.toLowerCase() === normalized,
  );
  return match?.labRoute;
}
