/**
 * Grade / domain report drill-down helpers.
 * Builds preview student rows that match section / domain aggregate counts
 * (same behaviour as the interactive grade-specific-report HTML prototype).
 */

export type GradeMetric =
  | 'all'
  | 'active'
  | 'inactive'
  | 'progress'
  | 'activePct'
  | 'assessment'
  | 'certificates'
  | 'videos'
  | 'videoMinutes'
  | 'ebooks'
  | 'diy';

export type DomainMetric =
  | 'all'
  | 'active'
  | 'inactive'
  | 'retention'
  | 'videoMinutes'
  | 'ebooks'
  | 'diy'
  | 'assessmentAttempts'
  | 'progress'
  | 'assessment'
  | 'certificates';

export const GRADE_METRIC_LABELS: Record<GradeMetric, string> = {
  all: 'All Enrolled Students',
  active: 'Active Students',
  inactive: 'Inactive Students',
  progress: 'Learning Progress Records',
  activePct: 'Activity Status Records',
  assessment: 'Assessment Records',
  certificates: 'Certificate Earners',
  videos: 'Students Who Watched Videos',
  videoMinutes: 'Video Watch Duration Records',
  ebooks: 'Students With E-book Opens',
  diy: 'Students With DIY Submissions',
};

export const DOMAIN_METRIC_LABELS: Record<DomainMetric, string> = {
  all: 'All Enrolled Students',
  active: 'Active Students',
  inactive: 'Inactive Students',
  retention: 'Retained Students',
  videoMinutes: 'Video Watch Duration Records',
  ebooks: 'Students With E-book Opens',
  diy: 'Students With DIY Submissions',
  assessmentAttempts: 'Students With Assessment Attempts',
  progress: 'Learning Progress Records',
  assessment: 'Assessment Records',
  certificates: 'Certificate Earners',
};

export type ReportStudent = {
  id: string;
  name: string;
  grade: number;
  section: string;
  domain: string;
  enrolment: string;
  activity: 'Active' | 'Inactive';
  retained: boolean;
  progress: number;
  assessment: number;
  assessmentAttempts: number;
  certificate: boolean;
  videoCount: number;
  videoMinutes: number;
  ebooks: number;
  diy: number;
};

export type GradeAggregate = {
  grade: number;
  section: string;
  enrolled: number;
  active: number;
  inactive: number;
  progress: number;
  assessment: number;
  certificates: number;
  videos: number;
  videoMinutes: number;
  ebooks: number;
  diy: number;
};

export type DomainAggregate = {
  domain: string;
  enrolled: number;
  active: number;
  inactive: number;
  retentionPct: number;
  watchMins: number;
  ebooks: number;
  diy: number;
  assessments: number;
  overallProgress: number;
  avgAssessment: number;
  certificates: number;
};

const FIRST = [
  'Aarav',
  'Ananya',
  'Rohan',
  'Diya',
  'Ishaan',
  'Sara',
  'Vihaan',
  'Myra',
  'Arjun',
  'Zara',
  'Kabir',
  'Reyansh',
  'Aadhya',
  'Neil',
  'Siya',
  'Advait',
  'Tara',
  'Vivaan',
  'Ira',
  'Dhruv',
];

const LAST = [
  'Singh',
  'Rao',
  'Mehta',
  'Kapoor',
  'Gupta',
  'Khan',
  'Joshi',
  'Patel',
  'Malhotra',
  'Ali',
  'Nair',
  'Iyer',
  'Sharma',
  'Verma',
];

const DOMAINS = [
  'AgriTech & Environment Sustainability',
  'Smart Infra & Automation',
  'Mobility and Automotive Tech',
  'Defence Tech, Security & Disaster Management',
  'Aerospace Tech',
  'Information Technology & AI',
  'Health Tech',
];

export function formatWatchDuration(mins: number): string {
  const safe = Math.max(0, Math.round(mins));
  return `${Math.floor(safe / 60)} hrs ${safe % 60} mins`;
}

