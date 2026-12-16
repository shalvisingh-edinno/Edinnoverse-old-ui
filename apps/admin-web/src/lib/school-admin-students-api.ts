/**
 * School Admin Student Management — `/api/v1/school/students`.
 * Success body is the JSON itself. School Admin does not send school_id.
 * Super Admin sends `school_id` from the selected school.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';

export type FilterOption = {
  value: string;
  label: string;
};

export type StudentFilters = {
  academicYear: string;
  academicYearLabel: string;
  academicYears: FilterOption[];
  grades: FilterOption[];
  sections: FilterOption[];
  statuses: FilterOption[];
};

export type DirectoryStudent = {
  id: string;
  name: string;
  email: string;
  grade: number | null;
  gradeLabel: string;
  section: string;
  enrolmentStatus: string;
  enrolmentStatusLabel: string;
  source: string;
  sourceLabel: string;
  activityStatus: string;
  activityStatusLabel: string;
  learningProgress: string;
  assessment: string;
  certificates: string;
  videosWatched: string;
  watchDuration: string;
  ebookOpens: string;
  diySubmissions: string;
  lastLogin: string;
  canTransfer: boolean;
  actions: string[];
  action: string;
  invitationExpiresAt: string | null;
  resendAvailableInSeconds: number;
};

export type StudentListQuery = {
  academicYear?: string;
  grade?: string;
  section?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export type StudentListResult = {
  items: DirectoryStudent[];
  total: number;
  page: number;
  limit: number;
};

export type StudentInviteResult = {
  id: string;
  message: string;
  emailSent: boolean;
  inviteWebLink?: string;
  enrolmentStatusLabel: string;
};

export type StudentImportRow = {
  row: number;
  name: string;
  email: string;
  status: string;
  message: string;
  id?: string;
};

export type StudentImportResult = {
  imported: number;
  failed: number;
  message: string;
  rows: StudentImportRow[];
};

export type PromotionItem = {
  id: string;
  name: string;
  currentLabel: string;
  destinationLabel: string;
  certificate: string;
  eligibility: string;
  eligible: boolean;
  reason: string | null;
};

export type PromotionPreview = {
  academicYear: string;
  academicYearLabel: string;
  currentGrade: number;
  currentSection: string;
  destinationGrade: number;
  destinationSection: string;
  currentLabel: string;
  destinationLabel: string;
  routeLabel: string;
  canPromote: boolean;
  grade12Blocked: boolean;
  message: string;
  reversalWindowHours: number;
  undoAvailable: boolean;
  undoExpiresAt: string | null;
  eligibleCount: number;
  excludedCount: number;
  items: PromotionItem[];
};

export type PromotionConfirmResult = {
  batchId: string;
  promoted: number;
  excluded: number;
  routeLabel: string;
  undoExpiresAt: string | null;
  message: string;
};

export type TransferDestination = {
  classroomId: string;
  grade: number;
  section: string;
  label: string;
};

export type TransferOptions = {
  id: string;
  name: string;
  email: string;
  subtitle: string;
  currentLabel: string;
  currentGrade: number | null;
  currentSection: string;
  academicYear: string;
  academicYearLabel: string;
  destinations: TransferDestination[];
};

export type TransferResult = {
  id: string;
  name: string;
  fromLabel: string;
  toLabel: string;
  message: string;
};

export type ResendInviteResult = {
  message: string;
  emailSent: boolean;
  inviteWebLink?: string;
  resendAvailableInSeconds: number;
  enrolmentStatusLabel: string;
};

function schoolUrl(path: string): string {
  const base = getApiBaseUrl().replace(/\/$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}/school${normalized}`;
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
    const json = atob(padded);
    const parsed = JSON.parse(json) as unknown;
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

function withSchool(path: string): string {
  const schoolId = superAdminSchoolId();
  if (!schoolId) return path;
  const join = path.includes('?') ? '&' : '?';
  return `${path}${join}school_id=${encodeURIComponent(schoolId)}`;
}

function authHeaders(json = true): HeadersInit {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('access_token') : null;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (json) headers['Content-Type'] = 'application/json';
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

async function readBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(schoolUrl(withSchool(path)), {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
  });
  const body = await readBody(res);
  if (!res.ok) {
    sessionRejected(res.status);
    throw new Error(apiErrorMessage(body, `Request failed (${res.status})`));
  }
  return body as T;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function text(value: unknown, fallback = ''): string {
  if (value == null) return fallback;
  return String(value);
}

function na(value: unknown): string {
  if (value == null || value === '') return 'NA';
  return String(value);
}

/** API academic year accepts `2024-25` or `2024-2025`. Screen labels may use an en dash. */
export function toApiAcademicYear(year: string): string {
  return year.replace(/[–—]/g, '-').replace(/\s/g, '');
}

