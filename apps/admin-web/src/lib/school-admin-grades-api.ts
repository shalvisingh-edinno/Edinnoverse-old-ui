/**
 * School Admin Grade Management — `/api/v1/school/grades`.
 * School admin: school comes from the token. Do not send school_id.
 * Super admin: `school_id` is added when a school is selected.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';

export type AcademicYearOption = {
  value: string;
  label: string;
};

export type AcademicYearsResult = {
  current: string;
  currentLabel: string;
  years: AcademicYearOption[];
};

export type GradeCardActions = {
  edit_capacity: boolean;
  assign_teachers: boolean;
  archive_section: boolean;
  add_sections: boolean;
  archive_grade: boolean;
};

export type GradeSectionCard = {
  kind: 'section';
  id: string;
  grade: number;
  section: string;
  eyebrow: string;
  title: string;
  class_code: string;
  code_label: string;
  status: string;
  status_label: string;
  capacity_label: string;
  capacity: number;
  fill_percent: number;
  capacity_warning: string | null;
  teachers_label: string;
  actions: GradeCardActions;
};

export type GradePoolCard = {
  kind: 'grade_pool';
  id: string;
  grade: number;
  eyebrow: string;
  title: string;
  description: string;
  notes: string[];
  ref_code: string;
  code_label: string;
  status: string;
  status_label: string;
  capacity: number;
  seats_label: string;
  actions: GradeCardActions;
};

export type GradeBoardItem = GradeSectionCard | GradePoolCard;

export type GradeBoard = {
  academicYear: string;
  academicYearLabel: string;
  showArchived: boolean;
  section: string | null;
  grades: number[];
  total: number;
  items: GradeBoardItem[];
};

export type GradeTeacherOption = {
  id: string;
  name: string;
  statusLabel: string;
  assigned: boolean;
};

export type GradeTeachersResult = {
  classroomId: string;
  subtitle: string;
  teachers: GradeTeacherOption[];
};

export type CreateGradeSectionInput = {
  section: string;
  capacity: number;
  sectionCode?: string;
};

function schoolUrl(path: string): string {
  const base = getApiBaseUrl().replace(/\/$/, '');
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${base}/school${normalized}`;
}

function authHeaders(): HeadersInit {
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('access_token') : null;
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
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

/** Super admin must pass the selected school. School admin must not. */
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(schoolUrl(withSchool(path)), {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
  });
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
    sessionRejected(res.status);
    throw new Error(apiErrorMessage(body, `Request failed (${res.status})`));
  }
  return body as T;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function capacityFromLabel(label: string): number {
  const match = label.match(/\/(\d+)/);
  const value = match ? Number(match[1]) : 0;
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function emptyActions(): GradeCardActions {
  return {
    edit_capacity: false,
    assign_teachers: false,
    archive_section: false,
    add_sections: false,
    archive_grade: false,
  };
}

function readActions(raw: unknown): GradeCardActions {
  const row = asRecord(raw);
  return {
    edit_capacity: Boolean(row?.edit_capacity),
    assign_teachers: Boolean(row?.assign_teachers),
    archive_section: Boolean(row?.archive_section),
    add_sections: Boolean(row?.add_sections),
    archive_grade: Boolean(row?.archive_grade),
  };
}

function normalizeItem(raw: unknown): GradeBoardItem | null {
  const row = asRecord(raw);
  if (!row) return null;
  const kind = String(row.kind ?? '');
  const actions = readActions(row.actions);
  if (kind === 'grade_pool') {
    return {
      kind: 'grade_pool',
      id: String(row.id ?? ''),
      grade: Number(row.grade ?? 0),
      eyebrow: String(row.eyebrow ?? ''),
      title: String(row.title ?? ''),
      description: String(row.description ?? ''),
      notes: Array.isArray(row.notes) ? row.notes.map((note) => String(note)) : [],
      ref_code: String(row.ref_code ?? ''),
      code_label: String(row.code_label ?? 'Ref code'),
      status: String(row.status ?? ''),
      status_label: String(row.status_label ?? ''),
      capacity: Number(row.capacity ?? 0) || 0,
      seats_label: String(row.seats_label ?? ''),
      actions: { ...emptyActions(), ...actions },
    };
  }
  if (kind === 'section') {
    return {
      kind: 'section',
      id: String(row.id ?? ''),
      grade: Number(row.grade ?? 0),
      section: String(row.section ?? ''),
      eyebrow: String(row.eyebrow ?? ''),
      title: String(row.title ?? ''),
      class_code: String(row.class_code ?? ''),
      code_label: String(row.code_label ?? 'Class code'),
      status: String(row.status ?? ''),
      status_label: String(row.status_label ?? ''),
      capacity_label: String(row.capacity_label ?? ''),
      capacity: Number(row.capacity) > 0 ? Number(row.capacity) : capacityFromLabel(String(row.capacity_label ?? '')),
      fill_percent: Math.max(0, Math.min(100, Number(row.fill_percent ?? 0) || 0)),
      capacity_warning: typeof row.capacity_warning === 'string' ? row.capacity_warning : null,
      teachers_label: String(row.teachers_label ?? ''),
      actions: { ...emptyActions(), ...actions },
    };
  }
  return null;
}

function messageOf(data: Record<string, unknown>, fallback: string): string {
  return typeof data.message === 'string' && data.message.trim() ? data.message : fallback;
}

export function hasGradeApiSession(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem('access_token'));
}

