import {
  getValidAccessToken,
  handleAuthFailure,
  refreshAccessToken,
  tokenManager,
} from '@/lib/auth';

/** Only 401 means the session may be expired — not permission errors like 403. */
const SESSION_RETRY_STATUS = 401;

function withBearerAuth(headers: HeadersInit | undefined, token: string): Headers {
  const next = new Headers(headers);
  next.set('Authorization', `Bearer ${token}`);
  return next;
}

/**
 * Authenticated fetch with proactive token refresh and one automatic retry on 401.
 * 403 (forbidden) and other API errors are returned to the caller — they must not log the user out.
 */
export async function fetchWithAuth(
  input: string,
  init: RequestInit = {},
  accessToken?: string,
): Promise<Response> {
  let token = accessToken
    ? accessToken.replace(/^Bearer\s+/i, '').trim()
    : await getValidAccessToken();

  if (!token) {
    throw new Error('Authentication required. Please login again.');
  }

  const makeRequest = (authToken: string) =>
    fetch(input, {
      ...init,
      credentials: init.credentials ?? 'include',
      headers: withBearerAuth(init.headers, authToken),
    });

  let response = await makeRequest(token);
  if (response.status !== SESSION_RETRY_STATUS) {
    return response;
  }

  const refreshedToken = await refreshAccessToken();
  if (!refreshedToken) {
    handleAuthFailure();
    return response;
  }

  response = await makeRequest(refreshedToken);
  if (response.status === SESSION_RETRY_STATUS) {
    handleAuthFailure();
  }

  return response;
}

export async function fetchJsonWithAuth<T>(
  input: string,
  init: RequestInit = {},
  accessToken?: string,
): Promise<T> {
  const response = await fetchWithAuth(input, init, accessToken);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message =
      (errorData as { message?: string }).message ||
      `Request failed: ${response.status}`;
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export { tokenManager };
