/**
 * School Learning Dashboard — formulas + mock view
 * Spec: Edinnoverse School Dashboard data logic and formulas.
 */

export type RiskStatus = 'On Track' | 'Needs Attention' | 'At Risk' | 'Not Enough Data' | 'Never Logged In';
export type OverallStatus = 'On Track' | 'Needs Attention' | 'At Risk';

export type RiskReason = 'Low Progress' | 'Low Assessment' | 'Low Activity';

export type AttentionStudent = {
  id: string;
  name: string;
  grade: number;
  section: string;
  status: 'Needs Attention' | 'At Risk';
  reasons: RiskReason[];
  progress: number;
  gradeAvgProgress: number;
  assessment: number | null;
  lastActive: string;
  domain: string;
};

export type TopStudent = {
  id: string;
  name: string;
  grade: number;
  section: string;
  progress: number;
  assessment: number | null;
};

export type CohortRow = {
  key: string;
  label: string;
  enrolled: number;
  activePct: number;
  activeCount?: number;
  avgProgress: number;
  avgAssessment: number | null;
  needsAttention: number;
  needsAttentionPct?: number;
  atRisk: number;
  atRiskPct?: number;
};

export type LearningDashboardView = {
  academicYear: string;
  gradeFilter: string;
  sectionFilter: string;
  rangeDays: number;
  currentPeriodLabel: string;
  comparisonPeriodLabel: string;
  lastUpdated: string;
  enrolled: number;
  viaClassCodes: number;
  viaSchoolInvite: number;
  enrolledDeltaPct: number | null;
  active: number;
  activePct: number;
  activeDeltaPct: number | null;
  needsAttention: number;
  needsAttentionPct: number;
  needsAttentionDeltaPct: number | null;
  atRisk: number;
  atRiskPct: number;
  atRiskDeltaPct: number | null;
  certificates: number;
  certificatesDeltaPct: number | null;
  certificatesPrevious: number | null;
  certificatesComparisonLabel: string;
  engagementTrend: {
    labels: string[];
    active: number[];
    inactive: number[];
  };
  progressTrend: {
    labels: string[];
    values: number[];
    deltaPp: number;
  };
  gradeOverview: CohortRow[];
  domainOverview: CohortRow[];
  content: {
    videos: number;
    videosDeltaPct: number;
    ebooks: number;
    ebooksDeltaPct: number;
    diy: number;
    diyDeltaPct: number;
    assessments: number;
    assessmentsDeltaPct: number;
  };
  chapterStatus: {
    completedPct: number;
    inProgressPct: number;
    notStartedPct: number;
  };
  assessmentByGrade: {
    labels: string[];
    values: number[];
    schoolAvg: number;
    /** Percentage points vs the previous window; null when that window has no eligible students. */
    deltaPp: number | null;
    comparisonLabel?: string;
  };
  attentionStudents: AttentionStudent[];
  attentionCounts: {
    all: number;
    lowProgress: number;
    lowAssessment: number;
    lowActivity: number;
  };
  topStudents: TopStudent[];
  engagementStatus: {
    labels: string[];
    returning: number[];
    newlyActive: number[];
    noLongerActive: number[];
  };
  platformTime: {
    totalHours: number;
    totalDeltaPct: number;
    avgHoursPerActive: number;
    avgDeltaPct: number;
  };
  insights: Array<{
    id: string;
    text: string;
    tone: 'warn' | 'info' | 'up' | 'risk';
    facts: Array<{ label: string; value: string }>;
  }>;
};

/** Chapter Completion % = Topics×0.4 + Project×0.5 + Assessment×0.1 */
export function chapterCompletionPct(topics: number, project: number, assessment: number): number {
  return topics * 0.4 + project * 0.5 + assessment * 0.1;
}

