import { getUserApiUrl, getPostLoginRedirectUrl, type AppUserType } from '@edinnoverse/config';

export type UserType = AppUserType;

const ADMIN_ROLES = ['super_admin', 'admin', 'platform_admin', 'school_admin'];

export function getUserType(role: string): UserType {
  return ADMIN_ROLES.includes(role) ? 'admin' : 'school';
}

export function getRedirectUrl(
  userType: UserType,
  token: string,
  ediQuestCompleted?: boolean,
  refreshToken?: string,
): string {
  return getPostLoginRedirectUrl(userType, token, ediQuestCompleted, refreshToken);
}

async function postAuth<T = unknown>(path: string, body: unknown, fallbackError: string) {
  const response = await fetch(getUserApiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || fallbackError);
  }

  const data = (await response.json()) as T;
  return { data };
}

async function getAuth<T = unknown>(path: string, fallbackError: string) {
  const response = await fetch(getUserApiUrl(path), {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || fallbackError);
  }

  return (await response.json()) as T;
}

export interface ClassCodeSchool {
  id: string;
  name: string;
  city?: string;
  district?: string;
  state?: string;
  country?: string;
}

export interface ClassCodeClassroom {
  id: string;
  name: string;
  grade: number;
  section?: string;
  class_code: string;
}

export interface ClassCodeLookupData {
  valid: boolean;
  school: ClassCodeSchool;
  classroom: ClassCodeClassroom;
}

export interface ClassCodeLookupResponse {
  success: boolean;
  status: number;
  message: string;
  data: ClassCodeLookupData;
}

export const authService = {
  login: (credentials: { email: string; password: string }) =>
    postAuth('/auth/login', credentials, 'Invalid email or password.'),

  forgotPassword: (email: string) =>
    postAuth('/auth/forgot-password', { email }, 'Failed to send reset code.'),

  resendForgotPasswordOtp: (email: string) =>
    postAuth('/auth/forgot-password/resend-otp', { email }, 'Failed to resend code.'),

  verifyOtp: (email: string, otp: string) =>
    postAuth('/auth/forgot-password/verify-otp', { email, otp }, 'Invalid OTP.'),

  resetPassword: (
    email: string,
    resetToken: string,
    otp: string,
    newPassword: string,
    confirmPassword: string,
  ) =>
    postAuth(
      '/auth/reset-password',
      {
        email,
        reset_token: resetToken,
        otp,
        new_password: newPassword,
        confirm_password: confirmPassword,
      },
      'Failed to reset password.',
    ),

  register: (userData: Record<string, unknown>) =>
    postAuth('/auth/register', userData, 'Registration failed.'),

  lookupClassCode: async (code: string) => {
    const encoded = encodeURIComponent(code.trim());
    const response = await getAuth<ClassCodeLookupResponse>(
      `/auth/class-code/${encoded}`,
      'Invalid class code.',
    );
    if (!response.success || !response.data?.valid) {
      throw new Error(response.message || 'Invalid class code.');
    }
    return response.data;
  },

  verifyRegistrationOtp: (email: string, otp: string) =>
    postAuth('/auth/verify-otp', { email, otp }, 'Invalid OTP.'),

  resendRegistrationOtp: (email: string) =>
    postAuth('/auth/resend-otp', { email }, 'Failed to resend code.'),
};
