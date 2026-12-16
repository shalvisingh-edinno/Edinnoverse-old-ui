export type AppUserType = 'school' | 'admin';

const isDevelopment = process.env.NODE_ENV === 'development';

const DEFAULT_API_HOST = 'https://api-uat.edinnoverse.com';
const API_VERSION_PREFIX = '/api/v1';
const USER_ROUTE_PREFIX = '/user';

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, '');
}

function forceHttpsForUat(url: string): string {
  if (url.includes('api-uat.edinnoverse.com') && url.startsWith('http://')) {
    return url.replace(/^http:\/\//, 'https://');
  }
  return url;
}

/** Normalize host or partial base URL to `…/api/v1` (without `/user`). */
export function normalizeApiBaseUrl(url?: string): string {
  const raw = stripTrailingSlash((url || DEFAULT_API_HOST).trim());
  const host = forceHttpsForUat(raw);

  if (host.endsWith(API_VERSION_PREFIX)) {
    return host;
  }

  const withoutApiSuffix = host.replace(/\/api(?:\/v1)?(?:\/user)?$/, '');
  return `${withoutApiSuffix}${API_VERSION_PREFIX}`;
}

/** Backend API base URL (`…/api/v1`). */
export function getApiBaseUrl(): string {
  return normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);
}

const DEFAULT_MODELS_CDN = 'https://models.edinnoverse.com';

/**
 * CDN host for DIY GLB/FBX files (no trailing slash).
 * Browser loads go through the school-web `/cdn-models` rewrite to avoid CORS.
 */
export function getModelsCdnBaseUrl(): string {
  const configured = resolveEnvUrl(process.env.NEXT_PUBLIC_MODELS_CDN_BASE_URL);
  return stripTrailingSlash(configured || DEFAULT_MODELS_CDN);
}

/** Prefix a route with `/user`, e.g. `/auth/login` → `/user/auth/login`. */
export function withUserApiPath(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (normalizedPath === USER_ROUTE_PREFIX || normalizedPath.startsWith(`${USER_ROUTE_PREFIX}/`)) {
    return normalizedPath;
  }
  return `${USER_ROUTE_PREFIX}${normalizedPath}`;
}

/** Build a full user-service API URL, e.g. `/auth/login` → `…/api/v1/user/auth/login`. */
export function getUserApiUrl(path: string): string {
  return `${getApiBaseUrl()}${withUserApiPath(path)}`;
}

/**
 * Build an API Gateway URL under `/api/v1/api-gateway/…`
 * e.g. `/user-id` → `…/api/v1/api-gateway/user-id`.
 */
export function getApiGatewayUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const gatewayPrefix = '/api-gateway';
  if (
    normalizedPath === gatewayPrefix ||
    normalizedPath.startsWith(`${gatewayPrefix}/`)
  ) {
    return `${getApiBaseUrl()}${normalizedPath}`;
  }
  return `${getApiBaseUrl()}${gatewayPrefix}${normalizedPath}`;
}

/** Ignore localhost URLs in production (e.g. from a committed .env.local). */
function resolveEnvUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const normalized = stripTrailingSlash(url);
  if (!isDevelopment && normalized.includes('localhost')) {
    return undefined;
  }
  return normalized;
}

/** Central login app (auth-web) */
export function getAuthDomain(): string {
  const configured = resolveEnvUrl(process.env.NEXT_PUBLIC_AUTH_DOMAIN);
  if (configured) {
    return configured;
  }

  if (isDevelopment) {
    return 'http://localhost:3005';
  }

  return 'http://uat.edinnoverse.com';
}

/** Login / auth entry — homepage first; form lives at `/login`. */
export function getAuthLoginUrl(): string {
  return stripTrailingSlash(getAuthDomain());
}

/** Explicit auth form URL (login screen) */
export function getAuthSignInUrl(): string {
  return `${stripTrailingSlash(getAuthDomain())}/login`;
}

/** Build a URL on the central auth app */
export function getAuthUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${stripTrailingSlash(getAuthDomain())}${normalizedPath}`;
}

function appendQueryParam(url: string, key: string, value: string): string {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}${key}=${encodeURIComponent(value)}`;
}

/** Post-login redirect from auth-web to school-web or admin-web */
export function getPostLoginRedirectUrl(
  userType: AppUserType,
  token: string,
  ediQuestCompleted?: boolean,
  refreshToken?: string,
): string {
  const schoolOverride = resolveEnvUrl(process.env.NEXT_PUBLIC_SCHOOL_REDIRECT_URL);
  const adminOverride = resolveEnvUrl(process.env.NEXT_PUBLIC_ADMIN_REDIRECT_URL);

  let redirectUrl: string;

  // Build base callback URL
  if (userType === 'school' && schoolOverride) {
    redirectUrl = schoolOverride;
  } else if (userType === 'admin' && adminOverride) {
    redirectUrl = adminOverride;
  } else if (isDevelopment) {
    const callbackBase =
      userType === 'school'
        ? 'http://localhost:3000/auth/callback'
        : 'http://localhost:3004/auth/callback';
    redirectUrl = callbackBase;
  } else {
    const protocol = process.env.NEXT_PUBLIC_PROTOCOL || 'http';
    const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'edinnoverse.com';
    const schoolSubdomain = process.env.NEXT_PUBLIC_SCHOOL_SUBDOMAIN || 'school';
    const adminSubdomain = process.env.NEXT_PUBLIC_ADMIN_SUBDOMAIN || 'admin';
    const subdomain = userType === 'school' ? schoolSubdomain : adminSubdomain;
    redirectUrl = `${protocol}://${subdomain}.${rootDomain}/auth/callback`;
  }

  // Always add token
  redirectUrl = appendQueryParam(redirectUrl, 'token', token);

  // For school users, always add edi_quest_completed status (defaults to false if not provided)
  if (userType === 'school') {
    redirectUrl = appendQueryParam(redirectUrl, 'edi_quest_completed', String(ediQuestCompleted ?? false));
  }

  if (refreshToken) {
    redirectUrl = appendQueryParam(redirectUrl, 'refresh_token', refreshToken);
  }

  return redirectUrl;
}
