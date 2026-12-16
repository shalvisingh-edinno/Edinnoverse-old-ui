import { getUserApiUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar_url?: string;
  bio?: string;
  phone?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  grade?: number;
  is_independent_learner?: boolean;
  classroom?: {
    id?: string;
    name?: string;
    grade?: number;
    section?: string;
    class_code?: string;
    academic_year?: string;
  };
  school?: {
    id: string;
    name: string;
    school_code?: string;
    address?: string;
    city?: string;
    district?: string;
    state?: string;
    country?: string;
    logo_url?: string;
  };
  interested_domain?: {
    code?: string;
    name?: string;
    display_name?: string;
  } | null;
}

export function normalizeUserProfile(profile: UserProfile): UserProfile {
  const school = profile.school;

  return {
    ...profile,
    grade: profile.grade ?? profile.classroom?.grade,
    address: profile.address ?? school?.address,
    city: profile.city ?? school?.city,
    state: profile.state ?? school?.state ?? school?.district,
    country: profile.country ?? school?.country,
  };
}

function stripClassroomStreamSuffix(name: string): string {
  return name.split(' - ')[0]?.trim() ?? name;
}

export function getProfileGradeLabel(profile?: UserProfile | null): string {
  const grade = profile?.grade ?? profile?.classroom?.grade;
  if (grade == null || !Number.isFinite(grade)) return '—';
  return String(grade);
}

export function getProfileSectionLabel(profile?: UserProfile | null): string {
  const classroom = profile?.classroom;
  if (!classroom) return '—';

  if (classroom.section?.trim()) {
    return classroom.section.trim();
  }

  const name = classroom.name?.trim();
  if (!name) return '—';

  const baseName = stripClassroomStreamSuffix(name);
  const sectionMatch = baseName.match(/\bsection\s+([A-Za-z0-9]+)\b/i);
  if (sectionMatch) {
    return sectionMatch[1].toUpperCase();
  }

  return '—';
}

export function getProfileClassCodeLabel(profile?: UserProfile | null): string {
  const code = profile?.classroom?.class_code?.trim();
  return code || '—';
}

export function isIndependentLearnerProfile(profile?: UserProfile | null): boolean {
  if (typeof profile?.is_independent_learner === 'boolean') {
    return profile.is_independent_learner;
  }
  return !profile?.classroom?.class_code?.trim();
}

export function buildEditProfileFormValues(profile?: UserProfile | null): UpdateUserProfilePayload {
  const normalized = profile ? normalizeUserProfile(profile) : null;

  return {
    name: normalized?.name || '',
    phone: normalized?.phone || '',
    bio: normalized?.bio || '',
    address: normalized?.address || '',
    city: normalized?.city || '',
    state: normalized?.state || '',
    country: normalized?.country || '',
    pincode: normalized?.pincode || '',
    grade: typeof normalized?.grade === 'number' ? normalized.grade : undefined,
    gender: normalized?.gender || '',
  };
}

interface UserProfileApiResponse {
  success: boolean;
  status: number;
  message: string;
  data: UserProfile;
}

export interface UpdateUserProfilePayload {
  name: string;
  phone?: string;
  bio?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  grade?: number;
  gender?: string;
}

export async function fetchCurrentUserProfile(accessToken: string): Promise<UserProfile> {
  const response = await fetchWithAuth(
    getUserApiUrl('/users/me'),
    {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to fetch profile: ${response.status}`);
  }

  const payload = (await response.json()) as UserProfileApiResponse;
  return normalizeUserProfile(payload.data);
}

export async function updateCurrentUserProfile(
  accessToken: string,
  profile: UpdateUserProfilePayload,
): Promise<UserProfile> {
  const response = await fetchWithAuth(
    getUserApiUrl('/users/me'),
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to update profile: ${response.status}`);
  }

  const payload = (await response.json()) as UserProfileApiResponse;
  return normalizeUserProfile(payload.data);
}

/**
 * Upload avatar via multipart form (`file`) to POST /users/me/avatar.
 * API stores the image and returns the updated profile with a presigned `avatar_url`.
 */
export async function uploadCurrentUserAvatar(
  accessToken: string,
  file: File,
): Promise<UserProfile> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetchWithAuth(
    getUserApiUrl('/users/me/avatar'),
    {
      method: 'POST',
      body: formData,
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to upload avatar: ${response.status}`);
  }

  const payload = (await response.json()) as UserProfileApiResponse;
  if (!payload?.data?.avatar_url) {
    throw new Error(payload?.message || 'Avatar upload succeeded but no avatar URL was returned.');
  }

  return normalizeUserProfile(payload.data);
}