/** Progress behind grade average (%) */
export function progressBehindPct(gradeAvg: number, studentProgress: number): number | null {
  if (gradeAvg <= 0) return null;
  return ((gradeAvg - studentProgress) / gradeAvg) * 100;
}

export function classifyProgressRisk(behindPct: number | null): RiskStatus {
  if (behindPct === null) return 'Not Enough Data';
  if (behindPct <= 20) return 'On Track';
  if (behindPct <= 40) return 'Needs Attention';
  return 'At Risk';
}

export function classifyAssessmentRisk(avgHighestScore: number | null): RiskStatus {
  if (avgHighestScore === null) return 'Not Enough Data';
  if (avgHighestScore >= 40) return 'On Track';
  if (avgHighestScore >= 20) return 'Needs Attention';
  return 'At Risk';
}

export function classifyActivityRisk(inactiveDays: number | null, neverLoggedIn: boolean): RiskStatus {
  if (neverLoggedIn) return 'Never Logged In';
  if (inactiveDays === null) return 'Not Enough Data';
  if (inactiveDays <= 7) return 'On Track';
  if (inactiveDays <= 14) return 'Needs Attention';
  return 'At Risk';
}

const SEVERITY: Record<string, number> = {
  'On Track': 0,
  'Not Enough Data': 0,
  'Never Logged In': 2,
  'Needs Attention': 1,
  'At Risk': 2,
};

export function overallStatus(
  progress: RiskStatus,
  assessment: RiskStatus,
  activity: RiskStatus,
): OverallStatus {
  const score = Math.max(SEVERITY[progress] ?? 0, SEVERITY[assessment] ?? 0, SEVERITY[activity] ?? 0);
  if (score >= 2) return 'At Risk';
  if (score === 1) return 'Needs Attention';
  return 'On Track';
}

export function pctChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

export function formatPctChange(value: number | null): string {
  if (value === null) return 'New';
  const sign = value > 0 ? '↑' : value < 0 ? '↓' : '→';
  return `${sign} ${Math.abs(Math.round(value))}%`;
}

