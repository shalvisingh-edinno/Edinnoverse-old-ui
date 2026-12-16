/* eslint-disable @typescript-eslint/no-duplicate-enum-values */
export enum UserRole {
  Student = 'Student',
  Teacher = 'Teacher',
  Admin = 'Admin',
  Parent = 'Parent',
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  schoolId?: string;
  avatarUrl?: string;
}

export interface RouteGuard {
  pattern: string;
  roles: UserRole[];
  allowMockAccess: boolean;
}

export const routeGuards: RouteGuard[] = [
  { pattern: '/student', roles: [UserRole.Student], allowMockAccess: true },
  { pattern: '/teacher', roles: [UserRole.Teacher], allowMockAccess: true },
  { pattern: '/admin', roles: [UserRole.Admin], allowMockAccess: true },
  { pattern: '/parent', roles: [UserRole.Parent], allowMockAccess: true },
];

export const mockAuthUser: AuthUser = {
  id: 'mock-admin-001',
  email: 'admin@edinnoverse.test',
  displayName: 'Aarav Menon',
  role: UserRole.Admin,
  schoolId: 'edinnoverse-demo',
};
