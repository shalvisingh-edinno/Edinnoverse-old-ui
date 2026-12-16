/** School Admin preview auth — used until backend RBAC / school-admin login is ready. */

export const SCHOOL_ADMIN_PREVIEW_COOKIE = 'school_admin_preview';
export const SCHOOL_ADMIN_PREVIEW_STORAGE = 'edinnoverse.schoolAdmin.preview';

export type SchoolAdminPreviewSession = {
  mode: 'preview';
  schoolName: string;
  adminName: string;
  academicYear: string;
  enteredAt: string;
};

export const DEFAULT_PREVIEW_SESSION: SchoolAdminPreviewSession = {
  mode: 'preview',
  schoolName: 'Edinnoverse Demo School',
  adminName: 'School Admin',
  academicYear: '2025–26',
  enteredAt: new Date().toISOString(),
};

export function readPreviewSession(): SchoolAdminPreviewSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SCHOOL_ADMIN_PREVIEW_STORAGE);
    if (!raw) return null;
    return JSON.parse(raw) as SchoolAdminPreviewSession;
  } catch {
    return null;
  }
}

export function enterSchoolAdminPreview(partial?: Partial<SchoolAdminPreviewSession>) {
  const session: SchoolAdminPreviewSession = {
    ...DEFAULT_PREVIEW_SESSION,
    ...partial,
    mode: 'preview',
    enteredAt: new Date().toISOString(),
  };
  window.localStorage.setItem(SCHOOL_ADMIN_PREVIEW_STORAGE, JSON.stringify(session));
  document.cookie = `${SCHOOL_ADMIN_PREVIEW_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 14}; SameSite=Lax`;
  return session;
}

export function exitSchoolAdminPreview() {
  window.localStorage.removeItem(SCHOOL_ADMIN_PREVIEW_STORAGE);
  document.cookie = `${SCHOOL_ADMIN_PREVIEW_COOKIE}=; path=/; max-age=0`;
}

export function isSchoolAdminPreviewActive(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(readPreviewSession() || document.cookie.includes(`${SCHOOL_ADMIN_PREVIEW_COOKIE}=1`));
}