function filterOptions(raw: unknown): FilterOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => ({
      value: text(item.value),
      label: text(item.label, text(item.value)),
    }));
}

function normalizeStudent(raw: Record<string, unknown>): DirectoryStudent {
  const actions = Array.isArray(raw.actions) ? raw.actions.map((item) => String(item)) : [];
  const action =
    typeof raw.action === 'string' && raw.action.trim()
      ? raw.action
      : actions.join(' | ');
  return {
    id: text(raw.id),
    name: text(raw.name),
    email: text(raw.email),
    grade: raw.grade == null || raw.grade === '' ? null : Number(raw.grade),
    gradeLabel: text(raw.grade_label),
    section: text(raw.section),
    enrolmentStatus: text(raw.enrolment_status),
    enrolmentStatusLabel: text(raw.enrolment_status_label),
    source: text(raw.source),
    sourceLabel: text(raw.source_label),
    activityStatus: text(raw.activity_status),
    activityStatusLabel: text(raw.activity_status_label),
    learningProgress: na(raw.learning_progress),
    assessment: na(raw.assessment),
    certificates: na(raw.certificates),
    videosWatched: na(raw.videos_watched),
    watchDuration: na(raw.watch_duration),
    ebookOpens: na(raw.ebook_opens),
    diySubmissions: na(raw.diy_submissions),
    lastLogin: na(raw.last_login),
    canTransfer: Boolean(raw.can_transfer) || actions.includes('Transfer'),
    actions,
    action,
    invitationExpiresAt: raw.invitation_expires_at == null ? null : text(raw.invitation_expires_at),
    resendAvailableInSeconds: Math.max(0, Number(raw.resend_available_in_seconds ?? 0) || 0),
  };
}