export function formatPpChange(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(0)} pp`;
}

const BASE_GRADES: CohortRow[] = [
  { key: '6', label: 'Grade 6', enrolled: 240, activePct: 82, avgProgress: 52, avgAssessment: 76, needsAttention: 28, atRisk: 16 },
  { key: '7', label: 'Grade 7', enrolled: 220, activePct: 80, avgProgress: 46, avgAssessment: 72, needsAttention: 32, atRisk: 12 },
  { key: '8', label: 'Grade 8', enrolled: 200, activePct: 78, avgProgress: 42, avgAssessment: 68, needsAttention: 34, atRisk: 14 },
  { key: '9', label: 'Grade 9', enrolled: 180, activePct: 80, avgProgress: 48, avgAssessment: 70, needsAttention: 24, atRisk: 8 },
];

const BASE_DOMAINS: CohortRow[] = [
  { key: 'ai', label: 'AI & IT', enrolled: 520, activePct: 58, avgProgress: 58, avgAssessment: 78, needsAttention: 42, atRisk: 12 },
  { key: 'agri', label: 'AgriTech', enrolled: 418, activePct: 52, avgProgress: 52, avgAssessment: 74, needsAttention: 36, atRisk: 10 },
  { key: 'health', label: 'Health', enrolled: 362, activePct: 48, avgProgress: 48, avgAssessment: 68, needsAttention: 28, atRisk: 8 },
  { key: 'aero', label: 'Aerospace', enrolled: 296, activePct: 45, avgProgress: 45, avgAssessment: 64, needsAttention: 24, atRisk: 6 },
  { key: 'def', label: 'Defence', enrolled: 254, activePct: 40, avgProgress: 40, avgAssessment: 60, needsAttention: 22, atRisk: 6 },
  { key: 'mob', label: 'Mobility', enrolled: 218, activePct: 42, avgProgress: 42, avgAssessment: 62, needsAttention: 18, atRisk: 6 },
  { key: 'infra', label: 'Smart Infra', enrolled: 196, activePct: 46, avgProgress: 46, avgAssessment: 66, needsAttention: 20, atRisk: 4 },
];

const ATTENTION_SEED: AttentionStudent[] = [
  {
    id: 'STU-2001',
    name: 'Aarav Mehta',
    grade: 8,
    section: 'A',
    status: 'At Risk',
    reasons: ['Low Progress', 'Low Activity'],
    progress: 22,
    gradeAvgProgress: 41,
    assessment: 48,
    lastActive: '5 days ago',
    domain: 'Defence',
  },
  {
    id: 'STU-2002',
    name: 'Ananya Iyer',
    grade: 8,
    section: 'B',
    status: 'Needs Attention',
    reasons: ['Low Progress'],
    progress: 28,
    gradeAvgProgress: 41,
    assessment: 62,
    lastActive: '3 days ago',
    domain: 'AgriTech',
  },
  {
    id: 'STU-2003',
    name: 'Kabir Singh',
    grade: 7,
    section: 'A',
    status: 'At Risk',
    reasons: ['Low Assessment'],
    progress: 44,
    gradeAvgProgress: 45,
    assessment: 16,
    lastActive: '12 days ago',
    domain: 'AI & IT',
  },
  {
    id: 'STU-2004',
    name: 'Diya Sharma',
    grade: 9,
    section: 'A',
    status: 'Needs Attention',
    reasons: ['Low Activity'],
    progress: 52,
    gradeAvgProgress: 50,
    assessment: 71,
    lastActive: '6 days ago',
    domain: 'Health',
  },
  {
    id: 'STU-2005',
    name: 'Rohan Das',
    grade: 6,
    section: 'B',
    status: 'At Risk',
    reasons: ['Low Progress', 'Low Assessment', 'Low Activity'],
    progress: 18,
    gradeAvgProgress: 48,
    assessment: 14,
    lastActive: '15 days ago',
    domain: 'Mobility',
  },
  {
    id: 'STU-2006',
    name: 'Meera Nair',
    grade: 8,
    section: 'A',
    status: 'Needs Attention',
    reasons: ['Low Assessment'],
    progress: 40,
    gradeAvgProgress: 41,
    assessment: 28,
    lastActive: '8 days ago',
    domain: 'Aerospace',
  },
  {
    id: 'STU-2007',
    name: 'Vivaan Kapoor',
    grade: 7,
    section: 'B',
    status: 'Needs Attention',
    reasons: ['Low Progress'],
    progress: 31,
    gradeAvgProgress: 45,
    assessment: 58,
    lastActive: '4 days ago',
    domain: 'Smart Infra',
  },
  {
    id: 'STU-2008',
    name: 'Ishaan Patel',
    grade: 9,
    section: 'B',
    status: 'At Risk',
    reasons: ['Low Activity'],
    progress: 55,
    gradeAvgProgress: 50,
    assessment: 69,
    lastActive: '10 days ago',
    domain: 'Defence',
  },
];

const TOP_SEED: TopStudent[] = [
  { id: 'STU-3001', name: 'Saanvi Reddy', grade: 9, section: 'A', progress: 92, assessment: 94 },
  { id: 'STU-3002', name: 'Arjun Malhotra', grade: 8, section: 'A', progress: 89, assessment: 91 },
  { id: 'STU-3003', name: 'Kiara Bose', grade: 7, section: 'A', progress: 87, assessment: 90 },
  { id: 'STU-3004', name: 'Advait Joshi', grade: 6, section: 'A', progress: 85, assessment: 88 },
  { id: 'STU-3005', name: 'Myra Khan', grade: 9, section: 'B', progress: 84, assessment: 86 },
];

function scaleInt(n: number, factor: number): number {
  return Math.max(0, Math.round(n * factor));
}

function cohortFactor(grade: string, section: string): number {
  if (grade === 'all' && section === 'all') return 1;
  if (grade !== 'all' && section === 'all') return 0.26;
  return 0.12;
}

function periodLabels(rangeDays: number): { current: string; comparison: string } {
  // Design example for default 30 days
  if (rangeDays === 30) {
    return {
      current: '24 Jul 2026 – 22 Aug 2026',
      comparison: '24 Jun 2026 – 23 Jul 2026',
    };
  }
  if (rangeDays === 7) {
    return {
      current: '16 Aug 2026 – 22 Aug 2026',
      comparison: '9 Aug 2026 – 15 Aug 2026',
    };
  }
  return {
    current: 'Selected custom range',
    comparison: 'Immediately preceding equal duration',
  };
}

export function getLearningDashboardView(input: {
  academicYear: string;
  grade: string;
  section: string;
  rangeDays: string;
}): LearningDashboardView {
  const yearFactor =
    input.academicYear.includes('2026') || input.academicYear.includes('2025')
      ? 1
      : input.academicYear.includes('2024')
        ? 0.82
        : 0.64;
  const rangeFactor =
    input.rangeDays === '7' ? 0.32 : input.rangeDays === 'custom' ? 0.55 : 1;
  const cohort = cohortFactor(input.grade, input.section);
  const ay = (n: number) => scaleInt(n * yearFactor * cohort, 1);
  const period = (n: number) => scaleInt(n * yearFactor * rangeFactor * cohort, 1);

  const rangeDaysNum =
    input.rangeDays === '7' ? 7 : input.rangeDays === 'custom' ? 14 : 30;
  const { current, comparison } = periodLabels(rangeDaysNum);

  const enrolled = ay(840);
  const viaClassCodes = ay(520);
  const viaSchoolInvite = Math.max(0, enrolled - viaClassCodes);
  const active = period(672);
  const needsAttention = period(118);
  const atRisk = period(50);
  const certificates = ay(42);

  let gradeOverview = BASE_GRADES.map((g) => ({
    ...g,
    enrolled: ay(g.enrolled),
    needsAttention: period(g.needsAttention),
    atRisk: period(g.atRisk),
  }));
  if (input.grade !== 'all') {
    gradeOverview = gradeOverview.filter((g) => g.key === input.grade);
  }

  const domainOverview = BASE_DOMAINS.map((d) => ({
    ...d,
    enrolled: ay(d.enrolled),
    needsAttention: period(d.needsAttention),
    atRisk: period(d.atRisk),
  }));

  const attentionStudents = ATTENTION_SEED.filter((s) => {
    if (input.grade !== 'all' && String(s.grade) !== input.grade) return false;
    if (input.section !== 'all' && s.section !== input.section) return false;
    return true;
  });

  const topStudents = TOP_SEED.filter((s) => {
    if (input.grade !== 'all' && String(s.grade) !== input.grade) return false;
    if (input.section !== 'all' && s.section !== input.section) return false;
    return true;
  });

  const weakestDomain = [...domainOverview].sort((a, b) => a.avgProgress - b.avgProgress)[0];
  const riskiestGrade = [...gradeOverview].sort((a, b) => b.atRisk - a.atRisk)[0];

  return {
    academicYear: input.academicYear,
    gradeFilter: input.grade,
    sectionFilter: input.section,
    rangeDays: rangeDaysNum,
    currentPeriodLabel: current,
    comparisonPeriodLabel: comparison,
    lastUpdated: '22 Aug 2026, 10:30 AM',
    enrolled,
    viaClassCodes,
    viaSchoolInvite,
    enrolledDeltaPct: 4,
    active,
    activePct: enrolled > 0 ? Math.round((active / enrolled) * 100) : 0,
    activeDeltaPct: 6,
    needsAttention,
    needsAttentionPct: enrolled > 0 ? Math.round((needsAttention / enrolled) * 100) : 0,
    needsAttentionDeltaPct: 3,
    atRisk,
    atRiskPct: enrolled > 0 ? Math.round((atRisk / enrolled) * 100) : 0,
    atRiskDeltaPct: 2,
    certificates,
    certificatesDeltaPct: 40,
    certificatesPrevious: null,
    certificatesComparisonLabel: '',
    engagementTrend: {
      labels: ['24 Jul', '1 Aug', '8 Aug', '15 Aug', '22 Aug'],
      active: [period(560), period(590), period(620), period(650), period(672)],
      inactive: [
        Math.max(0, enrolled - period(560)),
        Math.max(0, enrolled - period(590)),
        Math.max(0, enrolled - period(620)),
        Math.max(0, enrolled - period(650)),
        Math.max(0, enrolled - period(672)),
      ],
    },
    progressTrend: {
      labels: ['24 Jul', '1 Aug', '8 Aug', '15 Aug', '22 Aug'],
      values: [34, 37, 40, 43, 46],
      deltaPp: 4,
    },
    gradeOverview,
    domainOverview,
    content: {
      videos: period(1240),
      videosDeltaPct: 18,
      ebooks: period(980),
      ebooksDeltaPct: 12,
      diy: period(397),
      diyDeltaPct: 10,
      assessments: period(612),
      assessmentsDeltaPct: 16,
    },
    chapterStatus: {
      completedPct: 46,
      inProgressPct: 32,
      notStartedPct: 22,
    },
    assessmentByGrade: {
      labels: gradeOverview.map((g) => g.label),
      values: gradeOverview.map((g) => g.avgAssessment),
      schoolAvg: 74,
      deltaPp: 6,
    },
    attentionStudents,
    attentionCounts: {
      all: needsAttention,
      lowProgress: period(52),
      lowAssessment: period(32),
      lowActivity: period(48),
    },
    topStudents,
    engagementStatus: {
      labels: ['W1', 'W2', 'W3', 'W4'],
      returning: [period(420), period(440), period(455), period(470)],
      newlyActive: [period(90), period(95), period(100), period(110)],
      noLongerActive: [period(70), period(65), period(60), period(55)],
    },
    platformTime: {
      totalHours: period(1240),
      totalDeltaPct: 20,
      avgHoursPerActive: 1.8,
      avgDeltaPct: 12,
    },
    insights: [
      {
        id: 'i1',
        tone: 'warn',
        text: riskiestGrade
          ? `**${riskiestGrade.label}** has the highest number of students needing attention **(${riskiestGrade.needsAttention})**.`
          : 'Review grade-level attention counts.',
        facts: [],
      },
      {
        id: 'i2',
        tone: 'risk',
        text: weakestDomain
          ? `**${weakestDomain.label}** domain shows the lowest average progress **(${weakestDomain.avgProgress}%)**.`
          : 'Review domain progress averages.',
        facts: [],
      },
      {
        id: 'i3',
        tone: 'up',
        text: `Content engagement has increased by **18%** compared to the previous ${rangeDaysNum} days.`,
        facts: [],
      },
      {
        id: 'i4',
        tone: 'info',
        text: `**${certificates} certificates were earned in Academic Year ${input.academicYear}**, a **40%** increase compared to last year.`,
        facts: [],
      },
    ],
  };
}

export const LEARNING_GRADES = [
  { value: 'all', label: 'All Grades' },
  { value: '6', label: 'Grade 6' },
  { value: '7', label: 'Grade 7' },
  { value: '8', label: 'Grade 8' },
  { value: '9', label: 'Grade 9' },
  { value: '10', label: 'Grade 10' },
  { value: '11', label: 'Grade 11' },
  { value: '12', label: 'Grade 12' },
];

export const LEARNING_SECTIONS = [
  { value: 'all', label: 'All Sections' },
  { value: 'A', label: 'Section A' },
  { value: 'B', label: 'Section B' },
];
