/**
 * School Admin dashboard — GET /api/v1/school/dashboard/*
 * school_id comes from the token. Every call is a GET.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';
import type { AttentionStudent, CohortRow, LearningDashboardView, RiskReason, TopStudent } from '@/lib/school-admin-learning';

export type DashboardAttention = 'all' | 'low_progress' | 'low_assessment' | 'low_activity';

export type DashboardFilters = {
  /** Screen year such as 2026–27. Sent as session YYYY-YYYY. */
  academicYear: string;
  grade: string;
  section: string;
  /** 7, 30, or custom (no explicit dates). */
  range: string;
  attention?: DashboardAttention;
  attentionPage?: number;
  attentionLimit?: number;
  topPage?: number;
  topLimit?: number;
};

type Comparison = {
  change_percentage?: number;
  direction?: string;
  previous_from?: string;
  previous_to?: string;
  period_days?: number;
} | null;

export type SchoolDashboardSnapshot = LearningDashboardView & {
  attentionTotal: number;
  sectionOverview: CohortRow[];
};

function schoolUrl(path: string): string {
  const base = getApiBaseUrl().replace(/\/$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}/school/dashboard${normalized}`;
}

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('access_token') : null;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
}

function apiErrorMessage(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const message = (body as { message?: unknown }).message;
  if (Array.isArray(message)) {
    const first = message.find((item) => typeof item === 'string' && item.trim());
    return typeof first === 'string' ? first : fallback;
  }
  if (typeof message === 'string' && message.trim()) return message;
  return fallback;
}

const jsonInflight = new Map<string, Promise<unknown>>();

function getJson<T>(path: string): Promise<T> {
  const url = schoolUrl(path);
  const existing = jsonInflight.get(url);
  if (existing) return existing as Promise<T>;

  const promise = (async () => {
    const res = await fetch(url, { headers: authHeaders() });
    const text = await res.text();
    let body: unknown = null;
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    if (!res.ok) {
      if (sessionRejected(res.status)) {
        throw new Error('Invalid or expired token.');
      }
      throw new Error(apiErrorMessage(body, `Dashboard request failed (${res.status})`));
    }
    return body as T;
  })();

  jsonInflight.set(url, promise);
  void promise.then(
    () => {
      window.setTimeout(() => {
        if (jsonInflight.get(url) === promise) jsonInflight.delete(url);
      }, 1500);
    },
    () => {
      if (jsonInflight.get(url) === promise) jsonInflight.delete(url);
    },
  );
  return promise;
}

/** `2026–27` → `2026-2027`. Already-full `2025-2026` is left as-is. */
export function toDashboardSession(year: string): string {
  const normalized = year.replace(/[–—]/g, '-').replace(/\s/g, '');
  const full = normalized.match(/^(\d{4})-(\d{4})$/);
  if (full) return `${full[1]}-${full[2]}`;
  const short = normalized.match(/^(\d{4})-(\d{2})$/);
  if (!short) return normalized;
  const start = Number(short[1]);
  const endTwo = Number(short[2]);
  let end = Math.floor(start / 100) * 100 + endTwo;
  if (end <= start) end += 100;
  return `${start}-${end}`;
}

function utcDay(offsetDays: number): string {
  const now = new Date();
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() + offsetDays);
  return day.toISOString().slice(0, 10);
}

function dateWindow(range: string): { fromDate?: string; toDate?: string } {
  if (range !== '7' && range !== '30') return {};
  const days = range === '7' ? 7 : 30;
  return { fromDate: utcDay(-(days - 1)), toDate: utcDay(0) };
}

function queryString(
  filters: DashboardFilters,
  extra?: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  const session = toDashboardSession(filters.academicYear);
  if (session) params.set('session', session);
  if (filters.grade !== 'all' && /^\d+$/.test(filters.grade)) params.set('grade', filters.grade);
  if (filters.section !== 'all' && filters.section.trim()) params.set('section', filters.section.trim());
  const dates = dateWindow(filters.range);
  if (dates.fromDate && dates.toDate) {
    params.set('from_date', dates.fromDate);
    params.set('to_date', dates.toDate);
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      if (value !== undefined && value !== '') params.set(key, String(value));
    }
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Null stays null: the API uses it for "no completed attempt", which must not read as 0%. */
function nullableNum(value: unknown): number | null {
  if (value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function signedChange(comparison: Comparison): number | null {
  if (!comparison || comparison.change_percentage == null) return null;
  const amount = num(comparison.change_percentage);
  if (comparison.direction === 'decrease') return -Math.abs(amount);
  if (comparison.direction === 'increase') return Math.abs(amount);
  return 0;
}

function formatDay(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

function formatStamp(iso: string | null): string {
  if (!iso) return 'Never logged in';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function reasonLabel(code: string): RiskReason | null {
  if (code === 'low_progress') return 'Low Progress';
  if (code === 'low_activity') return 'Low Activity';
  if (code === 'low_assessment') return 'Low Assessment';
  return null;
}

function mapStudent(raw: Record<string, unknown>): AttentionStudent {
  const reasonCodes = Array.isArray(raw.reasons) ? raw.reasons.map(String) : [];
  const reasons = reasonCodes
    .map(reasonLabel)
    .filter((item): item is RiskReason => item !== null);
  const status = String(raw.status ?? '');
  return {
    id: String(raw.user_id ?? ''),
    name: String(raw.name ?? 'Student'),
    grade: num(raw.grade),
    section: String(raw.section ?? ''),
    status: status === 'at_risk' ? 'At Risk' : 'Needs Attention',
    reasons,
    progress: num(raw.progress),
    gradeAvgProgress: num(raw.grade_average_progress),
    assessment: nullableNum(raw.assessment_score),
    lastActive: formatStamp(typeof raw.last_activity_at === 'string' ? raw.last_activity_at : null),
    domain: '—',
  };
}

function mapGrade(raw: Record<string, unknown>): CohortRow {
  const grade = num(raw.grade);
  return {
    key: String(grade),
    label: `Grade ${grade}`,
    enrolled: num(raw.enrolled_students),
    activeCount: num(raw.active_students),
    activePct: num(raw.active_percentage),
    avgProgress: num(raw.avg_progress),
    avgAssessment: num(raw.avg_assessment),
    needsAttention: num(raw.needs_attention),
    needsAttentionPct: num(raw.needs_attention_percentage),
    atRisk: num(raw.at_risk),
    atRiskPct: num(raw.at_risk_percentage),
  };
}

function mapSection(raw: Record<string, unknown>): CohortRow {
  const section = String(raw.section ?? '');
  return {
    key: section,
    label: `Section ${section}`,
    enrolled: num(raw.enrolled_students),
    activeCount: num(raw.active_students),
    activePct: num(raw.active_percentage),
    avgProgress: num(raw.avg_progress),
    avgAssessment: num(raw.avg_assessment),
    needsAttention: num(raw.needs_attention),
    needsAttentionPct: num(raw.needs_attention_percentage),
    atRisk: num(raw.at_risk),
    atRiskPct: num(raw.at_risk_percentage),
  };
}

function mapDomain(raw: Record<string, unknown>): CohortRow {
  return {
    key: String(raw.domain_id ?? raw.domain ?? ''),
    label: String(raw.domain ?? 'Domain'),
    enrolled: num(raw.enrolled_students),
    activePct: num(raw.active_percentage),
    avgProgress: num(raw.avg_progress),
    avgAssessment: nullableNum(raw.avg_assessment),
    needsAttention: num(raw.needs_attention),
    atRisk: num(raw.at_risk),
  };
}

function insightTone(type: string, direction?: string): 'warn' | 'info' | 'up' | 'risk' {
  if (type === 'certificates') return 'info';
  if (type === 'weakest_domain') return 'risk';
  if (type === 'engagement_change') return direction === 'decrease' ? 'warn' : 'up';
  return 'warn';
}

function shortYear(value: unknown): string {
  const text = String(value ?? '');
  const match = /^(\d{4})-(\d{4})$/.exec(text);
  if (!match) return text;
  return `${match[1]}–${match[2].slice(-2)}`;
}

function insightFacts(row: Record<string, unknown>): Array<{ label: string; value: string }> {
  const type = String(row.type ?? '');
  if (type === 'highest_risk_grade') {
    return [
      { label: 'Grade', value: String(num(row.grade)) },
      { label: 'At risk', value: num(row.at_risk_students).toLocaleString() },
    ];
  }
  if (type === 'weakest_domain') {
    return [
      { label: 'Avg progress', value: `${num(row.avg_progress)}%` },
      { label: 'Enrolled', value: num(row.enrolled_students).toLocaleString() },
      { label: 'Counted from', value: `${num(row.minimum_enrolled).toLocaleString()} students` },
    ];
  }
  if (type === 'engagement_change') {
    const currentWindow = periodLabel(
      typeof row.from === 'string' ? row.from : undefined,
      typeof row.to === 'string' ? row.to : undefined,
      '',
    );
    const previousWindow = periodLabel(
      typeof row.previous_from === 'string' ? row.previous_from : undefined,
      typeof row.previous_to === 'string' ? row.previous_to : undefined,
      '',
    );
    return [
      {
        label: 'This period',
        value: currentWindow
          ? `${num(row.current_count).toLocaleString()} · ${currentWindow}`
          : num(row.current_count).toLocaleString(),
      },
      {
        label: 'Previous',
        value: previousWindow
          ? `${num(row.previous_count).toLocaleString()} · ${previousWindow}`
          : num(row.previous_count).toLocaleString(),
      },
    ];
  }
  if (type === 'certificates') {
    const currentYear = String(row.academic_year_label || shortYear(row.academic_year) || 'This year');
    const previousYear = shortYear(row.previous_academic_year) || 'Last year';
    return [
      { label: currentYear, value: num(row.count).toLocaleString() },
      { label: previousYear, value: num(row.previous_count).toLocaleString() },
    ];
  }
  if (type === 'risk_reason') {
    const reasons = Array.isArray(row.reasons) ? row.reasons : [];
    const facts = reasons
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item) => ({
        label: String(item.label ?? 'Reason'),
        value: num(item.students).toLocaleString(),
      }))
      .filter((item) => item.label);
    if (facts.length > 0) return facts;
    const label = String(row.reason_label ?? '');
    if (!label) return [];
    return [{ label, value: num(row.at_risk_students).toLocaleString() }];
  }
  return [];
}

function periodLabel(from?: string, to?: string, fallback = 'Selected period'): string {
  if (from && to) return `${formatDay(from)} – ${formatDay(to)}`;
  return fallback;
}

function mapAssessmentPerformance(
  body: Record<string, unknown> | null,
): SchoolDashboardSnapshot['assessmentByGrade'] | null {
  if (!body || typeof body !== 'object') return null;
  const grades = (Array.isArray(body.grades) ? body.grades : []).filter(
    (row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object',
  );
  const range = (body.range ?? {}) as Record<string, unknown>;
  return {
    labels: grades.map((row) => `Grade ${num(row.grade)}`),
    values: grades.map((row) => num(row.assessment_performance)),
    schoolAvg: num(body.assessment_performance),
    deltaPp: nullableNum(body.change_pp),
    comparisonLabel: periodLabel(
      typeof range.previous_from === 'string' ? range.previous_from : undefined,
      typeof range.previous_to === 'string' ? range.previous_to : undefined,
      '',
    ),
  };
}

function dashboardRequestKey(filters: DashboardFilters): string {
  return [filters.academicYear, filters.grade, filters.section, filters.range].join('|');
}

export type AttentionListResult = {
  attentionStudents: AttentionStudent[];
  attentionCounts: {
    all: number;
    lowProgress: number;
    lowAssessment: number;
    lowActivity: number;
  };
  attentionTotal: number;
};

function attentionRequestKey(filters: DashboardFilters): string {
  return [
    filters.academicYear,
    filters.grade,
    filters.section,
    filters.range,
    filters.attention ?? 'all',
    filters.attentionPage ?? 1,
    filters.attentionLimit ?? 5,
  ].join('|');
}

const attentionInflight = new Map<string, Promise<AttentionListResult>>();

export function loadAttentionStudents(filters: DashboardFilters): Promise<AttentionListResult> {
  const key = attentionRequestKey(filters);
  const existing = attentionInflight.get(key);
  if (existing) return existing;

  const promise = fetchAttentionStudents(filters).finally(() => {
    window.setTimeout(() => {
      if (attentionInflight.get(key) === promise) attentionInflight.delete(key);
    }, 1500);
  });
  attentionInflight.set(key, promise);
  return promise;
}

async function fetchAttentionStudents(filters: DashboardFilters): Promise<AttentionListResult> {
  const attention = filters.attention ?? 'all';
  const attentionPage = filters.attentionPage ?? 1;
  const attentionLimit = filters.attentionLimit ?? 5;
  const attentionQs = queryString(filters, {
    attention,
    page: attentionPage,
    limit: attentionLimit,
  });
  const attentionList = await getJson<Record<string, unknown>>(
    `/students-requiring-attention${attentionQs}`,
  );
  const counts = (attentionList.counts ?? {}) as Record<string, unknown>;
  const pagination = (attentionList.pagination ?? {}) as Record<string, unknown>;
  return {
    attentionStudents: (Array.isArray(attentionList.students) ? attentionList.students : [])
      .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
      .map(mapStudent),
    attentionCounts: {
      all: num(counts.all),
      lowProgress: num(counts.low_progress),
      lowAssessment: num(counts.low_assessment),
      lowActivity: num(counts.low_activity),
    },
    attentionTotal: num(pagination.total ?? counts.all),
  };
}

export type TopStudentsResult = {
  students: TopStudent[];
  total: number;
};

function mapTopStudent(row: Record<string, unknown>): TopStudent {
  const section = row.section;
  return {
    id: String(row.user_id ?? ''),
    name: String(row.name ?? 'Student'),
    grade: num(row.grade),
    section: section == null || String(section).trim() === '' ? '—' : String(section),
    progress: num(row.progress),
    assessment: nullableNum(row.assessment),
  };
}

function topRequestKey(filters: DashboardFilters): string {
  return [
    filters.academicYear,
    filters.grade,
    filters.section,
    filters.range,
    filters.topPage ?? 1,
    filters.topLimit ?? 8,
  ].join('|');
}

const topInflight = new Map<string, Promise<TopStudentsResult>>();

export function loadTopStudents(filters: DashboardFilters): Promise<TopStudentsResult> {
  const key = topRequestKey(filters);
  const existing = topInflight.get(key);
  if (existing) return existing;

  const promise = fetchTopStudents(filters).finally(() => {
    window.setTimeout(() => {
      if (topInflight.get(key) === promise) topInflight.delete(key);
    }, 1500);
  });
  topInflight.set(key, promise);
  return promise;
}

async function fetchTopStudents(filters: DashboardFilters): Promise<TopStudentsResult> {
  const page = filters.topPage ?? 1;
  const limit = filters.topLimit ?? 8;
  const topList = await getJson<Record<string, unknown>>(
    `/top-performing-students${queryString(filters, { page, limit })}`,
  );
  const pagination = (topList.pagination ?? {}) as Record<string, unknown>;
  return {
    students: (Array.isArray(topList.students) ? topList.students : [])
      .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
      .map(mapTopStudent),
    total: num(pagination.total),
  };
}

const dashboardInflight = new Map<string, Promise<SchoolDashboardSnapshot>>();

export function loadSchoolDashboard(filters: DashboardFilters): Promise<SchoolDashboardSnapshot> {
  const key = dashboardRequestKey(filters);
  const existing = dashboardInflight.get(key);
  if (existing) return existing;

  const promise = fetchSchoolDashboard(filters).finally(() => {
    window.setTimeout(() => {
      if (dashboardInflight.get(key) === promise) dashboardInflight.delete(key);
    }, 1500);
  });
  dashboardInflight.set(key, promise);
  return promise;
}

async function fetchSchoolDashboard(filters: DashboardFilters): Promise<SchoolDashboardSnapshot> {
  const qs = queryString(filters);
  const gradeSelected = filters.grade !== 'all';

  const [
    enrolled,
    active,
    risk,
    certificates,
    trend,
    progress,
    engagementStatus,
    content,
    domains,
    grades,
    sections,
    chapter,
    insights,
    assessmentPerformance,
  ] = await Promise.all([
    getJson<Record<string, unknown>>(`/enrolled-students${qs}`),
    getJson<Record<string, unknown>>(`/active-students${qs}`),
    getJson<Record<string, unknown>>(`/student-risk${qs}`),
    getJson<Record<string, unknown>>(`/certificates-earned${qs}`),
    getJson<Record<string, unknown>>(`/student-engagement-trend${qs}`),
    getJson<Record<string, unknown>>(`/average-learning-progress${qs}`),
    getJson<Record<string, unknown>>(`/student-engagement-status${qs}`),
    getJson<Record<string, unknown>>(`/content-engagement${qs}`),
    getJson<Record<string, unknown>>(`/domain-wise-performance${qs}`),
    getJson<Record<string, unknown>>(`/grade-wise-overview${qs}`),
    gradeSelected
      ? getJson<Record<string, unknown>>(`/section-wise-overview${qs}`)
      : Promise.resolve(null),
    getJson<Record<string, unknown>>(`/chapter-status${qs}`),
    getJson<Record<string, unknown>>(`/key-insights${qs}`),
    // The card can fall back to the grade rows, so this one failing shouldn't blank the dashboard.
    getJson<Record<string, unknown>>(`/assessment-performance${qs}`).catch(() => null),
  ]);

  const via = (enrolled.enrolled_via ?? {}) as Record<string, unknown>;
  const enrolledTotal = num(enrolled.total);
  const activeTotal = num(active.total);
  const needs = (risk.needs_attention ?? {}) as Record<string, unknown>;
  const atRisk = (risk.at_risk ?? {}) as Record<string, unknown>;
  const activeComparison = signedChange((active.comparison ?? null) as Comparison);
  const needsComparison = signedChange((needs.comparison ?? null) as Comparison);
  const riskComparison = signedChange((atRisk.comparison ?? null) as Comparison);
  const certificateComparisonRaw = (certificates.comparison ?? {}) as Record<string, unknown>;
  const certificateComparison = signedChange(
    certificates.comparison && typeof certificates.comparison === 'object'
      ? (certificates.comparison as Comparison)
      : null,
  );

  const trendBuckets = Array.isArray(trend.buckets) ? trend.buckets : [];
  const progressPoints = Array.isArray(progress.points) ? progress.points : [];
  const weeks = Array.isArray(engagementStatus.weeks) ? engagementStatus.weeks : [];
  const contentVideos = (content.videos_watched ?? {}) as Record<string, unknown>;
  const contentEbooks = (content.ebook_opens ?? {}) as Record<string, unknown>;
  const contentDiy = (content.diy_submissions ?? {}) as Record<string, unknown>;
  const chapterCompleted = (chapter.completed ?? {}) as Record<string, unknown>;
  const chapterProgress = (chapter.in_progress ?? {}) as Record<string, unknown>;
  const chapterNotStarted = (chapter.not_started ?? {}) as Record<string, unknown>;
  const contentRange = (content.range ?? {}) as Record<string, unknown>;
  const filtersEcho = (enrolled.filters ?? {}) as Record<string, unknown>;

  const gradeRows = (Array.isArray(grades.grades) ? grades.grades : [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map(mapGrade);
  const assessmentWeight = gradeRows.reduce((sum, row) => sum + row.enrolled, 0);
  const schoolAssessment =
    assessmentWeight > 0
      ? Math.round(
          gradeRows.reduce((sum, row) => sum + (row.avgAssessment ?? 0) * row.enrolled, 0) /
            assessmentWeight,
        )
      : 0;
  const assessmentByGrade = mapAssessmentPerformance(assessmentPerformance) ?? {
    labels: gradeRows.map((row) => row.label),
    values: gradeRows.map((row) => row.avgAssessment ?? 0),
    schoolAvg: schoolAssessment,
    deltaPp: null,
  };

  const insightRows = (Array.isArray(insights.insights) ? insights.insights : [])
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map((row, index) => ({
      id: String(row.type ?? index),
      tone: insightTone(String(row.type ?? ''), typeof row.direction === 'string' ? row.direction : undefined),
      text: String(row.message ?? ''),
      facts: insightFacts(row),
    }));

  const currentFrom = typeof filtersEcho.from_date === 'string' ? filtersEcho.from_date : undefined;
  const currentTo = typeof filtersEcho.to_date === 'string' ? filtersEcho.to_date : undefined;
  const previousFrom = typeof contentRange.previous_from === 'string' ? contentRange.previous_from : undefined;
  const previousTo = typeof contentRange.previous_to === 'string' ? contentRange.previous_to : undefined;

  return {
    academicYear: filters.academicYear,
    gradeFilter: filters.grade,
    sectionFilter: filters.section,
    rangeDays: filters.range === '7' ? 7 : 30,
    currentPeriodLabel: periodLabel(currentFrom, currentTo, filters.range === '7' ? 'Last 7 days' : 'Last 30 days'),
    comparisonPeriodLabel: periodLabel(previousFrom, previousTo, 'Previous period'),
    lastUpdated: new Date().toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    enrolled: enrolledTotal,
    viaClassCodes: num(via.class_code),
    viaSchoolInvite: num(via.invite_link),
    enrolledDeltaPct: null,
    active: activeTotal,
    activePct: enrolledTotal > 0 ? Math.round((activeTotal / enrolledTotal) * 100) : 0,
    activeDeltaPct: activeComparison,
    needsAttention: num(needs.total),
    needsAttentionPct: num(needs.percentage),
    needsAttentionDeltaPct: needsComparison,
    atRisk: num(atRisk.total),
    atRiskPct: num(atRisk.percentage),
    atRiskDeltaPct: riskComparison,
    certificates: num(certificates.total),
    certificatesDeltaPct: certificateComparison,
    certificatesPrevious:
      certificateComparisonRaw.previous_total == null ? null : num(certificateComparisonRaw.previous_total),
    certificatesComparisonLabel: periodLabel(
      typeof certificateComparisonRaw.previous_from === 'string' ? certificateComparisonRaw.previous_from : undefined,
      typeof certificateComparisonRaw.previous_to === 'string' ? certificateComparisonRaw.previous_to : undefined,
      '',
    ),
    engagementTrend: {
      labels: trendBuckets.map((bucket) => formatDay(String((bucket as { date?: string }).date ?? ''))),
      active: trendBuckets.map((bucket) => num((bucket as { active_students?: unknown }).active_students)),
      inactive: trendBuckets.map((bucket) => num((bucket as { inactive_students?: unknown }).inactive_students)),
    },
    progressTrend: {
      labels: progressPoints.map((point) => formatDay(String((point as { date?: string }).date ?? ''))),
      values: progressPoints.map((point) => num((point as { average_progress?: unknown }).average_progress)),
      deltaPp: 0,
    },
    gradeOverview: gradeRows,
    domainOverview: (Array.isArray(domains.domains) ? domains.domains : [])
      .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
      .map(mapDomain),
    sectionOverview: sections
      ? (Array.isArray(sections.sections) ? sections.sections : [])
          .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
          .map(mapSection)
      : [],
    content: {
      videos: num(contentVideos.count),
      videosDeltaPct: signedChange(contentVideos as Comparison) ?? 0,
      ebooks: num(contentEbooks.count),
      ebooksDeltaPct: signedChange(contentEbooks as Comparison) ?? 0,
      diy: num(contentDiy.count),
      diyDeltaPct: signedChange(contentDiy as Comparison) ?? 0,
      assessments: 0,
      assessmentsDeltaPct: 0,
    },
    chapterStatus: {
      completedPct: num(chapterCompleted.percentage),
      inProgressPct: num(chapterProgress.percentage),
      notStartedPct: num(chapterNotStarted.percentage),
    },
    assessmentByGrade,
    attentionStudents: [],
    attentionCounts: { all: 0, lowProgress: 0, lowAssessment: 0, lowActivity: 0 },
    attentionTotal: 0,
    topStudents: [],
    engagementStatus: {
      labels: weeks.map((week) => String((week as { label?: string }).label ?? '')),
      returning: weeks.map((week) => num(((week as { returning?: { count?: unknown } }).returning ?? {}).count)),
      newlyActive: weeks.map((week) => num(((week as { newly_active?: { count?: unknown } }).newly_active ?? {}).count)),
      noLongerActive: weeks.map((week) =>
        num(((week as { no_longer_active?: { count?: unknown } }).no_longer_active ?? {}).count),
      ),
    },
    platformTime: {
      totalHours: 0,
      totalDeltaPct: 0,
      avgHoursPerActive: 0,
      avgDeltaPct: 0,
    },
    insights: insightRows,
  };
}

export type PlatformUsageStudent = {
  id: string;
  name: string;
  grade: number;
  section: string;
  todayMinutes: number;
  periodMinutes: number;
  activeNow: boolean;
};

export type PlatformUsageList = {
  activeNowCount: number;
  todayMinutes: number;
  periodMinutes: number;
  averageMinutes: number;
  students: PlatformUsageStudent[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

function mapUsageStudent(row: Record<string, unknown>): PlatformUsageStudent {
  const section = row.section;
  return {
    id: String(row.user_id ?? ''),
    name: String(row.name ?? 'Student'),
    grade: num(row.grade),
    section: section == null || String(section).trim() === '' ? '—' : String(section),
    todayMinutes: num(row.today_active_minutes),
    periodMinutes: num(row.period_active_minutes),
    activeNow: row.active_now === true,
  };
}

export function loadPlatformUsage(
  filters: DashboardFilters,
  page = 1,
  limit = 5,
): Promise<PlatformUsageList> {
  return getJson<Record<string, unknown>>(
    `/platform-usage${queryString(filters, { page, limit })}`,
  ).then((body) => {
    const today = (body.today ?? {}) as Record<string, unknown>;
    const period = (body.period ?? {}) as Record<string, unknown>;
    const pagination = (body.pagination ?? {}) as Record<string, unknown>;
    return {
      activeNowCount: num(body.active_now_count),
      todayMinutes: num(today.active_minutes),
      periodMinutes: num(period.active_minutes),
      averageMinutes: num(period.average_active_minutes_per_student),
      students: (Array.isArray(body.students) ? body.students : [])
        .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
        .map(mapUsageStudent),
      page: num(pagination.page) || page,
      limit: num(pagination.limit) || limit,
      total: num(pagination.total),
      totalPages: num(pagination.total_pages),
    };
  });
}
