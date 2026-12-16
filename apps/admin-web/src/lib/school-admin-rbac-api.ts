/**
 * School Admin User Management — `/api/v1/school` APIs.
 * Success bodies are the JSON itself (no `data` wrapper).
 * School Admin must not send school_id; the school comes from the access token.
 */

import { getApiBaseUrl } from '@edinnoverse/config';
import { sessionRejected } from '@/lib/auth';
import type {
  SaCatalogModule,
  SaInviteResult,
  SaManagedUser,
  SaManagedUserStatus,
  SaRoleModuleGrant,
  SaRoleStatus,
  SaSchoolRole,
  SaUserListQuery,
  SaUserListResult,
} from '@/lib/school-admin-rbac';

export type SaModuleInput = {
  module_code: string;
  can_read: boolean;
  can_write: boolean;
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
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (token) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }
  return headers;
}

export function apiErrorMessage(body: unknown, fallback: string): string {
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
    headers: {
      ...authHeaders(),
      ...(init?.headers ?? {}),
    },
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

function mapRoleStatus(raw: Record<string, unknown>): SaRoleStatus {
  if (raw.is_active === false) return 'inactive';
  const s = String(raw.status ?? 'active').toLowerCase();
  return s === 'inactive' || s === 'deactivated' || s === 'disabled' ? 'inactive' : 'active';
}

function mapInvitationStatus(raw: unknown): SaManagedUser['invitationStatus'] {
  if (raw == null || raw === '') return null;
  const s = String(raw).toLowerCase();
  if (s === 'invitation_sent' || s.includes('sent')) return 'invitation_sent';
  if (s === 'expired' || s.includes('expir')) return 'expired';
  if (s === 'account_activated' || s.includes('activ')) return 'account_activated';
  return null;
}

function statusLabel(invitation: SaManagedUser['invitationStatus']): SaManagedUserStatus {
  if (invitation === 'expired') return 'Invitation Expired';
  if (invitation === 'account_activated') return 'Account Activated';
  if (invitation === 'invitation_sent') return 'Invitation Sent';
  return 'Account Deactivated';
}

function grantsFromPermission(raw: unknown): SaRoleModuleGrant[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      moduleCode: String(item.module_key ?? item.module_code ?? ''),
      moduleName: String(item.module_name ?? item.module_key ?? ''),
      canRead: Number(item.rd_permission ?? item.can_read ?? 0) === 1 || item.can_read === true,
      canWrite: Number(item.wr_permission ?? item.can_write ?? 0) === 1 || item.can_write === true,
    }))
    .filter((grant) => grant.moduleCode);
}

function normalizeRole(raw: Record<string, unknown>): SaSchoolRole {
  const grants = grantsFromPermission(raw.permission ?? raw.permissions);
  const permissions = grants.flatMap((grant) => {
    const codes: string[] = [];
    if (grant.canRead) codes.push(`${grant.moduleCode}.read`);
    if (grant.canWrite) codes.push(`${grant.moduleCode}.write`);
    return codes;
  });

  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? 'Untitled role'),
    description: String(raw.description ?? ''),
    status: mapRoleStatus(raw),
    isSystemRole: Boolean(raw.is_system_role ?? false),
    permissions,
    grants,
    usersCount: Number(raw.users_count ?? 0) || 0,
    createdAt: String(raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updated_at ?? new Date().toISOString()),
  };
}

function normalizeUser(raw: Record<string, unknown>): SaManagedUser {
  const assigned =
    raw.assigned_role && typeof raw.assigned_role === 'object'
      ? (raw.assigned_role as { id?: unknown; name?: unknown })
      : null;
  const invitationStatus = mapInvitationStatus(raw.invitation_status);
  const roleName = String(raw.role_name ?? assigned?.name ?? '');

  return {
    id: String(raw.id ?? ''),
    name: String(raw.name ?? 'Unnamed user'),
    email: String(raw.email ?? ''),
    mobile: String(raw.mobile ?? raw.phone ?? ''),
    roleId: assigned?.id != null ? String(assigned.id) : null,
    roleName,
    status: statusLabel(invitationStatus),
    invitationStatus,
    resendAvailableInSeconds: Math.max(0, Number(raw.resend_available_in_seconds ?? 0) || 0),
    isActive: raw.is_active === true || String(raw.status ?? '') === 'active',
    invitedAt: String(raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updated_at ?? raw.created_at ?? new Date().toISOString()),
  };
}

