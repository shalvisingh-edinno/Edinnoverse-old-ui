/**
 * Grade 6 course outline from the Course module prototype.
 * Other grades stay as "curriculum not loaded" until their workbook is connected.
 */

export const COURSE_GRADES = [6, 7, 8, 9, 10] as const;

export type CourseContentType = 'Video' | 'E-book' | 'DIY';

export type CourseResource = {
  type: string;
  name: string;
};

export type CourseProject = {
  name: string;
  domain?: string;
};

export type CourseSession = {
  title: string;
  resources?: CourseResource[];
  projects?: CourseProject[];
};

export type CourseChapter = {
  title: string;
  sessions: CourseSession[];
};

export type StudentDomain = {
  name: string;
  icon: string;
};

export type CourseSectionSummary = {
  name: string;
  students: number;
  progress: number;
};

export const STUDENT_DOMAINS: StudentDomain[] = [
  { name: 'AgriTech & Environment Sustainability', icon: '🌱' },
  { name: 'Smart Infra & Automation', icon: '🏙️' },
  { name: 'Mobility and Automotive Tech', icon: '🚗' },
  { name: 'Defence Tech, Security & Disaster Management', icon: '🛡️' },
  { name: 'Aerospace Tech', icon: '🚀' },
  { name: 'Information Technology & AI', icon: '💻' },
  { name: 'HealthTech', icon: '⚕️' },
];

/** Demo section progress from the prototype, keyed by grade + section letter. */
export const SECTION_PROGRESS: Record<string, number> = {
  '6A': 30,
  '6B': 50,
  '7A': 42,
  '8A': 38,
  '9A': 35,
  '10A': 47,
};

/** Used when Grade Management has not created sections for a grade yet. */
export const FALLBACK_SECTIONS: Record<number, CourseSectionSummary[]> = {
  6: [
    { name: 'A', students: 30, progress: 30 },
    { name: 'B', students: 28, progress: 50 },
  ],
  7: [{ name: 'A', students: 31, progress: 42 }],
  8: [{ name: 'A', students: 29, progress: 38 }],
  9: [{ name: 'A', students: 32, progress: 35 }],
  10: [{ name: 'A', students: 30, progress: 47 }],
};

