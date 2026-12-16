import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchJsonWithAuth } from '@/lib/fetch-with-auth';

export type LeaderboardScope = 'section' | 'global';

export interface InfoContext {
  title: string;
  info: string;
}

export interface CourseCatalog {
  chapterCount: number;
  videoCount: number;
  ebookCount: number;
  assessmentCount: number;
  diyCount: number;
  extraProjectCount: number;
  domainCount: number;
  extraProjectCap: number;
}

export interface ProfileCourse {
  grade: number | null;
  name: string | null;
  code: string | null;
  schoolId: string | null;
  schoolName: string | null;
  section: string | null;
  academicYear: string | null;
  timezone: string;
  independentLearner: boolean;
  catalog: CourseCatalog;
}

export interface ProfileGlance {
  subtitle: string;
  courseCompletionPct: number;
  totalXp: number;
  averageAssessmentPct: number | null;
  learningTime: { activeSeconds: number; hours: number; minutes: number; display: string };
  videosCompleted: { completed: number; total: number };
  ebooksOpened: { opened: number; total: number };
  context: {
    courseCompletion: InfoContext;
    totalXp: InfoContext;
    averageAssessment: InfoContext;
    learningTime: InfoContext;
    videosCompleted: InfoContext;
    ebooksOpened: InfoContext;
  };
}

export interface CalendarDay {
  date: string;
  day: number;
  isLoginDay: boolean;
  inCurrentStreak: boolean;
}

export interface ProfileCalendar {
  year: number;
  month: number;
  label: string;
  /** Monday = 0 … Sunday = 6. */
  startWeekday: number;
  timezone: string;
  asOf: string;
  streak: {
    current: number;
    label: string;
    loginDaysLast30: number;
    loginDaysLabel: string;
    windowDays: number;
  };
  context: InfoContext;
  days: CalendarDay[];
}

export type ChapterStatus = 'not_started' | 'in_progress' | 'completed';
export type AssessmentStatus = 'scored' | 'not_attempted';

export interface ProfileChapter {
  chapterId: string;
  chapterNumber: number;
  title: string;
  progressPct: number;
  status: ChapterStatus;
  completed: boolean;
  assessmentPct: number | null;
  assessmentStatus: AssessmentStatus;
  assessmentLabel: string;
}

export interface ProfileChapters {
  completedCount: number;
  totalCount: number;
  chapters: ProfileChapter[];
  continueLearn: {
    chapterId: string;
    chapterNumber: number;
    title: string;
    progressPct: number;
    resumePath: string;
  } | null;
}

export interface ProfileAssessments {
  averagePct: number | null;
  attemptedCount: number;
  totalCount: number;
  context: InfoContext;
  chapters: Array<{
    chapterId: string;
    chapterNumber: number;
    title: string;
    assessmentPct: number | null;
    assessmentLabel: string;
    assessmentStatus: AssessmentStatus;
  }>;
}

export interface XpCategory {
  id: string;
  label: string;
  kind: 'core' | 'bonus';
  pool: number | null;
  eligibleCount: number | null;
  perItem: number | null;
  earned: number;
  earnedDisplay: number;
  remainingXp: number | null;
  awarded: boolean;
}

export interface XpArduinoStage {
  id: string;
  label: string;
  xp: number;
  awarded?: boolean;
}

export interface ProfileXpAnalytics {
  totalXp: number;
  coreXp: number;
  bonusXp: number;
  coreTarget: number;
  coreRemaining: number;
  coreProgressPct: number;
  curriculumProjectMax: number;
  streakBonusXp: number;
  categories: XpCategory[];
  arduinoStages: XpArduinoStage[];
  nextActions: Array<{ id: string; label: string; remainingXp: number; kind: 'core' | 'bonus' | string }>;
  context: { title: string; subtitle: string };
}

/** Shape of bonus rules is not fixed by the API contract yet. */
export type XpBonusRule =
  | string
  | { id?: string; title?: string; label?: string; description?: string; detail?: string; text?: string; xp?: number };

export interface ProfileXpRules {
  eligibleCounts: Record<string, number>;
  formula: string;
  assessmentBands: Array<{ range: string; share: number; label: string }>;
  arduinoStages: XpArduinoStage[];
  bonusRules: XpBonusRule[];
  rounding: string;
  duplicateProtection: string;
  context: { title: string; subtitle: string };
}