export function synthesizeSectionStudents(row: GradeAggregate): ReportStudent[] {
  const enrolled = Math.max(0, row.enrolled);
  if (!enrolled) return [];

  const videos = Math.min(row.videos, enrolled);
  const minuteBase = videos > 0 ? Math.floor(row.videoMinutes / videos) : 0;
  const minuteRest = videos > 0 ? row.videoMinutes % videos : 0;

  return Array.from({ length: enrolled }, (_, i) => {
    const watched = i < videos;
    return {
      id: `G${row.grade}${row.section}-${String(i + 1).padStart(3, '0')}`,
      name: `${FIRST[i % FIRST.length]} ${LAST[(i + row.grade) % LAST.length]}`,
      grade: row.grade,
      section: row.section,
      domain: DOMAINS[(i + row.grade + (row.section === 'B' ? 2 : 0)) % DOMAINS.length],
      enrolment: i % 4 ? 'School Invite' : 'Class Code',
      activity: (i < row.active ? 'Active' : 'Inactive') as 'Active' | 'Inactive',
      retained: (i + row.grade + (row.section === 'B' ? 1 : 0)) % 10 < 7,
      progress: Math.max(8, Math.min(98, row.progress + ((i % 7) - 3) * 3)),
      assessment: Math.max(35, Math.min(96, row.assessment + ((i % 5) - 2) * 3)),
      assessmentAttempts: i < row.active ? 1 + (i % 3) : i % 2,
      certificate: i < row.certificates,
      videoCount: watched ? 1 + (i % 4) : 0,
      videoMinutes: watched ? minuteBase + (i < minuteRest ? 1 : 0) : 0,
      ebooks: Math.floor(row.ebooks / enrolled) + (i < row.ebooks % enrolled ? 1 : 0),
      diy: i < row.diy ? 1 : 0,
    };
  });
}

export function filterGradeStudents(
  students: ReportStudent[],
  grade: number,
  section: string,
  metric: GradeMetric,
): ReportStudent[] {
  let set = students.filter(
    (s) => s.grade === grade && (section === 'all' || s.section === section),
  );
  if (metric === 'active') set = set.filter((s) => s.activity === 'Active');
  if (metric === 'inactive') set = set.filter((s) => s.activity === 'Inactive');
  if (metric === 'certificates') set = set.filter((s) => s.certificate);
  if (metric === 'videos' || metric === 'videoMinutes') {
    set = set.filter((s) => s.videoMinutes > 0);
  }
  if (metric === 'ebooks') set = set.filter((s) => s.ebooks > 0);
  if (metric === 'diy') set = set.filter((s) => s.diy > 0);
  return set;
}

export function synthesizeDomainStudents(row: DomainAggregate): ReportStudent[] {
  const enrolled = Math.max(0, row.enrolled);
  if (!enrolled) return [];

  const videos = Math.max(1, Math.round(enrolled * 0.7));
  const minuteBase = Math.floor(row.watchMins / Math.max(1, videos));
  const minuteRest = row.watchMins % Math.max(1, videos);
  const grades = [6, 7, 8, 9, 10, 11, 12];

  return Array.from({ length: enrolled }, (_, i) => {
    const grade = grades[i % grades.length]!;
    const section = i % 2 === 0 ? 'A' : 'B';
    const watched = i < videos;
    return {
      id: `D-${row.domain.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`,
      name: `${FIRST[i % FIRST.length]} ${LAST[(i + grade) % LAST.length]}`,
      grade,
      section,
      domain: row.domain,
      enrolment: i % 4 ? 'School Invite' : 'Class Code',
      activity: (i < row.active ? 'Active' : 'Inactive') as 'Active' | 'Inactive',
      retained: i < Math.round((enrolled * row.retentionPct) / 100),
      progress: Math.max(8, Math.min(98, row.overallProgress + ((i % 7) - 3) * 3)),
      assessment: Math.max(35, Math.min(96, row.avgAssessment + ((i % 5) - 2) * 3)),
      assessmentAttempts: i < row.active ? 1 + (i % 3) : i % 2,
      certificate: i < row.certificates,
      videoCount: watched ? 1 + (i % 4) : 0,
      videoMinutes: watched ? minuteBase + (i < minuteRest ? 1 : 0) : 0,
      ebooks: Math.floor(row.ebooks / enrolled) + (i < row.ebooks % enrolled ? 1 : 0),
      diy: i < row.diy ? 1 : 0,
    };
  });
}

export function filterDomainStudents(
  students: ReportStudent[],
  domain: string,
  metric: DomainMetric,
): ReportStudent[] {
  let set = students.filter((s) => s.domain === domain);
  if (metric === 'active') set = set.filter((s) => s.activity === 'Active');
  if (metric === 'inactive') set = set.filter((s) => s.activity === 'Inactive');
  if (metric === 'retention') set = set.filter((s) => s.retained);
  if (metric === 'assessmentAttempts') set = set.filter((s) => s.assessmentAttempts > 0);
  if (metric === 'certificates') set = set.filter((s) => s.certificate);
  if (metric === 'videoMinutes') set = set.filter((s) => s.videoMinutes > 0);
  if (metric === 'ebooks') set = set.filter((s) => s.ebooks > 0);
  if (metric === 'diy') set = set.filter((s) => s.diy > 0);
  return set;
}