function listParams(query: StudentListQuery, paging: boolean): string {
  const params = new URLSearchParams();
  if (query.academicYear) params.set('academic_year', toApiAcademicYear(query.academicYear));
  if (query.grade && query.grade !== 'all') params.set('grade', query.grade);
  if (query.section && query.section !== 'all') params.set('section', query.section);
  if (query.status && query.status !== 'all') params.set('status', query.status);
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (paging) {
    params.set('page', String(query.page ?? 1));
    params.set('limit', String(query.limit ?? 20));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

function normalizeImport(data: Record<string, unknown>): StudentImportResult {
  const rows = Array.isArray(data.rows) ? data.rows : [];
  return {
    imported: Number(data.imported ?? 0) || 0,
    failed: Number(data.failed ?? 0) || 0,
    message: text(data.message, 'Import finished.'),
    rows: rows
      .map((item) => asRecord(item))
      .filter((item): item is Record<string, unknown> => Boolean(item))
      .map((item) => ({
        row: Number(item.row ?? 0) || 0,
        name: text(item.name),
        email: text(item.email),
        status: text(item.status),
        message: text(item.message),
        id: item.id == null ? undefined : text(item.id),
      })),
  };
}

function filenameFromDisposition(header: string | null): string {
  if (!header) return 'students.xlsx';
  const match = /filename\*?=(?:UTF-8''|")?([^";]+)/i.exec(header);
  if (!match?.[1]) return 'students.xlsx';
  return decodeURIComponent(match[1].replace(/"/g, '').trim()) || 'students.xlsx';
}

export function hasStudentApiSession(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem('access_token'));
}

export const schoolStudentsApi = {
  async filters(query: { academicYear?: string; grade?: string } = {}): Promise<StudentFilters> {
    const params = new URLSearchParams();
    if (query.academicYear) params.set('academic_year', toApiAcademicYear(query.academicYear));
    if (query.grade && query.grade !== 'all') params.set('grade', query.grade);
    const qs = params.toString();
    const data = await request<Record<string, unknown>>(`/students/filters${qs ? `?${qs}` : ''}`);
    return {
      academicYear: text(data.academic_year),
      academicYearLabel: text(data.academic_year_label, text(data.academic_year)),
      academicYears: filterOptions(data.academic_years),
      grades: filterOptions(data.grades),
      sections: filterOptions(data.sections),
      statuses: filterOptions(data.statuses),
    };
  },

  async list(query: StudentListQuery = {}): Promise<StudentListResult> {
    const data = await request<Record<string, unknown>>(`/students${listParams(query, true)}`);
    const items = Array.isArray(data.items) ? data.items : [];
    return {
      items: items
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
        .map(normalizeStudent),
      total: Number(data.total ?? 0) || 0,
      page: Number(data.page ?? query.page ?? 1) || 1,
      limit: Number(data.limit ?? query.limit ?? 20) || 20,
    };
  },

  async get(studentId: string, academicYear?: string): Promise<DirectoryStudent> {
    const params = new URLSearchParams();
    if (academicYear) params.set('academic_year', toApiAcademicYear(academicYear));
    const qs = params.toString();
    const data = await request<Record<string, unknown>>(
      `/students/${encodeURIComponent(studentId)}${qs ? `?${qs}` : ''}`,
    );
    return normalizeStudent(data);
  },

  async exportFile(query: StudentListQuery = {}): Promise<void> {
    const res = await fetch(schoolUrl(withSchool(`/students/export${listParams(query, false)}`)), {
      headers: authHeaders(false),
    });
    if (!res.ok) {
      const body = await readBody(res);
      sessionRejected(res.status);
      throw new Error(apiErrorMessage(body, `Export failed (${res.status})`));
    }
    const blob = await res.blob();
    const filename = filenameFromDisposition(res.headers.get('Content-Disposition'));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  async invite(input: {
    name: string;
    email: string;
    grade: number;
    section: string;
    academicYear?: string;
  }): Promise<StudentInviteResult> {
    const data = await request<Record<string, unknown>>('/students/invite', {
      method: 'POST',
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        grade: input.grade,
        section: input.section,
        ...(input.academicYear ? { academic_year: toApiAcademicYear(input.academicYear) } : {}),
      }),
    });
    return {
      id: text(data.id),
      message: text(data.message, 'Invitation sent.'),
      emailSent: data.email_sent !== false,
      inviteWebLink: typeof data.invite_web_link === 'string' ? data.invite_web_link : undefined,
      enrolmentStatusLabel: text(data.enrolment_status_label, 'Invitation Sent'),
    };
  },

  async resend(studentId: string): Promise<ResendInviteResult> {
    const data = await request<Record<string, unknown>>(
      `/students/${encodeURIComponent(studentId)}/invite/resend`,
      { method: 'POST' },
    );
    return {
      message: text(data.message, 'Invitation resent.'),
      emailSent: data.email_sent !== false,
      inviteWebLink: typeof data.invite_web_link === 'string' ? data.invite_web_link : undefined,
      resendAvailableInSeconds: Math.max(0, Number(data.resend_available_in_seconds ?? 0) || 0),
      enrolmentStatusLabel: text(data.enrolment_status_label, 'Invitation Sent'),
    };
  },

  async importCsv(input: { academicYear?: string; csv: string }): Promise<StudentImportResult> {
    const data = await request<Record<string, unknown>>('/students/import', {
      method: 'POST',
      body: JSON.stringify({
        ...(input.academicYear ? { academic_year: toApiAcademicYear(input.academicYear) } : {}),
        csv: input.csv,
      }),
    });
    return normalizeImport(data);
  },

  async importFile(input: { academicYear?: string; file: File }): Promise<StudentImportResult> {
    const form = new FormData();
    form.append('file', input.file);
    if (input.academicYear) form.append('academic_year', toApiAcademicYear(input.academicYear));
    const schoolId = superAdminSchoolId();
    if (schoolId) form.append('school_id', schoolId);
    const res = await fetch(schoolUrl(withSchool('/students/import/file')), {
      method: 'POST',
      headers: authHeaders(false),
      body: form,
    });
    const body = await readBody(res);
    if (!res.ok) {
      sessionRejected(res.status);
      throw new Error(apiErrorMessage(body, `Import failed (${res.status})`));
    }
    return normalizeImport(asRecord(body) ?? {});
  },

  async promotionPreview(query: {
    academicYear?: string;
    currentGrade: number;
    currentSection: string;
    destinationGrade: number;
    destinationSection: string;
  }): Promise<PromotionPreview> {
    const params = new URLSearchParams();
    if (query.academicYear) params.set('academic_year', toApiAcademicYear(query.academicYear));
    params.set('current_grade', String(query.currentGrade));
    params.set('current_section', query.currentSection);
    params.set('destination_grade', String(query.destinationGrade));
    params.set('destination_section', query.destinationSection);
    const data = await request<Record<string, unknown>>(`/students/promotions?${params.toString()}`);
    const items = Array.isArray(data.items) ? data.items : [];
    return {
      academicYear: text(data.academic_year),
      academicYearLabel: text(data.academic_year_label),
      currentGrade: Number(data.current_grade ?? query.currentGrade),
      currentSection: text(data.current_section, query.currentSection),
      destinationGrade: Number(data.destination_grade ?? query.destinationGrade),
      destinationSection: text(data.destination_section, query.destinationSection),
      currentLabel: text(data.current_label),
      destinationLabel: text(data.destination_label),
      routeLabel: text(data.route_label),
      canPromote: Boolean(data.can_promote),
      grade12Blocked: Boolean(data.grade_12_blocked),
      message: text(data.message),
      reversalWindowHours: Number(data.reversal_window_hours ?? 24) || 24,
      undoAvailable: Boolean(data.undo_available),
      undoExpiresAt: data.undo_expires_at == null ? null : text(data.undo_expires_at),
      eligibleCount: Number(data.eligible_count ?? 0) || 0,
      excludedCount: Number(data.excluded_count ?? 0) || 0,
      items: items
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
        .map((item) => ({
          id: text(item.id),
          name: text(item.name),
          currentLabel: text(item.current_label),
          destinationLabel: text(item.destination_label),
          certificate: text(item.certificate),
          eligibility: text(item.eligibility),
          eligible: Boolean(item.eligible),
          reason: item.reason == null || item.reason === '' ? null : text(item.reason),
        })),
    };
  },

  async confirmPromotion(input: {
    academicYear?: string;
    currentGrade: number;
    currentSection: string;
    destinationGrade: number;
    destinationSection: string;
    studentIds: string[];
  }): Promise<PromotionConfirmResult> {
    const data = await request<Record<string, unknown>>('/students/promotions', {
      method: 'POST',
      body: JSON.stringify({
        ...(input.academicYear ? { academic_year: toApiAcademicYear(input.academicYear) } : {}),
        current_grade: input.currentGrade,
        current_section: input.currentSection,
        destination_grade: input.destinationGrade,
        destination_section: input.destinationSection,
        student_ids: input.studentIds,
      }),
    });
    return {
      batchId: text(data.batch_id),
      promoted: Number(data.promoted ?? 0) || 0,
      excluded: Number(data.excluded ?? 0) || 0,
      routeLabel: text(data.route_label),
      undoExpiresAt: data.undo_expires_at == null ? null : text(data.undo_expires_at),
      message: text(data.message, 'Promotion confirmed.'),
    };
  },

  async undoPromotion(): Promise<{ message: string; reversed: number }> {
    const data = await request<Record<string, unknown>>('/students/promotions/undo', {
      method: 'POST',
    });
    return {
      message: text(data.message, 'Last promotion reversed.'),
      reversed: Number(data.reversed ?? 0) || 0,
    };
  },

  async transferOptions(studentId: string, academicYear?: string): Promise<TransferOptions> {
    const params = new URLSearchParams();
    if (academicYear) params.set('academic_year', toApiAcademicYear(academicYear));
    const qs = params.toString();
    const data = await request<Record<string, unknown>>(
      `/students/${encodeURIComponent(studentId)}/transfer${qs ? `?${qs}` : ''}`,
    );
    const destinations = Array.isArray(data.destinations) ? data.destinations : [];
    return {
      id: text(data.id, studentId),
      name: text(data.name),
      email: text(data.email),
      subtitle: text(data.subtitle),
      currentLabel: text(data.current_label),
      currentGrade: data.current_grade == null || data.current_grade === '' ? null : Number(data.current_grade),
      currentSection: text(data.current_section),
      academicYear: text(data.academic_year),
      academicYearLabel: text(data.academic_year_label),
      destinations: destinations
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
        .map((item) => ({
          classroomId: text(item.classroom_id),
          grade: Number(item.grade ?? 0) || 0,
          section: text(item.section),
          label: text(item.label),
        })),
    };
  },

  async transfer(studentId: string, input: { academicYear?: string; classroomId: string }): Promise<TransferResult> {
    const data = await request<Record<string, unknown>>(
      `/students/${encodeURIComponent(studentId)}/transfer`,
      {
        method: 'POST',
        body: JSON.stringify({
          ...(input.academicYear ? { academic_year: toApiAcademicYear(input.academicYear) } : {}),
          classroom_id: input.classroomId,
        }),
      },
    );
    return {
      id: text(data.id, studentId),
      name: text(data.name),
      fromLabel: text(data.from_label),
      toLabel: text(data.to_label),
      message: text(data.message, 'Student transferred.'),
    };
  },
};

export function promotionSummary(selected: number, excludedCount: number, routeLabel: string): string {
  if (excludedCount > 0) {
    return `${selected} selected · ${excludedCount} excluded (certificate required). ${routeLabel}`;
  }
  return `${selected} selected. ${routeLabel}`;
}

export function formatResendWait(seconds: number): string {
  if (seconds >= 3600) return `${Math.ceil(seconds / 3600)}h`;
  if (seconds >= 60) return `${Math.ceil(seconds / 60)}m`;
  return `${seconds}s`;
}