function normalizeModule(raw: Record<string, unknown>): SaCatalogModule {
  return {
    moduleName: String(raw.module_name ?? raw.module_code ?? 'Module'),
    moduleCode: String(raw.module_code ?? ''),
    readAvailable: raw.read_permission !== false,
    writeAvailable: raw.write_permission !== false,
    isExclusive: raw.is_exclusive === true,
    note: typeof raw.note === 'string' ? raw.note : undefined,
  };
}

export const schoolAdminRbacApi = {
  async listModules(): Promise<SaCatalogModule[]> {
    const data = await request<{ modules?: unknown }>('/modules');
    const list = Array.isArray(data?.modules) ? data.modules : [];
    return list
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map(normalizeModule)
      .filter((item) => item.moduleCode);
  },

  async listRoles(inviteable = false): Promise<SaSchoolRole[]> {
    const data = await request<unknown>(inviteable ? '/roles?inviteable=true' : '/roles');
    const list = Array.isArray(data) ? data : [];
    return list
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map(normalizeRole);
  },

  async getRole(id: string): Promise<SaSchoolRole> {
    const data = await request<Record<string, unknown>>(`/roles/${encodeURIComponent(id)}`);
    return normalizeRole(data);
  },

  async createRole(input: {
    name: string;
    description?: string;
    modules: SaModuleInput[];
  }): Promise<SaSchoolRole> {
    const data = await request<Record<string, unknown>>('/roles', {
      method: 'POST',
      body: JSON.stringify({
        name: input.name,
        description: input.description ?? '',
        modules: input.modules,
      }),
    });
    return normalizeRole(data);
  },

  async updateRole(
    id: string,
    input: { name: string; description?: string; modules: SaModuleInput[] },
  ): Promise<SaSchoolRole> {
    const data = await request<Record<string, unknown>>(`/roles/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: input.name,
        description: input.description ?? '',
        modules: input.modules,
      }),
    });
    return normalizeRole(data);
  },

  async setRoleStatus(id: string, isActive: boolean): Promise<SaSchoolRole> {
    const data = await request<Record<string, unknown>>(
      `/roles/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ is_active: isActive }),
      },
    );
    return normalizeRole(data);
  },

  async listUsers(query: SaUserListQuery = {}): Promise<SaUserListResult> {
    const params = new URLSearchParams();
    params.set('page', String(query.page ?? 1));
    params.set('limit', String(query.limit ?? 20));
    if (query.search?.trim()) params.set('search', query.search.trim());
    if (query.status) params.set('status', query.status);
    if (query.roleId) params.set('role_id', query.roleId);

    const data = await request<Record<string, unknown>>(`/users?${params.toString()}`);
    const items = Array.isArray(data.items) ? data.items : [];
    return {
      items: items
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map(normalizeUser),
      total: Number(data.total ?? 0) || 0,
      page: Number(data.page ?? query.page ?? 1) || 1,
      limit: Number(data.limit ?? query.limit ?? 20) || 20,
    };
  },

  async inviteUser(input: {
    name: string;
    email: string;
    mobile?: string;
    roleId: string;
  }): Promise<SaInviteResult> {
    const data = await request<Record<string, unknown>>('/users/invite', {
      method: 'POST',
      body: JSON.stringify({
        name: input.name,
        email: input.email,
        ...(input.mobile?.trim() ? { mobile: input.mobile.trim() } : {}),
        role_id: input.roleId,
      }),
    });
    return {
      user: normalizeUser(data),
      emailSent: data.email_sent !== false,
      message: typeof data.message === 'string' ? data.message : 'Invitation sent.',
      inviteWebLink: typeof data.invite_web_link === 'string' ? data.invite_web_link : undefined,
    };
  },

  async resendInvite(userId: string): Promise<{ message: string; emailSent: boolean }> {
    const data = await request<Record<string, unknown>>(
      `/users/${encodeURIComponent(userId)}/invite/resend`,
      { method: 'POST' },
    );
    return {
      message: typeof data.message === 'string' ? data.message : 'Invitation resent.',
      emailSent: data.email_sent !== false,
    };
  },

  async updateUser(
    id: string,
    input: { name?: string; phone?: string },
  ): Promise<void> {
    const body: Record<string, string> = {};
    if (input.name != null) body.name = input.name;
    if (input.phone != null) body.phone = input.phone;
    await request(`/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  async assignRole(userId: string, roleId: string): Promise<void> {
    await request(`/users/${encodeURIComponent(userId)}/roles`, {
      method: 'POST',
      body: JSON.stringify({ role_id: roleId }),
    });
  },

  async setUserStatus(id: string, status: 'active' | 'inactive'): Promise<void> {
    await request(`/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

export function isRbacApiAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem('access_token'));
}
