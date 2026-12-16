/**
 * School Admin access helpers driven by Login API `data.role.permission`.
 * Sidebar, routes, and write actions all use the same module_key / rd / wr checks.
 */

import { isSchoolAdminPreviewActive, readPreviewSession } from '@/lib/school-admin-auth';
import {
  canReadModule,
  canWriteModule,
  extractRoleFromStoredUser,
  normalizeModulePermissions,
  readableModulePermissions,
  resolveModuleHref,
  type AdminSessionUser,
  type ModulePermission,
} from '@/lib/school-admin-permissions';

export type SchoolAdminActor = {
  roleName: string | null;
  roleSlug: string | null;
  /** Full permission list from the login role payload. */
  modulePermissions: ModulePermission[];
  /** True when running the local preview demo (no live permission payload). */
  isPreview: boolean;
};

function readStoredUser(): AdminSessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('user');
    if (!raw) return null;
    return JSON.parse(raw) as AdminSessionUser;
  } catch {
    return null;
  }
}

/** Preview demo: grant read+write on the core modules that have workspace pages. */
const PREVIEW_PERMISSIONS: ModulePermission[] = [
  {
    id: 'preview:dashboard',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'dashboard',
    module_key: 'dashboard',
    module_name: 'Dashboard',
    module_link: '/dashboard',
  },
  {
    id: 'preview:teachers',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'teachers',
    module_key: 'teachers',
    module_name: 'Teacher Management',
    module_link: '/teachers',
  },
  {
    id: 'preview:grades',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'grades',
    module_key: 'grades',
    module_name: 'Grade Management',
    module_link: '/grades',
  },
  {
    id: 'preview:students',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'students',
    module_key: 'students',
    module_name: 'Student Management',
    module_link: '/students',
  },
  {
    id: 'preview:courses',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'courses',
    module_key: 'courses',
    module_name: 'Courses',
    module_link: '/courses',
  },
  {
    id: 'preview:reports',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'reports',
    module_key: 'reports',
    module_name: 'Reports & Exports',
    module_link: '/reports',
  },
  {
    id: 'preview:users',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'users',
    module_key: 'users',
    module_name: 'Users',
    module_link: '/users',
  },
  {
    id: 'preview:roles',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'roles',
    module_key: 'roles',
    module_name: 'Roles',
    module_link: '/roles',
  },
  {
    id: 'preview:settings',
    rd_permission: 1,
    wr_permission: 1,
    module_id: 'settings',
    module_key: 'settings',
    module_name: 'Settings',
    module_link: '/settings',
  },
];

function hasAccessToken(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.localStorage.getItem('access_token'));
  } catch {
    return false;
  }
}

export function resolveSchoolAdminActor(): SchoolAdminActor {
  if (typeof window === 'undefined') {
    return { roleName: null, roleSlug: null, modulePermissions: [], isPreview: false };
  }

  const user = readStoredUser();
  const role = extractRoleFromStoredUser(user);
  const permissions = normalizeModulePermissions(role?.permission);

  // Live login always wins: sidebar / access come only from Login API
  // `data.role.permission`. Never inject the static preview module list.
  if (hasAccessToken()) {
    return {
      roleName: role?.name ?? (typeof user?.role === 'string' ? user.role : null),
      roleSlug: role?.slug ?? (typeof user?.role === 'string' ? user.role : null),
      modulePermissions: permissions,
      isPreview: false,
    };
  }

  // Gate preview only (no access token): demo modules for local UI walkthrough.
  if (isSchoolAdminPreviewActive() || readPreviewSession()) {
    return {
      roleName: 'School Admin',
      roleSlug: 'school_admin',
      modulePermissions: PREVIEW_PERMISSIONS,
      isPreview: true,
    };
  }

  return {
    roleName: null,
    roleSlug: null,
    modulePermissions: [],
    isPreview: false,
  };
}

/** Sidebar / route: visible when rd_permission === 1 for that module_key. */
export function canRead(moduleKey: string, actor?: SchoolAdminActor): boolean {
  const current = actor ?? resolveSchoolAdminActor();
  return canReadModule(current.modulePermissions, moduleKey);
}

/** Create / edit / update / delete: requires rd_permission === 1 and wr_permission === 1. */
export function canWrite(moduleKey: string, actor?: SchoolAdminActor): boolean {
  const current = actor ?? resolveSchoolAdminActor();
  return canWriteModule(current.modulePermissions, moduleKey);
}

export type SchoolAdminNavItem = {
  moduleKey: string;
  label: string;
  href: string;
  exact?: boolean;
};

/** Preferred sidebar order (API order is not trusted for UX). Unknown keys append last. */
const MODULE_NAV_ORDER: string[] = [
  'dashboard',
  'teachers',
  'grades',
  'students',
  'classrooms',
  'courses',
  'projects',
  'lab_assets',
  'reports',
  'users',
  'roles',
  'audit',
  'scan_device_qr',
  'settings',
  'profile',
];

/**
 * Build sidebar items from Login API permissions only (`rd_permission === 1`).
 * Never invents modules from route folders or icon maps.
 * users + roles that share a page are collapsed into one entry when both are readable.
 */
export function buildNavItemsFromPermissions(
  permissions: ModulePermission[],
): SchoolAdminNavItem[] {
  const readable = readableModulePermissions(permissions);
  const items: SchoolAdminNavItem[] = [];
  let userMgmtAdded = false;

  for (const perm of readable) {
    const href = resolveModuleHref(perm.module_key, perm.module_link);
    const exact = perm.module_key === 'dashboard';

    if (perm.module_key === 'users' || perm.module_key === 'roles') {
      if (userMgmtAdded) continue;
      userMgmtAdded = true;
      const users = readable.find((p) => p.module_key === 'users');
      const roles = readable.find((p) => p.module_key === 'roles');
      const label =
        users && roles
          ? 'User Management'
          : users?.module_name ?? roles?.module_name ?? 'User Management';
      items.push({
        moduleKey: users ? 'users' : 'roles',
        label,
        href,
        exact: false,
      });
      continue;
    }

    items.push({
      moduleKey: perm.module_key,
      label: perm.module_name,
      href,
      exact,
    });
  }

  const rank = (key: string) => {
    const i = MODULE_NAV_ORDER.indexOf(key);
    return i === -1 ? MODULE_NAV_ORDER.length + 1 : i;
  };

  return items.sort((a, b) => rank(a.moduleKey) - rank(b.moduleKey));
}

/** Whether the current pathname is allowed by any readable module. */
export function canAccessPath(pathname: string, actor?: SchoolAdminActor): boolean {
  const current = actor ?? resolveSchoolAdminActor();
  const nav = buildNavItemsFromPermissions(current.modulePermissions);
  if (nav.length === 0) return false;

  return nav.some((item) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  });
}

/** @deprecated Prefer canRead / canAccessPath — kept for older call sites. */
export function canAccessNavHref(href: string, actor: SchoolAdminActor): boolean {
  return buildNavItemsFromPermissions(actor.modulePermissions).some((item) => item.href === href);
}

/** Module keys with rd_permission === 1. */
export function visibleModuleKeys(actor: SchoolAdminActor): string[] {
  return readableModulePermissions(actor.modulePermissions).map((p) => p.module_key);
}
