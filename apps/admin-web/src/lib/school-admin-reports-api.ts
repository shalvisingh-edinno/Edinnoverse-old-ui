/**
 * School Admin reports — GET /api/v1/school/reports/*
 * The body is the object itself, not an LMS { success, data } envelope.
 * School admin and teacher are scoped by the token. Super admin sends school_id.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';
import { toDashboardSession } from '@/lib/school-admin-dashboard-api';

export type ReportQuery = {
  academicYear: string;
  /** "all" or a grade from 6 to 12. */
  grade: string;
  /** "all" or a section name. "6|A" is accepted and sent as section A (and grade 6 when grade is all). */
  section: string;
  /** "all" omits dates. "7" and "30" send that window. "custom" uses fromDate and toDate. */
  range: string;
  fromDate?: string;
  toDate?: string;
};

export type GradeReportRow = {
  grade: number;
  section: string | null;
  enrolled: number;
  active: number;
  inactive: number;
  activePercentage: number;
  averageLearningProgress: number;
  certificates: number;
  videosWatched: number;
  watchSeconds: number;
  ebooksOpened: number;
  diySubmissions: number;
};

export type DomainReportRow = {
  domainId: string;
  domain: string;
  enrolled: number;
  active: number;
  inactive: number;
  platformRetention: number;
  watchSeconds: number;
  ebooksOpened: number;
  diySubmissions: number;
  overallLearningProgress: number;
  certificates: number;
};

export type GradeWiseReport = {
  schoolId: string;
  rows: GradeReportRow[];
};

export type DomainWiseReport = {
  schoolId: string;
  domains: DomainReportRow[];
};

function schoolUrl(path: string): string {
  const base = getApiBaseUrl().replace(/\/$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}/school/reports${normalized}`;
}

function readJson(value: string | null): Record<string, unknown> | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function tokenPayload(): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null;
  const token = window.localStorage.getItem('access_token');
  if (!token) return null;
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const padded = part.replace(/-/g, '+').replace(/_/g, '/');
    const parsed = JSON.parse(atob(padded)) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function roleSlug(): string {
  const user = readJson(typeof window !== 'undefined' ? window.localStorage.getItem('user') : null);
  const role = user?.role;
  const fromRole =
    role && typeof role === 'object'
      ? String((role as { slug?: unknown }).slug ?? '')
      : typeof role === 'string'
        ? role
        : '';
  const detail = user?.role_detail;
  const fromDetail =
    detail && typeof detail === 'object' ? String((detail as { slug?: unknown }).slug ?? '') : '';
  const claim = tokenPayload();
  const fromToken = String(claim?.role ?? claim?.user_type ?? claim?.role_slug ?? '');
  return (fromDetail || fromRole || fromToken).toLowerCase();
}

function superAdminSchoolId(): string | null {
  if (!roleSlug().includes('super')) return null;
  if (typeof window === 'undefined') return null;
  const fromUrl = new URLSearchParams(window.location.search).get('school_id');
  if (fromUrl?.trim()) return fromUrl.trim();
  const user = readJson(window.localStorage.getItem('user'));
  const stored = user?.school_id ?? user?.schoolId;
  return typeof stored === 'string' && stored.trim() ? stored.trim() : null;
}

function utcDay(offsetDays: number): string {
  const now = new Date();
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  day.setUTCDate(day.getUTCDate() + offsetDays);
  return day.toISOString().slice(0, 10);
}

function reportQueryString(query: ReportQuery): string {
  const params = new URLSearchParams();
  const session = toDashboardSession(query.academicYear);
  if (session) params.set('session', session);

  let grade = query.grade !== 'all' && /^\d+$/.test(query.grade) ? query.grade : '';
  let section = '';
  const rawSection = query.section.trim();
  if (rawSection && rawSection !== 'all') {
    if (rawSection.includes('|')) {
      const [gradePart, sectionPart] = rawSection.split('|');
      if (!grade && gradePart && /^\d+$/.test(gradePart)) grade = gradePart;
      section = (sectionPart ?? '').trim();
    } else {
      section = rawSection;
    }
  }
  if (grade) params.set('grade', grade);
  if (section) params.set('section', section);

  if (query.range === '7' || query.range === '30') {
    const days = query.range === '7' ? 7 : 30;
    params.set('from_date', utcDay(-(days - 1)));
    params.set('to_date', utcDay(0));
  } else if (query.range === 'custom' && query.fromDate && query.toDate) {
    params.set('from_date', query.fromDate);
    params.set('to_date', query.toDate);
  }

  const schoolId = superAdminSchoolId();
  if (schoolId) params.set('school_id', schoolId);

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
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

function num(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(schoolUrl(path), { headers: authHeaders() });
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
    throw new Error(apiErrorMessage(body, `Report request failed (${res.status})`));
  }
  return body as T;
}

function mapGradeRow(raw: Record<string, unknown>): GradeReportRow {
  const section = raw.section == null || raw.section === '' ? null : String(raw.section);
  return {
    grade: num(raw.grade),
    section,
    enrolled: num(raw.enrolled_students),
    active: num(raw.active_students),
    inactive: num(raw.inactive_students),
    activePercentage: num(raw.active_percentage),
    averageLearningProgress: num(raw.average_learning_progress),
    certificates: num(raw.certificates_earned),
    videosWatched: num(raw.videos_watched),
    watchSeconds: num(raw.video_watch_duration_seconds),
    ebooksOpened: num(raw.ebooks_opened),
    diySubmissions: num(raw.diy_submissions),
  };
}

function mapDomainRow(raw: Record<string, unknown>): DomainReportRow {
  return {
    domainId: String(raw.domain_id ?? ''),
    domain: String(raw.domain ?? 'Domain'),
    enrolled: num(raw.enrolled_students),
    active: num(raw.active_students),
    inactive: num(raw.inactive_students),
    platformRetention: num(raw.platform_retention),
    watchSeconds: num(raw.video_watch_duration_seconds),
    ebooksOpened: num(raw.ebooks_opened),
    diySubmissions: num(raw.diy_submissions),
    overallLearningProgress: num(raw.overall_learning_progress),
    certificates: num(raw.certificates_earned),
  };
}

export function loadGradeWiseReport(query: ReportQuery): Promise<GradeWiseReport> {
  return getJson<Record<string, unknown>>(`/grade-wise${reportQueryString(query)}`).then((body) => ({
    schoolId: String(body.school_id ?? ''),
    rows: Array.isArray(body.rows)
      ? body.rows
          .map((row) => mapGradeRow(row as Record<string, unknown>))
          .filter((row) => Boolean(row.section?.trim()))
      : [],
  }));
}

export function loadDomainWiseReport(query: ReportQuery): Promise<DomainWiseReport> {
  return getJson<Record<string, unknown>>(`/domain-wise${reportQueryString(query)}`).then((body) => ({
    schoolId: String(body.school_id ?? ''),
    domains: Array.isArray(body.domains)
      ? body.domains.map((row) => mapDomainRow(row as Record<string, unknown>))
      : [],
  }));
}

/** 54000 seconds is 15 hours. */
export function formatWatchSeconds(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hours === 0) return `${mins} mins`;
  return `${hours} hrs ${mins} mins`;
}
