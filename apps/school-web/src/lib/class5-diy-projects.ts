import type { DomainId } from '@edinnoverse/config';
import { getDomainLabel } from '@edinnoverse/config';

export type Class5LabRoute =
  | 'diylab'
  | 'diylab2'
  | 'diylab3'
  | 'diylab4'
  | 'diylab5'
  | 'diylab6'
  | 'diylab7';

export interface Class5DiyProject {
  id: string;
  labRoute: Class5LabRoute;
  emoji: string;
  title: string;
  desc: string;
  domainId: DomainId;
  domainLabel: string;
  projectNum: number;
}

/** Class 6 DIY projects (shown under “Class 6” in the DIY section). */
export const CLASS_5_DIY_PROJECTS: Class5DiyProject[] = [
  {
    id: 'soil-dryness',
    labRoute: 'diylab',
    emoji: '🌱',
    title: 'Soil Dryness Detection System',
    desc: 'Soil Moisture Sensor + LED + Buzzer',
    domainId: 'agritech',
    domainLabel: getDomainLabel('agritech'),
    projectNum: 1,
  },
  {
    id: 'motion-detection-light',
    labRoute: 'diylab2',
    emoji: '🔦',
    title: 'Motion Detection Light System',
    desc: 'PIR Sensor + LED',
    domainId: 'smart-infra',
    domainLabel: getDomainLabel('smart-infra'),
    projectNum: 2,
  },
  {
    id: 'auto-headlight',
    labRoute: 'diylab3',
    emoji: '🚗',
    title: 'Automatic Car Headlight',
    desc: 'LDR Sensor + LED',
    domainId: 'mobility',
    domainLabel: getDomainLabel('mobility'),
    projectNum: 3,
  },
  {
    id: 'intrusion-alert',
    labRoute: 'diylab4',
    emoji: '🚨',
    title: 'Intrusion Alert System',
    desc: 'PIR Sensor + LED + Buzzer',
    domainId: 'defence',
    domainLabel: getDomainLabel('defence'),
    projectNum: 4,
  },
  {
    id: 'obstacle-alert',
    labRoute: 'diylab5',
    emoji: '📡',
    title: 'Obstacle Alert System',
    desc: 'Ultrasonic Sensor + LED + Buzzer',
    domainId: 'aerospace',
    domainLabel: getDomainLabel('aerospace'),
    projectNum: 5,
  },
  {
    id: 'visitor-counter',
    labRoute: 'diylab6',
    emoji: '🧢',
    title: 'Automatic Visitor Counting System',
    desc: 'IR Sensor + LCD Display',
    domainId: 'it-ai',
    domainLabel: getDomainLabel('it-ai'),
    projectNum: 6,
  },
  {
    id: 'temperature-monitor',
    labRoute: 'diylab7',
    emoji: '🌡️',
    title: 'Patient Room Temperature Monitoring System',
    desc: 'DHT11 + LCD 16x2 I2C Display + Buzzer',
    domainId: 'health',
    domainLabel: getDomainLabel('health'),
    projectNum: 7,
  },
];

export function getClass5ProjectByLabRoute(labRoute: string): Class5DiyProject | undefined {
  return CLASS_5_DIY_PROJECTS.find((project) => project.labRoute === labRoute);
}

export function isClass5LabRoute(labRoute: string): labRoute is Class5LabRoute {
  return CLASS_5_DIY_PROJECTS.some((project) => project.labRoute === labRoute);
}

/** Resolve LMS/chapter DIY identifiers to a Class 6 lab route. */
export function resolveClass5LabRoute(input: string): Class5LabRoute | undefined {
  const value = input.trim();
  if (isClass5LabRoute(value)) return value;

  const normalized = value.toLowerCase();
  const byProject = CLASS_5_DIY_PROJECTS.find(
    (project) =>
      project.id.toLowerCase() === normalized ||
      project.labRoute.toLowerCase() === normalized ||
      project.title.toLowerCase() === normalized,
  );
  if (byProject) return byProject.labRoute;

  return undefined;
}

/** Alias — these projects are Class 6 in the LMS DIY section. */
export const CLASS_6_DIY_PROJECTS = CLASS_5_DIY_PROJECTS;