export const GRADE_6_CHAPTERS: CourseChapter[] = [
  {
    title: 'Exploring the World of STEM',
    sessions: [
      {
        title: 'STEM Foundations: Energy and Motion',
        resources: [
          { type: 'Topic 1', name: 'Introduction to STEM' },
          { type: 'Topic 2', name: 'Introduction to Energy and Motion' },
          { type: 'Activity 1', name: 'Name not defined in workbook' },
        ],
      },
      {
        title: 'STEM Project Exploration',
        resources: [],
        projects: [{ name: 'To be defined', domain: 'No domain-relevant project. Generic project' }],
      },
    ],
  },
  {
    title: 'Getting Started with Electronics',
    sessions: [
      {
        title: 'Circuit Basics and Electronic Components',
        resources: [
          { type: 'Topic 1', name: 'Introduction to Circuits' },
          {
            type: 'Topic 2',
            name: 'Explore basic electronic components like resistors, capacitors, switches)',
          },
          { type: 'Activity 1', name: 'LED Glow with Battery' },
          { type: 'Activity 2', name: 'Control LED with Switch' },
        ],
      },
      {
        title: 'LED Control Project Lab',
        resources: [],
        projects: [{ name: 'Control LED brightness (36)' }, { name: 'Volume Up and Down (39)' }],
      },
    ],
  },
  {
    title: 'Exploring Electronic ICs',
    sessions: [
      {
        title: 'Breadboard and Component Fundamentals',
        resources: [
          { type: 'Topic 1', name: 'Introduction to Breadboard' },
          {
            type: 'Topic 2',
            name: 'Introduction to Basic Electronic Components (LED, Buzzer, Push Button, Battery and Potentiometer)',
          },
          { type: 'Activity 1', name: 'LED with Potentiometer (LED + Potentiometer))' },
        ],
      },
      {
        title: '555 Timer Circuits and Applications',
        resources: [
          { type: 'Topic 1', name: 'Exploring ICs and the 555 Timer IC' },
          { type: 'Topic 2', name: 'Working of the 555 Timer IC' },
        ],
        projects: [
          {
            name: 'Adjustable LED and Buzzer Timer Circuit (555 Timer IC + LED + Buzzer + Potentiometer)',
          },
        ],
      },
    ],
  },
  {
    title: 'Electronics in Robotics',
    sessions: [
      {
        title: 'Robotics Board Logic and Sensors',
        resources: [
          {
            type: 'Topic 1',
            name: 'Introduction to the Non-Programmable Board and Board Logic (One Input–One Output & One Input–Multiple Outputs)',
          },
          {
            type: 'Topic 2',
            name: 'Introduction to Sensors (IR, LDR, Flame, Laser and MQ135)',
          },
          { type: 'Activity 1', name: 'Obstacle Detection Indicator (IR Sensor + LED)' },
          { type: 'Activity 2', name: 'Laser Beam Security Alarm (Laser Sensor + LED + Buzzer)' },
        ],
      },
      {
        title: 'Advanced Sensor-Based Robotics',
        resources: [
          {
            type: 'Topic 3',
            name: 'Advanced Board Logic (Multiple Inputs–One Output & Multiple Inputs–Multiple Outputs)',
          },
          {
            type: 'Activity 3',
            name: 'Dual Sensor Security Alert (IR Sensor + Laser Sensor + LED + Buzzer)',
          },
          {
            type: 'Activity 4',
            name: 'Smart Fire & Intruder Alert (IR Sensor + Laser Sensor + Flame Sensor + BO Motors + LED + Buzzer)',
          },
        ],
      },
      {
        title: 'Domain Project Lab: Sensor Solutions',
        resources: [],
        projects: [
          {
            name: 'Crop Protection Alarm (IR + LED + Buzzer)',
            domain: 'AgriTech & Environment Sustainability',
          },
          { name: 'Automatic Street Light (LDR + LED)', domain: 'Smart Infra & Automation' },
          {
            name: 'Flame Detection System (Flame + LED + Buzzer)',
            domain: 'Mobility and Automotive Tech',
          },
          {
            name: 'Laser Security Alarm System (Laser + LED + Buzzer)',
            domain: 'Defence Tech, Security & Disaster Management',
          },
          { name: 'Weather Monitoring Station (Rain + Buzzer + LED)', domain: 'Aerospace Tech' },
          { name: 'Air Quality Monitor (MQ135 + LED)', domain: 'Information Technology & AI' },
          {
            name: 'Medical Gas Leak Alert System — MQ135 Sensor + LED + Buzzer',
            domain: 'HealthTech',
          },
        ],
      },
    ],
  },
  {
    title: 'Getting Started with Arduino',
    sessions: [
      {
        title: 'Arduino Foundations and LED Programming',
        resources: [
          { type: 'Topic 1', name: 'Introduction to Arduino and Arduino Board' },
          { type: 'Topic 2', name: 'Introduction to Software and its Blocks' },
          { type: 'Activity 1', name: 'LED Blink with Arduino' },
        ],
      },
      {
        title: 'Arduino PWM and Digital Input Control',
        resources: [
          { type: 'Topic 1', name: 'Introduction to PWM (Pulse Width Modulation)' },
          { type: 'Topic 2', name: 'Introduction to Digital Input using a Push Button' },
          { type: 'Activity 2', name: 'Interactive LED brightness' },
        ],
      },
      {
        title: 'Arduino Sensor Interfacing',
        resources: [
          {
            type: 'Topic 1',
            name: 'Introduction to Sensors and Pin Configuration (IR, LDR, PIR, Soil Moisture, Ultrasonic and DHT11)',
          },
          { type: 'Activity 3', name: 'IR Sensor Detection' },
        ],
      },
      {
        title: 'Domain Project Lab: Arduino Solutions',
        resources: [],
        projects: [
          { name: 'Soil Dryness Detection', domain: 'AgriTech & Environment Sustainability' },
          { name: 'Motion Detection Light', domain: 'Smart Infra & Automation' },
          { name: 'Automatic Car headlight', domain: 'Mobility and Automotive Tech' },
          { name: 'Intrusion alert system', domain: 'Defence Tech, Security & Disaster Management' },
          { name: 'Obstacle Alert system', domain: 'Aerospace Tech' },
          { name: 'Automatic Visitor Counting System', domain: 'Information Technology & AI' },
          { name: 'Patient Room Temperature Monitoring', domain: 'HealthTech' },
        ],
      },
    ],
  },
];

export function chaptersForGrade(grade: number): CourseChapter[] | null {
  return grade === 6 ? GRADE_6_CHAPTERS : null;
}

export function gradeCurriculumLabel(grade: number): string {
  const chapters = chaptersForGrade(grade);
  if (!chapters) return 'Curriculum not loaded';
  const sessions = chapters.reduce((total, chapter) => total + chapter.sessions.length, 0);
  const projects = chapters.reduce(
    (total, chapter) =>
      total + chapter.sessions.reduce((count, session) => count + (session.projects?.length ?? 0), 0),
    0,
  );
  return `${chapters.length} Chapters · ${sessions} Sessions · ${projects} Projects`;
}

export function findSessionNumber(chapterIndex: number, sessionTitle: string): number | null {
  let number = 0;
  for (let i = 0; i < GRADE_6_CHAPTERS.length; i += 1) {
    for (const session of GRADE_6_CHAPTERS[i].sessions) {
      number += 1;
      if (i === chapterIndex && session.title === sessionTitle) return number;
    }
  }
  return null;
}

export function domainProjects(domain: string): string[] {
  return GRADE_6_CHAPTERS.flatMap((chapter) =>
    chapter.sessions.flatMap((session) =>
      (session.projects ?? []).filter((project) => project.domain === domain).map((project) => project.name),
    ),
  );
}
