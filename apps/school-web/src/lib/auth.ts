import { getAuthLoginUrl, getUserApiUrl } from '@edinnoverse/config';
import { USAGE_FLUSH_EVENT } from '@/lib/usage-flush-event';
import { clearStoredDomainId } from '@/lib/domain-storage';
import {
  mergeSessionUsers,
  parseSessionUserFromToken,
  type SessionUser,
} from '@/lib/session-user';

const TOKEN_EXPIRY_SKEW_MS = 60_000;
const ACCESS_COOKIE_MAX_AGE_SEC = 86_400;

function normalizeToken(token: string | null | undefined): string | null {
  if (!token) return null;
  const cleaned = token.replace(/^Bearer\s+/i, '').trim();
  return cleaned || null;
}

function readCookieToken(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function getJwtExpiryMs(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(base64)) as { exp?: number };
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

function syncAccessTokenCookie(accessToken: string, expiresInSec?: number): void {
  if (typeof document === 'undefined') return;
  const maxAge = expiresInSec && expiresInSec > 0 ? expiresInSec : ACCESS_COOKIE_MAX_AGE_SEC;
  document.cookie = `access_token=${encodeURIComponent(accessToken)}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

function persistTokenExpiry(expiresInSec?: number): void {
  if (typeof window === 'undefined' || !expiresInSec || expiresInSec <= 0) return;
  const expiresAt = Date.now() + expiresInSec * 1000;
  localStorage.setItem('token_expires_at', String(expiresAt));
}

function getStoredExpiryMs(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('token_expires_at');
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isAccessTokenExpired(accessToken: string, skewMs = TOKEN_EXPIRY_SKEW_MS): boolean {
  const jwtExpiry = getJwtExpiryMs(accessToken);
  if (jwtExpiry) {
    return Date.now() >= jwtExpiry - skewMs;
  }

  const storedExpiry = getStoredExpiryMs();
  if (storedExpiry) {
    return Date.now() >= storedExpiry - skewMs;
  }

  return false;
}

export interface RefreshTokenPayload {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  token_type?: string;
  id_token?: string;
}

interface RefreshTokenApiResponse {
  success?: boolean;
  status?: number;
  message?: string;
  data?: RefreshTokenPayload & {
    tokens?: RefreshTokenPayload;
  };
}

export function extractRefreshTokenPayload(payload: unknown): RefreshTokenPayload | null {
  if (!payload || typeof payload !== 'object') return null;

  const root = payload as RefreshTokenApiResponse;
  const data = root.data;
  if (!data || typeof data !== 'object') return null;

  const nested = data.tokens && typeof data.tokens === 'object' ? data.tokens : data;
  const access_token = normalizeToken(nested.access_token);
  if (!access_token) return null;

  const refresh_token = nested.refresh_token?.trim() || undefined;

  return {
    access_token,
    refresh_token: refresh_token || '',
    expires_in: nested.expires_in,
    token_type: nested.token_type,
    id_token: nested.id_token || access_token,
  };
}

// Token management utilities
function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

export const tokenManager = {
  setTokens: (tokens: {
    access_token?: string;
    refresh_token?: string;
    id_token?: string;
    expires_in?: number;
  }) => {
    if (!isBrowser()) return;

    const accessToken = normalizeToken(tokens.access_token);
    const refreshToken = tokens.refresh_token?.trim();

    if (accessToken) {
      localStorage.setItem('access_token', accessToken);
      syncAccessTokenCookie(accessToken, tokens.expires_in);
    }

    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    }

    if (tokens.id_token) {
      localStorage.setItem('id_token', normalizeToken(tokens.id_token) || tokens.id_token);
    }

    persistTokenExpiry(tokens.expires_in);
  },

  getTokens: () => {
    if (!isBrowser()) {
      return {
        access_token: null as string | null,
        refresh_token: null as string | null,
        id_token: null as string | null,
      };
    }

    return {
      access_token:
        normalizeToken(localStorage.getItem('access_token')) ||
        normalizeToken(readCookieToken('access_token')),
      refresh_token:
        localStorage.getItem('refresh_token')?.trim() ||
        readCookieToken('refresh_token') ||
        null,
      id_token: localStorage.getItem('id_token'),
    };
  },

  clearTokens: () => {
    if (!isBrowser()) return;
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('id_token');
    localStorage.removeItem('token_expires_at');
    localStorage.removeItem('user');
  },

  setUser: (user: SessionUser) => {
    if (!isBrowser()) return;
    localStorage.setItem('user', JSON.stringify(user));
  },

  getUser: (): SessionUser | null => {
    if (!isBrowser()) return null;
    const userStr = localStorage.getItem('user');
    return userStr ? (JSON.parse(userStr) as SessionUser) : null;
  },

  isAuthenticated: () => {
    return !!tokenManager.getTokens().access_token;
  },
};

let refreshInFlight: Promise<string | null> | null = null;

async function requestRefreshToken(refreshToken: string): Promise<RefreshTokenPayload | null> {
  const response = await fetch(getUserApiUrl('/auth/refresh'), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    console.warn('[auth] refresh failed:', response.status, payload);
    return null;
  }

  return extractRefreshTokenPayload(payload);
}

export async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const { refresh_token } = tokenManager.getTokens();
    if (!refresh_token) {
      console.warn('[auth] refresh skipped: no refresh token');
      return null;
    }

    try {
      const tokens = await requestRefreshToken(refresh_token);
      if (!tokens?.access_token) return null;

      const nextRefreshToken = tokens.refresh_token || refresh_token;

      tokenManager.setTokens({
        access_token: tokens.access_token,
        refresh_token: nextRefreshToken,
        id_token: tokens.id_token || tokens.access_token,
        expires_in: tokens.expires_in,
      });

      const sessionFromToken = parseSessionUserFromToken(tokens.access_token);
      if (sessionFromToken) {
        tokenManager.setUser(mergeSessionUsers(tokenManager.getUser(), sessionFromToken));
      }

      return tokens.access_token;
    } catch (error) {
      console.warn('[auth] refresh request error:', error);
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function getValidAccessToken(): Promise<string | null> {
  const { access_token } = tokenManager.getTokens();
  if (!access_token) return null;
  if (!isAccessTokenExpired(access_token)) return access_token;
  return refreshAccessToken();
}

function flushUsageBeforeSessionEnds(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(USAGE_FLUSH_EVENT));
}

export async function performLogout() {
  flushUsageBeforeSessionEnds();
  const { refresh_token, access_token } = tokenManager.getTokens();

  if (access_token || refresh_token) {
    try {
      await fetch(getUserApiUrl('/auth/logout'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(access_token ? { Authorization: `Bearer ${access_token}` } : {}),
        },
        ...(refresh_token ? { body: JSON.stringify({ refresh_token }) } : {}),
      });
    } catch (error) {
      console.warn('[school-web] logout API request failed:', error);
    }
  }

  tokenManager.clearTokens();
  clearStoredDomainId();
  document.cookie = 'access_token=; path=/; max-age=0';
  if (typeof window !== 'undefined') {
    window.location.href = getAuthLoginUrl();
  }
}

export function handleAuthFailure(): void {
  flushUsageBeforeSessionEnds();
  tokenManager.clearTokens();
  clearStoredDomainId();
  document.cookie = 'access_token=; path=/; max-age=0';
  if (typeof window !== 'undefined') {
    const currentPath = window.location.pathname + window.location.search;
    const authUrl = new URL(getAuthLoginUrl());
    authUrl.searchParams.set('redirect', currentPath);
    window.location.href = authUrl.toString();
  }
}

