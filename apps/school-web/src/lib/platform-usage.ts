import { getApiBaseUrl } from '@edinnoverse/config';
import { getValidAccessToken, refreshAccessToken, tokenManager } from '@/lib/auth';
import {
  ADMIN_LMS_PREVIEW_PARAM,
  readStoredAdminLmsPreview,
} from '@/lib/admin-lms-preview';
import { parseSessionUserFromToken } from '@/lib/session-user';

/** How often a visible tab reports elapsed active time. */
export const USAGE_HEARTBEAT_MS = 30_000;

/** Longest slice one request may claim. Matches the backend cap. */
export const USAGE_MAX_SLICE_SECONDS = 60;

/**
 * Gaps longer than this are treated as a frozen tab or a sleeping machine.
 * They are not added to active usage.
 */
export const USAGE_DISCARD_GAP_SECONDS = 90;

export function platformUsageHeartbeatUrl(): string {
  return `${getApiBaseUrl()}/lms/platform-usage/heartbeat`;
}

/** True only for a signed-in student who is not in school-admin LMS preview. */
export function isStudentUsageSession(): boolean {
  if (typeof window === 'undefined') return false;
  if (readStoredAdminLmsPreview()?.active) return false;
  if (new URLSearchParams(window.location.search).get('preview') === ADMIN_LMS_PREVIEW_PARAM) {
    return false;
  }
  if (!tokenManager.isAuthenticated()) return false;

  const storedRole = tokenManager.getUser()?.role;
  if (storedRole) return storedRole === 'student';

  const token = tokenManager.getTokens().access_token;
  if (!token) return false;
  return parseSessionUserFromToken(token)?.role === 'student';
}

/**
 * Turn a visible-tab interval into seconds the server should add.
 * `nextVisibleSince` is the new anchor: `now` while still tracking, otherwise null.
 */
export function takeActiveSeconds(
  visibleSince: number | null,
  now: number,
  stillTracking: boolean,
): { seconds: number; nextVisibleSince: number | null } {
  const nextVisibleSince = stillTracking ? now : null;
  if (visibleSince == null) {
    return { seconds: 0, nextVisibleSince };
  }

  const raw = Math.floor((now - visibleSince) / 1000);
  if (raw <= 0 || raw > USAGE_DISCARD_GAP_SECONDS) {
    return { seconds: 0, nextVisibleSince };
  }

  return {
    seconds: Math.min(raw, USAGE_MAX_SLICE_SECONDS),
    nextVisibleSince,
  };
}

function usageRequest(token: string, body: string, keepalive: boolean): RequestInit {
  return {
    method: 'POST',
    credentials: 'include',
    keepalive,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body,
  };
}

/**
 * Fire-and-forget heartbeat.
 * A missing or failing usage API must not sign the student out.
 * `keepalive` starts the request immediately so logout can still send the last slice.
 */
export function postPlatformUsageHeartbeat(
  activeSeconds: number,
  options?: { keepalive?: boolean },
): void {
  const seconds = Math.floor(activeSeconds);
  if (seconds <= 0 || seconds > USAGE_MAX_SLICE_SECONDS) return;

  const body = JSON.stringify({ activeSeconds: seconds });
  const url = platformUsageHeartbeatUrl();

  if (options?.keepalive) {
    const token = tokenManager.getTokens().access_token;
    if (!token) return;
    void fetch(url, usageRequest(token, body, true)).catch(() => {});
    return;
  }

  void sendUsageHeartbeat(url, body);
}

async function sendUsageHeartbeat(url: string, body: string): Promise<void> {
  try {
    let token = await getValidAccessToken();
    if (!token) return;

    let response = await fetch(url, usageRequest(token, body, false));
    if (response.status !== 401) return;

    token = await refreshAccessToken();
    if (!token) return;
    await fetch(url, usageRequest(token, body, false));
  } catch {
    // Usage reporting is optional. Learning continues either way.
  }
}