export interface LeaderboardStudent {
  rank: number;
  studentId: string;
  name: string;
  section: string | null;
  schoolName: string | null;
  score: number;
  isCurrentUser: boolean;
}

/** Present on global leaderboard responses — schools included in the ranking. */
export interface LeaderboardSchool {
  schoolId: string;
  schoolName: string;
  sections: string[];
  studentCount: number;
}

export interface LeaderboardMyProfile {
  ranked: boolean;
  notRankedReason: string | null;
  rank: number | null;
  totalStudents: number | null;
  rankLabel: string;
  studentId: string;
  name: string;
  nameYou: string;
  score: number | null;
  scoreMax: number;
  scoreDisplay: string;
  courseCompletionPct: number;
  averageAssessmentPct: number | null;
  xpProgressPct: number;
  totalXp: number;
  coreXp: number;
  scoreBreakdown: {
    courseCompletion: number;
    assessment: number;
    xpProgress: number;
    total: number;
    formula: string;
  } | null;
  footer: string | null;
}

export interface ProfileLeaderboard {
  available: boolean;
  reason: string | null;
  scope: {
    mode: LeaderboardScope;
    modeLabel: string;
    definition: string;
    grade: number | null;
    section: string | null;
    schoolName: string | null;
    academicYear: string | null;
    gradeLabel: string;
    label: string;
    title: string;
    subtitle: string;
    column: 'section' | 'school';
    formula: { heading: string; line: string; detail: string };
    footer: string;
  } | null;
  /** Global scope only — participating schools in this ranking. */
  schools?: LeaderboardSchool[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  students: LeaderboardStudent[];
  myProfile: LeaderboardMyProfile | null;
}

export interface ProfileCertificateSummary {
  status: string | null;
  certificateType: string;
  issuedAt: string | null;
  grade: number | null;
}

export interface ProfileResumeSummary {
  hasResume: boolean;
  status: string | null;
  activityType: string | null;
  activityTypeLabel: string | null;
  ctaLabel: string | null;
  contentName: string | null;
  lastOpenedAt: string | null;
  resumePath: string | null;
}

export interface ProfileAnalyticsPage {
  course: ProfileCourse;
  glance: ProfileGlance;
  calendar: ProfileCalendar;
  chapters: ProfileChapters;
  leaderboard: ProfileLeaderboard;
  certificate: ProfileCertificateSummary | null;
  resume: ProfileResumeSummary | null;
}

interface ApiEnvelope<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
}

type Query = Record<string, string | number | null | undefined>;

async function getProfileAnalytics<T>(path: string, query: Query = {}): Promise<T> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value != null && value !== '') params.set(key, String(value));
  });
  const search = params.toString();
  const payload = await fetchJsonWithAuth<ApiEnvelope<T>>(
    `${getApiBaseUrl()}/lms/profile-analytics${path}${search ? `?${search}` : ''}`,
    { method: 'GET', headers: { 'Content-Type': 'application/json' } },
  );
  return payload.data;
}

export function fetchProfileAnalyticsPage(query: {
  year?: number;
  month?: number;
  limit?: number;
  /** Omit for My Section default; pass `global` for Students. */
  scope?: LeaderboardScope;
} = {}): Promise<ProfileAnalyticsPage> {
  // Default page leaderboard = My Section (no scope query param).
  return getProfileAnalytics('', { limit: 5, ...query });
}

export function fetchProfileCalendar(query: { year: number; month: number }): Promise<ProfileCalendar> {
  return getProfileAnalytics('/calendar', query);
}

export function fetchProfileLeaderboard(query: {
  /** Omit for My Section; pass `global` for Students. */
  scope?: LeaderboardScope;
  page?: number;
  limit?: number;
} = {}): Promise<ProfileLeaderboard> {
  return getProfileAnalytics('/leaderboard', { page: 1, limit: 5, ...query });
}

export function fetchProfileAssessments(): Promise<ProfileAssessments> {
  return getProfileAnalytics('/assessments');
}

export function fetchProfileXpAnalytics(): Promise<ProfileXpAnalytics> {
  return getProfileAnalytics('/xp-analytics');
}

export function fetchProfileXpRules(): Promise<ProfileXpRules> {
  return getProfileAnalytics('/xp-rules');
}
