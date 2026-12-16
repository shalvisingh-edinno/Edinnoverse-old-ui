/**
 * Mock School Admin data shaped to the PRD examples.
 * Replace with live LMS APIs once school-admin RBAC + endpoints are ready.
 */

export type EnrolmentSource = 'school_invite' | 'class_code';

export type GradeSectionRow = {
  grade: number;
  section: string;
  invite: number;
  classCode: number;
};

export type ActivityClassRow = {
  grade: number;
  section: string;
  active: number;
  inactive: number;
  neverLoggedIn: number;
};

export type PlatformClassRow = {
  grade: number;
  section: string;
  videos: number;
  watchMins: number;
  activeStudents: number;
  avgMins: number;
};

export type DomainTrend = {
  domain: string;
  students: number;
  usageMins: number;
  diy: number;
};

export type CertificateClass = {
  label: string;
  count: number;
};

export type StudentRow = {
  id: string;
  name: string;
  email: string;
  grade: number;
  section: string;
  source: EnrolmentSource;
  status: 'Invitation Sent' | 'Invitation Expired' | 'Active' | 'Inactive';
  lastLogin: string | null;
  certificateEligible: boolean;
  learningProgress?: number;
  assessment?: number;
  videosWatched?: number;
  watchMinutes?: number;
  ebookOpens?: number;
  diySubmissions?: number;
};

export type TeacherRow = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  status: 'Invitation Sent' | 'Invitation Expired' | 'Account Activated' | 'Account Deactivated';
  assignments: string[];
  academicYear: string;
};

export type SectionCard = {
  id: string;
  grade: number;
  section: string;
  code: string;
  capacity: number;
  enrolled: number;
  active: number;
  inactive: number;
  archived: boolean;
  teachers: string[];
  watchMins: number;
  ebooks: number;
  diy: number;
  assessments: number;
  certificates: number;
};

export const SA_ACADEMIC_YEARS = ['2026–27', '2025–26', '2024–25', '2023–24'];

export const dashboardMock = {
  academicYear: '2025–26',
  inviteTotal: 612,
  classCodeTotal: 230,
  enrolmentByClass: [
    { grade: 6, section: 'A', invite: 28, classCode: 10 },
    { grade: 6, section: 'B', invite: 31, classCode: 8 },
    { grade: 7, section: 'A', invite: 34, classCode: 12 },
    { grade: 8, section: 'A', invite: 26, classCode: 15 },
  ] as GradeSectionRow[],
  activeStudents: 674,
  inactiveStudents: 168,
  activityDelta: { activePct: -4, inactivePct: 6 },
  activityByClass: [
    { grade: 6, section: 'A', active: 31, inactive: 7, neverLoggedIn: 1 },
    { grade: 6, section: 'B', active: 29, inactive: 10, neverLoggedIn: 2 },
    { grade: 7, section: 'A', active: 38, inactive: 8, neverLoggedIn: 0 },
    { grade: 8, section: 'A', active: 24, inactive: 17, neverLoggedIn: 3 },
  ] as ActivityClassRow[],
  platform: {
    videos: 224,
    watchMins: 12480,
    ebooks: 4320,
    diy: 621,
    assessments: 3118,
  },
  videoByClass: [
    { grade: 6, section: 'A', videos: 22, watchMins: 1240, activeStudents: 31, avgMins: 40 },
    { grade: 6, section: 'B', videos: 34, watchMins: 1110, activeStudents: 29, avgMins: 38 },
    { grade: 7, section: 'A', videos: 55, watchMins: 1520, activeStudents: 38, avgMins: 40 },
    { grade: 8, section: 'A', videos: 76, watchMins: 860, activeStudents: 24, avgMins: 36 },
  ] as PlatformClassRow[],
  certificatesTotal: 142,
  certificatesByClass: [
    { label: 'Grade 6A', count: 35 },
    { label: 'Grade 6B', count: 29 },
    { label: 'Grade 7A', count: 41 },
  ] as CertificateClass[],
  daily: {
    dayLabel: 'Last Day (01 Aug 2026)',
    diy: 27,
    active: 418,
    inactive: 424,
    platformHours: 224,
    videoMins: 1186,
  },
  domains: [
    { domain: 'AI & IT', students: 182, usageMins: 1420, diy: 96 },
    { domain: 'Defence', students: 121, usageMins: 910, diy: 54 },
    { domain: 'Health', students: 88, usageMins: 650, diy: 43 },
    { domain: 'Aerospace', students: 76, usageMins: 602, diy: 31 },
  ] as DomainTrend[],
};