export const schoolGradesApi = {
  async academicYears(): Promise<AcademicYearsResult> {
    const data = await request<Record<string, unknown>>('/grades/academic-years');
    const years = Array.isArray(data.years) ? data.years : [];
    return {
      current: String(data.current ?? ''),
      currentLabel: String(data.current_label ?? data.current ?? ''),
      years: years
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
        .map((item) => ({
          value: String(item.value ?? ''),
          label: String(item.label ?? item.value ?? ''),
        }))
        .filter((item) => item.value),
    };
  },

  async board(query: {
    academicYear: string;
    showArchived: boolean;
    section?: string;
  }): Promise<GradeBoard> {
    const params = new URLSearchParams();
    params.set('academic_year', query.academicYear);
    params.set('show_archived', query.showArchived ? 'true' : 'false');
    if (query.section?.trim()) params.set('section', query.section.trim());
    const data = await request<Record<string, unknown>>(`/grades/management?${params.toString()}`);
    const items = Array.isArray(data.items) ? data.items : [];
    const grades = Array.isArray(data.grades)
      ? data.grades.map((grade) => Number(grade)).filter((grade) => Number.isFinite(grade))
      : [];
    return {
      academicYear: String(data.academic_year ?? query.academicYear),
      academicYearLabel: String(data.academic_year_label ?? ''),
      showArchived: Boolean(data.show_archived),
      section: typeof data.section === 'string' ? data.section : null,
      grades,
      total: Number(data.total ?? items.length) || items.length,
      items: items.map(normalizeItem).filter((item): item is GradeBoardItem => Boolean(item)),
    };
  },

  async create(input: {
    academicYear: string;
    grade: number;
    capacity?: number;
    sections?: CreateGradeSectionInput[];
  }): Promise<{ message: string }> {
    const sections = input.sections ?? [];
    const body: Record<string, unknown> = {
      academic_year: input.academicYear,
      grade: input.grade,
    };
    if (sections.length === 0) {
      body.capacity = input.capacity;
    } else {
      body.sections = sections.map((row) => ({
        section: row.section,
        capacity: row.capacity,
        ...(row.sectionCode ? { section_code: row.sectionCode } : {}),
      }));
    }
    const data = await request<Record<string, unknown>>('/grades', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return { message: messageOf(data, 'Grade saved.') };
  },

  async updateCapacity(classroomId: string, capacity: number): Promise<{ message: string; subtitle: string }> {
    const data = await request<Record<string, unknown>>(
      `/grades/classrooms/${encodeURIComponent(classroomId)}/capacity`,
      {
        method: 'PATCH',
        body: JSON.stringify({ capacity }),
      },
    );
    return {
      message: messageOf(data, 'Capacity saved.'),
      subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    };
  },

  async teachers(classroomId: string): Promise<GradeTeachersResult> {
    const data = await request<Record<string, unknown>>(
      `/grades/classrooms/${encodeURIComponent(classroomId)}/teachers`,
    );
    const teachers = Array.isArray(data.teachers) ? data.teachers : [];
    return {
      classroomId: String(data.classroom_id ?? classroomId),
      subtitle: String(data.subtitle ?? ''),
      teachers: teachers
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
        .map((item) => ({
          id: String(item.id ?? ''),
          name: String(item.name ?? ''),
          statusLabel: String(item.status_label ?? ''),
          assigned: Boolean(item.assigned),
        }))
        .filter((item) => item.id),
    };
  },

  async saveTeachers(classroomId: string, teacherIds: string[]): Promise<{ message: string }> {
    const data = await request<Record<string, unknown>>(
      `/grades/classrooms/${encodeURIComponent(classroomId)}/teachers`,
      {
        method: 'PUT',
        body: JSON.stringify({ teacher_ids: teacherIds }),
      },
    );
    return { message: messageOf(data, 'Assignments saved.') };
  },

  async archive(classroomId: string): Promise<{ message: string }> {
    const data = await request<Record<string, unknown>>(
      `/grades/classrooms/${encodeURIComponent(classroomId)}/archive`,
      { method: 'POST' },
    );
    return { message: messageOf(data, 'Archived. Data retained for history.') };
  },
};
