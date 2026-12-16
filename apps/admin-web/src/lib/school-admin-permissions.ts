/**
 * Admin module permissions from Login API `data.role.permission`.
 * Source of truth for sidebar visibility, route access, and write actions.
 */

export type ModulePermission = {
  id: string;
  rd_permission: number;
  wr_permission: number;
  module_id: string;
  module_key: string;
  module_name: string;
  module_link: string;
};

export type AdminRolePayload = {
  id?: string;
  name?: string;
  slug?: string;
  role_created_from?: string;
  permission?: ModulePermission[];
};

export type AdminSessionUser = {
  id?: string;
  email?: string;
  name?: string;
  /** Legacy string role, or nested role object from the login payload. */
  role?: string | AdminRolePayload;
  /** Full role object from Login API `data.role`. */
  role_detail?: AdminRolePayload;
  role_assignments?: Array<{ id?: string; name?: string; slug?: string }>;
  [key: string]: unknown;
};

/** Normalize API / stored permission rows. */
export function normalizeModulePermissions(raw: unknown): ModulePermission[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const moduleKey = String(row.module_key ?? row.moduleKey ?? '').trim();
      if (!moduleKey) return null;
      return {
        id: String(row.id ?? `${moduleKey}`),
        rd_permission: Number(row.rd_permission ?? row.rdPermission ?? 0) === 1 ? 1 : 0,
        wr_permission: Number(row.wr_permission ?? row.wrPermission ?? 0) === 1 ? 1 : 0,
        module_id: String(row.module_id ?? row.moduleId ?? ''),
        module_key: moduleKey,
        module_name: String(row.module_name ?? row.moduleName ?? moduleKey),
        module_link: String(row.module_link ?? row.moduleLink ?? `/${moduleKey}`),
      } satisfies ModulePermission;
    })
    .filter((p): p is ModulePermission => p != null);
}

export function extractRoleFromStoredUser(user: AdminSessionUser | null): AdminRolePayload | null {
  if (!user) return null;
  if (user.role_detail && typeof user.role_detail === 'object') {
    return user.role_detail;
  }
  if (user.role && typeof user.role === 'object') {
    return user.role as AdminRolePayload;
  }
  return null;
}

export function getModulePermissionMap(
  permissions: ModulePermission[],
): Map<string, ModulePermission> {
  const map = new Map<string, ModulePermission>();
  for (const p of permissions) {
    map.set(p.module_key, p);
  }
  return map;
}

export function canReadModule(
  permissions: ModulePermission[],
  moduleKey: string,
): boolean {
  const row = getModulePermissionMap(permissions).get(moduleKey);
  return row?.rd_permission === 1;
}

export function canWriteModule(
  permissions: ModulePermission[],
  moduleKey: string,
): boolean {
  const row = getModulePermissionMap(permissions).get(moduleKey);
  return row?.rd_permission === 1 && row?.wr_permission === 1;
}

/** Modules visible in the sidebar (rd_permission === 1 only). */
export function readableModulePermissions(
  permissions: ModulePermission[],
): ModulePermission[] {
  return permissions.filter((p) => p.rd_permission === 1);
}

/**
 * Map API `module_link` (e.g. `/grades`) onto admin-web app routes
 * under `/school-admin`.
 */
export function resolveModuleHref(moduleKey: string, moduleLink: string): string {
  const link = (moduleLink || `/${moduleKey}`).trim();
  if (moduleKey === 'dashboard' || link === '/dashboard' || link === '/') {
    return '/school-admin';
  }
  // Users + Roles currently share one workspace page.
  if (moduleKey === 'users' || moduleKey === 'roles') {
    return '/school-admin/user-management';
  }
  if (link.startsWith('/school-admin')) return link;
  const path = link.startsWith('/') ? link : `/${link}`;
  return `/school-admin${path}`;
}

export function encodeAdminSessionPayload(payload: unknown): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeAdminSessionPayload(encoded: string): unknown | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const base64 = padded + '='.repeat(padLen);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}
