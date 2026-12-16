import {
  getCachedConversationSessionId,
  getStoredChatbotUserId,
} from '@edinnoverse/ui/chatbot';
import { getRedirectUrl, getUserType } from './static-users';

const isDevelopment = process.env.NODE_ENV === 'development';

export const getSchoolWebUrl = () => {
  if (isDevelopment) {
    return 'http://localhost:3000';
  }
  return process.env.NEXT_PUBLIC_SCHOOL_WEB_URL || 'http://school.edinnoverse.com';
};

/** Carry pre-login Edibot session across auth-web → school-web (different origins). */
function withEdibotContinuity(url: string): string {
  try {
    const sessionId = getCachedConversationSessionId();
    const userId = getStoredChatbotUserId();
    if (!sessionId && !userId) return url;
    const next = new URL(url);
    if (sessionId) next.searchParams.set('edibot_session', sessionId);
    if (userId) next.searchParams.set('edibot_user_id', userId);
    return next.toString();
  } catch {
    return url;
  }
}

type LoginUser = {
  id?: string;
  role?: string;
  name?: string;
  email?: string;
  edi_quest_status?: boolean;
  classroom?: { grade?: number };
};

type RolePermission = {
  id?: string;
  rd_permission?: number;
  wr_permission?: number;
  module_id?: string;
  module_key?: string;
  module_name?: string;
  module_link?: string;
};

type LoginRole = {
  id?: string;
  name?: string;
  slug?: string;
  role_created_from?: string;
  permission?: RolePermission[];
};

type AuthPayload = {
  user?: LoginUser;
  tokens?: { access_token?: string; refresh_token?: string };
  role?: LoginRole;
  role_assignments?: Array<{ id?: string; name?: string; slug?: string }>;
  user_status_info?: { key: string; value?: boolean }[];
  redirect_url?: string;
};

/** API `redirect_url` for School Admin and custom staff points at the admin app. */
function isAdminDestination(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname.startsWith('admin.') ||
      parsed.port === '3004' ||
      parsed.pathname.startsWith('/school-admin')
    );
  } catch {
    return false;
  }
}

/** Base64url JSON so admin-web can restore `data.role.permission` after cross-origin redirect. */
function encodeSessionParam(payload: unknown): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function withAdminSession(url: string, payload: AuthPayload): string {
  if (!payload.role) return url;
  try {
    const next = new URL(url);
    next.searchParams.set(
      'session',
      encodeSessionParam({
        user: payload.user,
        role: payload.role,
        role_assignments: payload.role_assignments,
      }),
    );
    return next.toString();
  } catch {
    return url;
  }
}

function extractAuthPayload(response: unknown): AuthPayload | null {
  const res = response as {
    data?: AuthPayload & { data?: AuthPayload };
  };

  const nested = res?.data?.data;
  if (nested?.tokens?.access_token && nested?.user?.role) {
    return nested;
  }

  const direct = res?.data;
  if (direct?.tokens?.access_token && direct?.user?.role) {
    return direct;
  }

  return null;
}

function resolveEdiQuestCompleted(payload: AuthPayload, defaultCompleted?: boolean): boolean {
  const { user, user_status_info } = payload;
  const fromStatusInfo = user_status_info?.find((item) => item.key === 'edi_quest_completed')?.value;

  if (typeof fromStatusInfo === 'boolean') return fromStatusInfo;
  if (typeof user?.edi_quest_status === 'boolean') return user.edi_quest_status;
  return defaultCompleted ?? false;
}

export function handleAuthLogin(
  response: unknown,
  redirectAfterLogin?: string | null,
  options?: { defaultEdiQuestCompleted?: boolean; replaceHistory?: boolean },
): boolean {
  const payload = extractAuthPayload(response);

  if (!payload) {
    return false;
  }

  const navigate = (url: string) => {
    if (options?.replaceHistory) {
      window.location.replace(url);
    } else {
      window.location.href = url;
    }
  };

  const { user, tokens } = payload;
  const accessToken = tokens?.access_token;
  const refreshToken = tokens?.refresh_token;
  const role = user?.role;

  if (!accessToken || !role) {
    return false;
  }

  const ediQuestCompleted = resolveEdiQuestCompleted(payload, options?.defaultEdiQuestCompleted);
  const userType: 'admin' | 'school' =
    getUserType(role) === 'admin' ||
    getUserType(payload.role?.slug || '') === 'admin' ||
    isAdminDestination(payload.redirect_url)
      ? 'admin'
      : 'school';

  if (redirectAfterLogin && userType === 'school') {
    localStorage.setItem('post_auth_redirect', redirectAfterLogin);
  }

  if (userType === 'school' && redirectAfterLogin && ediQuestCompleted === true) {
    const schoolWebUrl = getSchoolWebUrl();
    const callbackUrl = new URL('/auth/callback', schoolWebUrl);
    callbackUrl.searchParams.set('token', accessToken);
    callbackUrl.searchParams.set('edi_quest_completed', 'true');
    if (refreshToken) {
      callbackUrl.searchParams.set('refresh_token', refreshToken);
    }
    const grade = user?.classroom?.grade;
    if (typeof grade === 'number') {
      callbackUrl.searchParams.set('grade', String(grade));
    }
    navigate(withEdibotContinuity(callbackUrl.toString()));
    return true;
  }

  let redirectUrl = getRedirectUrl(userType, accessToken, ediQuestCompleted, refreshToken);
  if (userType === 'admin') {
    redirectUrl = withAdminSession(redirectUrl, payload);
  }

  navigate(withEdibotContinuity(redirectUrl));
  return true;
}

const VERIFIED_REGISTRATION_KEY = 'registration_otp_verified_email';

export function isRegistrationAlreadyVerified(email: string): boolean {
  if (!email) return false;
  try {
    return sessionStorage.getItem(VERIFIED_REGISTRATION_KEY) === email.trim().toLowerCase();
  } catch {
    return false;
  }
}

/**
 * After registration OTP verification — sign in and route new school users to Edi-Quest.
 * Replaces the OTP page in history so Back cannot return to an already-used code screen.
 */
export function handleRegistrationVerifySuccess(response: unknown, email?: string): boolean {
  const redirected = handleAuthLogin(response, null, { defaultEdiQuestCompleted: false, replaceHistory: true });
  if (redirected && email) {
    try {
      sessionStorage.setItem(VERIFIED_REGISTRATION_KEY, email.trim().toLowerCase());
    } catch {
      // Storage unavailable; history replacement still prevents Back to the OTP page.
    }
  }
  return redirected;
}
