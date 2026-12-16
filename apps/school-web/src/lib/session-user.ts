import { normalizeUserProfile, type UserProfile } from '@/lib/user-profile';

export interface ClassroomInfo {
  id?: string;
  name?: string;
  grade?: number;
  section?: string;
  class_code?: string;
  academic_year?: string;
}

export interface SessionUser {
  sub?: string;
  email?: string;
  name?: string;
  role?: string;
  grade?: number;
  school_id?: string;
  tenant_id?: string;
  class_code?: string;
  classroom?: ClassroomInfo;
}

function parseGrade(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function parseClassroom(value: unknown): ClassroomInfo | undefined {
  if (!value || typeof value !== 'object') return undefined;

  const raw = value as Record<string, unknown>;
  const classroom: ClassroomInfo = {
    id: typeof raw.id === 'string' ? raw.id : undefined,
    name: typeof raw.name === 'string' ? raw.name : undefined,
    grade: parseGrade(raw.grade),
    section: typeof raw.section === 'string' ? raw.section : undefined,
    class_code: typeof raw.class_code === 'string' ? raw.class_code : undefined,
    academic_year: typeof raw.academic_year === 'string' ? raw.academic_year : undefined,
  };

  return Object.values(classroom).some((entry) => entry != null) ? classroom : undefined;
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function parseSessionUserFromToken(token: string): SessionUser | null {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;

  const classroom = parseClassroom(payload.classroom);
  const grade = parseGrade(payload.grade) ?? classroom?.grade;

  return {
    sub: typeof payload.sub === 'string' ? payload.sub : undefined,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    name: typeof payload.name === 'string' ? payload.name : undefined,
    role: typeof payload.role === 'string' ? payload.role : undefined,
    grade,
    school_id: typeof payload.school_id === 'string' ? payload.school_id : undefined,
    tenant_id: typeof payload.tenant_id === 'string' ? payload.tenant_id : undefined,
    class_code: typeof payload.class_code === 'string' ? payload.class_code : undefined,
    classroom,
  };
}

export function parseSessionUserFromLoginUser(user: Record<string, unknown> | undefined): Partial<SessionUser> {
  if (!user) return {};

  const classroom = parseClassroom(user.classroom);
  const grade = parseGrade(user.grade) ?? classroom?.grade;

  return {
    sub: typeof user.id === 'string' ? user.id : undefined,
    email: typeof user.email === 'string' ? user.email : undefined,
    name: typeof user.name === 'string' ? user.name : undefined,
    role: typeof user.role === 'string' ? user.role : undefined,
    grade,
    school_id: typeof user.school_id === 'string' ? user.school_id : undefined,
    tenant_id: typeof user.tenant_id === 'string' ? user.tenant_id : undefined,
    classroom,
  };
}

export function mergeSessionUsers(...parts: Array<Partial<SessionUser> | null | undefined>): SessionUser {
  const merged: SessionUser = {};

  for (const part of parts) {
    if (!part) continue;
    Object.assign(merged, part);
    if (part.classroom) {
      merged.classroom = { ...merged.classroom, ...part.classroom };
    }
  }

  if (merged.grade == null && merged.classroom?.grade != null) {
    merged.grade = merged.classroom.grade;
  }

  return merged;
}

export function mergeProfileWithSession(
  profile: UserProfile | null,
  session: SessionUser | null | undefined,
): UserProfile | null {
  if (!profile && !session) return null;

  const base: UserProfile = profile ?? {
    id: session?.sub ?? '',
    email: session?.email ?? '',
    name: session?.name ?? '',
    role: session?.role ?? 'student',
  };

  const grade = base.grade ?? session?.grade ?? session?.classroom?.grade;

  return normalizeUserProfile({
    ...base,
    name: base.name || session?.name || '',
    email: base.email || session?.email || '',
    role: base.role || session?.role || 'student',
    grade,
    classroom: base.classroom ?? session?.classroom,
  });
}

export function getDefaultDiyTab(grade?: number): 'class6' | 'class7' {
  if (grade == null || !Number.isFinite(grade)) return 'class6';
  return grade <= 6 ? 'class6' : 'class7';
}

export function persistSessionUser(session: SessionUser): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem('user', JSON.stringify(session));
}

export function readStoredSessionUser(): SessionUser | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('user');
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SessionUser;
  } catch {
    return null;
  }
}
