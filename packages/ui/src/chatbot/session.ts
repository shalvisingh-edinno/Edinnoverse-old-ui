import type { RagQueryResponse } from './types';

const USER_ID_STORAGE_KEY = 'edibot-user-id';
/** Only API-gateway session ids live here — never client-generated UUIDs. */
const API_SESSION_STORAGE_KEY = 'edibot-api-session-id';
/** Legacy key from the pre-gateway client UUID helper — clear if still present. */
const LEGACY_SESSION_STORAGE_KEY = 'edibot-session-id';
/** Cookie used to share session across *.edinnoverse.com subdomains after login. */
const SESSION_COOKIE_KEY = 'edibot_api_session_id';
const USER_COOKIE_KEY = 'edibot_user_id';

/** In-memory session for the current conversation (from GET /session). */
let conversationSessionId: string | null = null;
let sessionFetchPromise: Promise<string> | null = null;
let purgedLegacySession = false;

function readLocalStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore private-mode / quota errors.
  }
}

function removeLocalStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function readSessionStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSessionStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore private-mode / quota errors.
  }
}

function removeSessionStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function sharedCookieDomain(): string {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1') return '';
  if (host.endsWith('edinnoverse.com')) return '; domain=.edinnoverse.com';
  return '';
}

function writeCookie(name: string, value: string): void {
  if (typeof document === 'undefined') return;
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${sharedCookieDomain()}`;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      try {
        return decodeURIComponent(trimmed.slice(prefix.length));
      } catch {
        return trimmed.slice(prefix.length);
      }
    }
  }
  return null;
}

function clearCookie(name: string): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax${sharedCookieDomain()}`;
}

/** Drop legacy client-minted session ids so we always hit GET /session once. */
function purgeLegacyClientSession(): void {
  if (purgedLegacySession || typeof window === 'undefined') return;
  purgedLegacySession = true;
  removeSessionStorage(LEGACY_SESSION_STORAGE_KEY);
  removeLocalStorage(LEGACY_SESSION_STORAGE_KEY);
}

/** Cached anonymous (or upgraded) user id from GET /user-id. */
export function getStoredChatbotUserId(): string | null {
  return readLocalStorage(USER_ID_STORAGE_KEY) || readCookie(USER_COOKIE_KEY);
}

export function setStoredChatbotUserId(userId: string): void {
  writeLocalStorage(USER_ID_STORAGE_KEY, userId);
  writeCookie(USER_COOKIE_KEY, userId);
}

/**
 * Conversation session id issued by GET /api-gateway/session.
 * Reads memory → localStorage → sessionStorage → shared cookie.
 */
export function getCachedConversationSessionId(): string | null {
  purgeLegacyClientSession();
  if (conversationSessionId) return conversationSessionId;

  const cached =
    readLocalStorage(API_SESSION_STORAGE_KEY) ||
    readSessionStorage(API_SESSION_STORAGE_KEY) ||
    readCookie(SESSION_COOKIE_KEY);

  if (cached) {
    conversationSessionId = cached;
    // Re-hydrate all stores so later same-origin reads stay consistent.
    writeLocalStorage(API_SESSION_STORAGE_KEY, cached);
    writeSessionStorage(API_SESSION_STORAGE_KEY, cached);
    return cached;
  }
  return null;
}

export function setConversationSessionId(sessionId: string): void {
  conversationSessionId = sessionId;
  writeLocalStorage(API_SESSION_STORAGE_KEY, sessionId);
  writeSessionStorage(API_SESSION_STORAGE_KEY, sessionId);
  writeCookie(SESSION_COOKIE_KEY, sessionId);
  removeSessionStorage(LEGACY_SESSION_STORAGE_KEY);
  removeLocalStorage(LEGACY_SESSION_STORAGE_KEY);
}

/**
 * Adopt a session handed off from auth-web → school-web (login redirect query params).
 * Returns true when a session id was applied.
 */
export function adoptChatbotSessionFromAuth(params: {
  sessionId?: string | null;
  userId?: string | null;
}): boolean {
  const sessionId = params.sessionId?.trim();
  if (!sessionId) return false;
  setConversationSessionId(sessionId);
  const userId = params.userId?.trim();
  if (userId) setStoredChatbotUserId(userId);
  return true;
}

export function clearConversationSessionId(): void {
  conversationSessionId = null;
  sessionFetchPromise = null;
  removeSessionStorage(API_SESSION_STORAGE_KEY);
  removeLocalStorage(API_SESSION_STORAGE_KEY);
  clearCookie(SESSION_COOKIE_KEY);
  removeSessionStorage(LEGACY_SESSION_STORAGE_KEY);
  removeLocalStorage(LEGACY_SESSION_STORAGE_KEY);
}

/** Deduplicate concurrent GET /session calls. */
export function withSessionFetchLock(fetcher: () => Promise<string>): Promise<string> {
  const existing = getCachedConversationSessionId();
  if (existing) return Promise.resolve(existing);
  if (sessionFetchPromise) return sessionFetchPromise;

  sessionFetchPromise = fetcher()
    .then((id) => {
      setConversationSessionId(id);
      return id;
    })
    .finally(() => {
      sessionFetchPromise = null;
    });

  return sessionFetchPromise;
}

/**
 * @deprecated Prefer ensureChatbotSession / getCachedConversationSessionId.
 * Kept for export compatibility — returns only gateway-issued ids.
 */
export function getSessionId(): string {
  return getCachedConversationSessionId() ?? '';
}

export type { RagQueryResponse };
