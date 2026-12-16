/**
 * School Admin Teacher Management — `/api/v1/school/teachers`.
 * Success body is the JSON itself. School Admin does not send school_id.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';

export type TeacherInvitationStatus = 'invitation_sent' | 'expired' | 'account_activated' | null;

export type SchoolTeacher = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  roleName: string;
  assignments: string[];
  invitationStatus: TeacherInvitationStatus;
  statusLabel: string;
  resendAvailableInSeconds: number;
};

export type TeacherListQuery = {
  page?: number;
  limit?: number;
  search?: string;
  academicYear?: string;
  status?: 'invitation_sent' | 'active' | 'inactive';
};

export type TeacherListResult = {
  items: SchoolTeacher[];
  total: number;
  page: number;
  limit: number;
};

export type TeacherInviteResult = {
  message: string;
  emailSent: boolean;
  inviteWebLink?: string;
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
  const res = await fetch(schoolUrl(path), {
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

function invitationStatus(raw: unknown): TeacherInvitationStatus {
  if (raw == null || raw === '') return null;
  const value = String(raw).toLowerCase();
  if (value === 'invitation_sent' || value.includes('sent')) return 'invitation_sent';
  if (value === 'expired' || value.includes('expir')) return 'expired';
  if (value === 'account_activated' || value.includes('activ')) return 'account_activated';
  return null;
}

function statusLabel(status: TeacherInvitationStatus): string {
  if (status === 'invitation_sent') return 'Invitation Sent';
  if (status === 'expired') return 'Expired';
  if (status === 'account_activated') return 'Account Activated';
  return 'Inactive';
}

function normalizeTeacher(raw: Record<string, unknown>): SchoolTeacher {
  const assignments = Array.isArray(raw.assignments) ? raw.assignments : [];
  const labels = assignments
    .map((item) => {
      if (!item || typeof item !== 'object') return '';
      return String((item as { label?: unknown }).label ?? '');
    })
    .filter(Boolean);
  const status = invitationStatus(raw.invitation_status);

  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    mobile: String(raw.mobile ?? raw.phone ?? ''),
    roleName: String(raw.role_name ?? 'Teacher'),
    assignments: labels,
    invitationStatus: status,
    statusLabel: statusLabel(status),
    resendAvailableInSeconds: Math.max(0, Number(raw.resend_available_in_seconds ?? 0) || 0),
  };
}

/** API academic year is `2026-27`. The screen filter uses an en dash. */
export function toApiAcademicYear(year: string): string {
  return year.replace(/[–—]/g, '-').replace(/\s/g, '');
}

export const schoolTeachersApi = {
  async list(query: TeacherListQuery = {}): Promise<TeacherListResult> {
    const params = new URLSearchParams();
    params.set('page', String(query.page ?? 1));
    params.set('limit', String(query.limit ?? 20));
    if (query.search?.trim()) params.set('search', query.search.trim());
    if (query.academicYear) params.set('academic_year', toApiAcademicYear(query.academicYear));
    if (query.status) params.set('status', query.status);

    const data = await request<Record<string, unknown>>(`/teachers?${params.toString()}`);
    const items = Array.isArray(data.items) ? data.items : [];
    return {
      items: items
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map(normalizeTeacher),
      total: Number(data.total ?? 0) || 0,
      page: Number(data.page ?? query.page ?? 1) || 1,
      limit: Number(data.limit ?? query.limit ?? 20) || 20,
    };
  },

  async invite(input: { name: string; email: string; mobile?: string }): Promise<TeacherInviteResult> {
    const data = await request<Record<string, unknown>>('/teachers/invite', {
      method: 'POST',
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        ...(input.mobile?.trim() ? { mobile: input.mobile.trim() } : {}),
      }),
    });
    return {
      message: typeof data.message === 'string' ? data.message : 'Invitation sent.',
      emailSent: data.email_sent !== false,
      inviteWebLink: typeof data.invite_web_link === 'string' ? data.invite_web_link : undefined,
    };
  },

  async resend(teacherId: string): Promise<{ message: string }> {
    const data = await request<Record<string, unknown>>(
      `/teachers/${encodeURIComponent(teacherId)}/invite/resend`,
      { method: 'POST' },
    );
    return {
      message: typeof data.message === 'string' ? data.message : 'Invitation resent.',
    };
  },
};

export function hasTeacherApiSession(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem('access_token'));
}
