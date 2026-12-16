import type { DomainId } from '@edinnoverse/config';
import { getDomainLabel } from '@edinnoverse/config';

export type Class10LabRoute =
  | 'class10agritech'
  | 'class10smartinfra'
  | 'class10mobility'
  | 'class10defence'
  | 'class10aerospace'
  | 'class10it'
  | 'class10health';

export interface Class10DiyProject {
  id: string;
  labRoute: Class10LabRoute;
  wiringSessionKey: string;
  emoji: string;
  /** Must match LMS `GET …/projects` title when diyLink is null. */
  title: string;
  desc: string;
  domainId: DomainId;
  domainLabel: string;
  projectNum: number;
}

/** Class 10 DIY projects — titles match LMS project titles. */
export const CLASS_10_DIY_PROJECTS: Class10DiyProject[] = [
  {
    id: 'smart-seed-sorting',
    labRoute: 'class10agritech',
    wiringSessionKey: 'class10-smart-seed-sorting-v2',
    emoji: '🌱',
    title: 'Smart Seed Sorting Machine',
    desc: 'Arduino Uno · Color Sensor · Servo · OLED · LED · Buzzer',
    domainId: 'agritech',
    domainLabel: getDomainLabel('agritech'),
    projectNum: 1,
  },
  {
    id: 'smart-floor-cleaning',
    labRoute: 'class10smartinfra',
    wiringSessionKey: 'class10-smart-floor-cleaning-v1',
    emoji: '🤖',
    title: 'Smart Floor Cleaning Robot',
    desc: 'Arduino Uno · Ultrasonic · L293D · DC Motors · OLED · LED · Buzzer',
    domainId: 'smart-infra',
    domainLabel: getDomainLabel('smart-infra'),
    projectNum: 2,
  },
  {
    id: 'smart-car-wiper',
    labRoute: 'class10mobility',
    wiringSessionKey: 'class10-smart-car-wiper-v1',
    emoji: '🌧️',
    title: 'Smart Car Wiper System',
    desc: 'Arduino Uno · Rain Sensor · Two Servos · OLED',
    domainId: 'mobility',
    domainLabel: getDomainLabel('mobility'),
    projectNum: 3,
  },
  {
    id: 'fire-response-robot',
    labRoute: 'class10defence',
    wiringSessionKey: 'class10-fire-response-robot-v1',
    emoji: '🔥',
    title: 'Autonomous Fire Response Robot',
    desc: 'Arduino Uno · Flame Sensor · Servo · Relay · Water Pump · L293D · LED · Buzzer',
    domainId: 'defence',
    domainLabel: getDomainLabel('defence'),
    projectNum: 4,
  },
  {
    id: 'smart-satellite-landing',
    labRoute: 'class10aerospace',
    wiringSessionKey: 'class10-smart-satellite-landing-v1',
    emoji: '🛰️',
    title: 'Smart Satellite Landing Guidance',
    desc: 'Arduino Uno · Ultrasonic · Four Servos · OLED · Buzzer',
    domainId: 'aerospace',
    domainLabel: getDomainLabel('aerospace'),
    projectNum: 5,
  },
  {
    id: 'food-delivery-robot',
    labRoute: 'class10it',
    wiringSessionKey: 'class10-food-delivery-robot-v1',
    emoji: '🍽️',
    title: 'Food Delivery Robot',
    desc: 'Arduino Uno · OLED · Two IR Sensors · L293D · 2WD Chassis',
    domainId: 'it-ai',
    domainLabel: getDomainLabel('it-ai'),
    projectNum: 6,
  },
  {
    id: 'smart-pulse-rate-monitoring',
    labRoute: 'class10health',
    wiringSessionKey: 'class10-smart-pulse-rate-monitoring-v1',
    emoji: '💓',
    title: 'Smart Pulse Rate Monitoring System',
    desc: 'Arduino Uno · OLED · Pulse Sensor · IR Sensor · LED · Buzzer',
    domainId: 'health',
    domainLabel: getDomainLabel('health'),
    projectNum: 7,
  },
];

export function getClass10ProjectByLabRoute(labRoute: string): Class10DiyProject | undefined {
  return CLASS_10_DIY_PROJECTS.find((project) => project.labRoute === labRoute);
}

export function isClass10LabRoute(labRoute: string): labRoute is Class10LabRoute {
  return CLASS_10_DIY_PROJECTS.some((project) => project.labRoute === labRoute);
}

export function resolveClass10LabRouteFromLink(link: string): Class10LabRoute | undefined {
  const normalized = link.trim().toLowerCase();
  const match = CLASS_10_DIY_PROJECTS.find(
    (item) =>
      item.labRoute.toLowerCase() === normalized ||
      item.id.toLowerCase() === normalized ||
      item.title.toLowerCase() === normalized,
  );
  return match?.labRoute;
}
