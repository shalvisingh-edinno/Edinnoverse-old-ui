/**
 * School Admin User Management — permission catalog + types.
 * Aligns with User Management Requirement Document + School Admin RBAC API spec.
 *
 * User Management itself is Principal-only and never appears as a delegable permission.
 */

export type PermissionCode = string;

export type SaRbacModuleKey =
  | 'dashboard'
  | 'grades'
  | 'students'
  | 'teachers'
  | 'courses'
  | 'reports';

export type SaPermissionAction = {
  code: PermissionCode;
  label: string;
  /** When true, enabling this action also requires the module's view/read permission. */
  requiresView?: boolean;
};

export type SaPermissionModule = {
  key: SaRbacModuleKey;
  label: string;
  navHref: string;
  viewCode: PermissionCode;
  actions: SaPermissionAction[];
};

/** Delegable permissions for the 6 school-admin modules (excludes User Management / Roles). */
export const SA_PERMISSION_MODULES: SaPermissionModule[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    navHref: '/school-admin',
    viewCode: 'dashboard.read',
    actions: [
      { code: 'dashboard.read', label: 'View' },
      { code: 'dashboard.export', label: 'Export', requiresView: true },
    ],
  },
  {
    key: 'teachers',
    label: 'Teacher Management',
    navHref: '/school-admin/teachers',
    viewCode: 'teacher.read',
    actions: [
      { code: 'teacher.read', label: 'View' },
      { code: 'teacher.create', label: 'Create', requiresView: true },
      { code: 'teacher.update', label: 'Edit', requiresView: true },
    ],
  },
  {
    key: 'grades',
    label: 'Grade Management',
    navHref: '/school-admin/grades',
    viewCode: 'grade.read',
    actions: [
      { code: 'grade.read', label: 'View' },
      { code: 'grade.create', label: 'Create', requiresView: true },
      { code: 'grade.update', label: 'Edit', requiresView: true },
    ],
  },
  {
    key: 'students',
    label: 'Student Management',
    navHref: '/school-admin/students',
    viewCode: 'student.read',
    actions: [
      { code: 'student.read', label: 'View' },
      { code: 'student.create', label: 'Create', requiresView: true },
      { code: 'student.update', label: 'Edit', requiresView: true },
    ],
  },
  {
    key: 'courses',
    label: 'Courses',
    navHref: '/school-admin/courses',
    viewCode: 'course.read',
    actions: [
      { code: 'course.read', label: 'View' },
      { code: 'course.create', label: 'Create', requiresView: true },
      { code: 'course.update', label: 'Edit', requiresView: true },
    ],
  },
  {
    key: 'reports',
    label: 'Reports & Exports',
    navHref: '/school-admin/reports',
    viewCode: 'report.read',
    actions: [
      { code: 'report.read', label: 'View' },
      { code: 'report.export', label: 'Export', requiresView: true },
    ],
  },
];

/** Reserved — never selectable for custom roles (Principal / system only). */
export const SA_RESERVED_PERMISSIONS = new Set<PermissionCode>([
  'user.read',
  'user.create',
  'user.update',
  'user.deactivate',
  'role.read',
  'role.create',
  'role.update',
  'role.assign',
  'role.revoke',
  'role.deactivate',
]);

export type SaRoleStatus = 'active' | 'inactive';

export type SaRoleModuleGrant = {
  moduleCode: string;
  moduleName: string;
  canRead: boolean;
  canWrite: boolean;
};

/** Row from GET /school/modules. Exclusive modules stay disabled. */
export type SaCatalogModule = {
  moduleName: string;
  moduleCode: string;
  readAvailable: boolean;
  writeAvailable: boolean;
  isExclusive: boolean;
  note?: string;
};

export type SaSchoolRole = {
  id: string;
  name: string;
  description: string;
  status: SaRoleStatus;
  isSystemRole: boolean;
  permissions: PermissionCode[];
  grants: SaRoleModuleGrant[];
  usersCount: number;
  createdAt: string;
  updatedAt: string;
};

export type SaManagedUserStatus =
  | 'Invitation Sent'
  | 'Invitation Expired'
  | 'Account Activated'
  | 'Account Deactivated';

export type SaManagedUser = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  roleId: string | null;
  /** Custom role label. Never the login role word "teacher". */
  roleName: string;
  status: SaManagedUserStatus;
  invitationStatus: 'invitation_sent' | 'expired' | 'account_activated' | null;
  resendAvailableInSeconds: number;
  isActive: boolean;
  invitedAt: string;
  updatedAt: string;
};

export type SaUserListQuery = {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'invitation_sent' | 'active' | 'inactive';
  roleId?: string;
};

export type SaUserListResult = {
  items: SaManagedUser[];
  total: number;
  page: number;
  limit: number;
};

export type SaInviteResult = {
  user: SaManagedUser;
  emailSent: boolean;
  message: string;
  inviteWebLink?: string;
};

export function isDelegablePermission(code: PermissionCode): boolean {
  return !SA_RESERVED_PERMISSIONS.has(code);
}

/**
 * Toggle a permission while enforcing the View dependency rule:
 * - enabling a non-view action auto-enables view
 * - disabling view clears all other actions in that module
 */
export function toggleModulePermission(
  current: PermissionCode[],
  module: SaPermissionModule,
  code: PermissionCode,
  enabled: boolean,
): PermissionCode[] {
  const set = new Set(current);

  if (code === module.viewCode) {
    if (enabled) {
      set.add(module.viewCode);
    } else {
      for (const action of module.actions) {
        set.delete(action.code);
      }
    }
    return Array.from(set);
  }

  if (enabled) {
    set.add(module.viewCode);
    set.add(code);
  } else {
    set.delete(code);
  }
  return Array.from(set);
}

/** Modules visible in nav for a custom-role user (requires view permission). */
export function modulesVisibleForPermissions(permissions: PermissionCode[]): SaRbacModuleKey[] {
  const set = new Set(permissions);
  return SA_PERMISSION_MODULES.filter((m) => set.has(m.viewCode)).map((m) => m.key);
}

export function countPermissionsByModule(permissions: PermissionCode[]): number {
  const set = new Set(permissions);
  return SA_PERMISSION_MODULES.filter((m) => m.actions.some((a) => set.has(a.code))).length;
}