export const sectionsMock: SectionCard[] = [
  {
    id: 's6a',
    grade: 6,
    section: 'A',
    code: 'EV-6A-9281',
    capacity: 40,
    enrolled: 38,
    active: 31,
    inactive: 7,
    archived: false,
    teachers: ['Priya Nair', 'Ankit Shah'],
    watchMins: 1240,
    ebooks: 410,
    diy: 86,
    assessments: 290,
    certificates: 35,
  },
  {
    id: 's6b',
    grade: 6,
    section: 'B',
    code: 'EV-6B-4410',
    capacity: 40,
    enrolled: 39,
    active: 29,
    inactive: 10,
    archived: false,
    teachers: ['Priya Nair'],
    watchMins: 1110,
    ebooks: 388,
    diy: 72,
    assessments: 268,
    certificates: 29,
  },
  {
    id: 's7a',
    grade: 7,
    section: 'A',
    code: 'EV-7A-7732',
    capacity: 45,
    enrolled: 46,
    active: 38,
    inactive: 8,
    archived: false,
    teachers: ['Rahul Verma'],
    watchMins: 1520,
    ebooks: 502,
    diy: 110,
    assessments: 341,
    certificates: 41,
  },
  {
    id: 's8a',
    grade: 8,
    section: 'A',
    code: 'EV-8A-2209',
    capacity: 42,
    enrolled: 41,
    active: 24,
    inactive: 17,
    archived: false,
    teachers: ['Sneha Iyer', 'Rahul Verma'],
    watchMins: 860,
    ebooks: 296,
    diy: 64,
    assessments: 210,
    certificates: 18,
  },
];

export const studentsMock: StudentRow[] = [
  {
    id: 'STU-1001',
    name: 'Aarav Singh',
    email: 'aarav.singh@demo.school',
    grade: 6,
    section: 'A',
    source: 'school_invite',
    status: 'Active',
    lastLogin: '2026-08-01',
    certificateEligible: true,
    learningProgress: 78,
    assessment: 82,
    videosWatched: 12,
    watchMinutes: 186,
    ebookOpens: 8,
    diySubmissions: 3,
  },
  {
    id: 'STU-1002',
    name: 'Rohan Mehta',
    email: 'rohan.mehta@demo.school',
    grade: 6,
    section: 'A',
    source: 'class_code',
    status: 'Active',
    lastLogin: '2026-07-28',
    certificateEligible: false,
    learningProgress: 54,
    assessment: 61,
    videosWatched: 6,
    watchMinutes: 94,
    ebookOpens: 4,
    diySubmissions: 1,
  },
  {
    id: 'STU-1003',
    name: 'Ishita Rao',
    email: 'ishita.rao@demo.school',
    grade: 6,
    section: 'B',
    source: 'school_invite',
    status: 'Invitation Sent',
    lastLogin: null,
    certificateEligible: false,
  },
  {
    id: 'STU-1004',
    name: 'Kabir Khan',
    email: 'kabir.khan@demo.school',
    grade: 7,
    section: 'A',
    source: 'class_code',
    status: 'Inactive',
    lastLogin: '2026-06-12',
    certificateEligible: true,
    learningProgress: 41,
    assessment: 48,
    videosWatched: 3,
    watchMinutes: 52,
    ebookOpens: 2,
    diySubmissions: 0,
  },
  {
    id: 'STU-1005',
    name: 'Meera Joshi',
    email: 'meera.joshi@demo.school',
    grade: 8,
    section: 'A',
    source: 'school_invite',
    status: 'Active',
    lastLogin: '2026-08-02',
    certificateEligible: true,
    learningProgress: 86,
    assessment: 90,
    videosWatched: 15,
    watchMinutes: 240,
    ebookOpens: 11,
    diySubmissions: 4,
  },
  {
    id: 'STU-1006',
    name: 'Dev Patel',
    email: 'dev.patel@demo.school',
    grade: 7,
    section: 'A',
    source: 'class_code',
    status: 'Invitation Expired',
    lastLogin: null,
    certificateEligible: false,
  },
];

export const teachersMock: TeacherRow[] = [
  {
    id: 'TCH-01',
    name: 'Priya Nair',
    email: 'priya.nair@demo.school',
    mobile: '+91 98765 43210',
    status: 'Account Activated',
    assignments: ['Grade 6A', 'Grade 6B'],
    academicYear: '2025–26',
  },
  {
    id: 'TCH-02',
    name: 'Rahul Verma',
    email: 'rahul.verma@demo.school',
    mobile: '+91 91234 56780',
    status: 'Account Activated',
    assignments: ['Grade 7A', 'Grade 8A'],
    academicYear: '2025–26',
  },
  {
    id: 'TCH-03',
    name: 'Sneha Iyer',
    email: 'sneha.iyer@demo.school',
    mobile: '+91 99887 76655',
    status: 'Invitation Sent',
    assignments: ['Grade 8A'],
    academicYear: '2025–26',
  },
];

export const courseDomains = [
  'AgriTech & Environment',
  'AI & IT',
  'Defence Tech',
  'Health Tech',
  'Aerospace',
  'Smart Infra',
  'Automotive',
];

export function formatMins(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return `${m} mins`;
  return `${h.toLocaleString()}h ${m}m`;
}
