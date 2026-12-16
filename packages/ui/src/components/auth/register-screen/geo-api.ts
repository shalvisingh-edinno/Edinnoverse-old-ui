import { getUserApiUrl } from '@edinnoverse/config';

export interface GeoCountry {
  id: string;
  name: string;
}

export interface GeoState {
  id: string;
  name: string;
  countryCode: string;
  stateCode: string;
}

export interface GeoCity {
  id: string;
  name: string;
  stateCode: string;
  stateName: string;
}

interface GeoListMeta {
  total?: number;
  limit?: number;
  offset?: number;
  hasMore?: boolean;
  cursor?: string;
}

interface GeoListPayload<T> {
  data?: T[];
  meta?: GeoListMeta;
}

interface GatewayEnvelope<T> {
  success?: boolean;
  status?: number;
  message?: string;
  data?: T;
}

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

async function fetchGeoPage<T>(
  path: string,
  query: Record<string, string | number>,
): Promise<{ items: T[]; hasMore: boolean }> {
  const url = new URL(getUserApiUrl(path));
  Object.entries(query).forEach(([key, value]) => {
    url.searchParams.set(key, String(value));
  });

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  const payload = (await response.json().catch(() => ({}))) as GatewayEnvelope<GeoListPayload<T>>;
  if (!response.ok) {
    throw new Error(payload.message || `Failed to load geo data (${response.status})`);
  }

  const body = payload.data;
  const items = Array.isArray(body?.data) ? body.data : [];
  const hasMore = Boolean(body?.meta?.hasMore);
  return { items, hasMore };
}

async function fetchAllGeoItems<T>(
  path: string,
  query: Record<string, string | number> = {},
): Promise<T[]> {
  const items: T[] = [];
  let offset = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { items: batch, hasMore } = await fetchGeoPage<T>(path, {
      ...query,
      limit: PAGE_SIZE,
      offset,
    });
    items.push(...batch);
    if (!hasMore || batch.length === 0) break;
    offset += PAGE_SIZE;
  }

  return items;
}

export async function fetchCountries(): Promise<GeoCountry[]> {
  return fetchAllGeoItems<GeoCountry>('/geo/countries');
}

export async function fetchStates(countryId: string): Promise<GeoState[]> {
  if (!countryId.trim()) return [];
  return fetchAllGeoItems<GeoState>('/geo/states', { country: countryId.trim() });
}

export async function fetchCities(countryId: string, stateCode: string): Promise<GeoCity[]> {
  if (!countryId.trim() || !stateCode.trim()) return [];
  return fetchAllGeoItems<GeoCity>('/geo/cities', {
    country: countryId.trim(),
    state: stateCode.trim(),
  });
}

export interface VerifyPhonePayload {
  countryCode: string;
  phoneNumber: string;
}

export interface VerifyPhoneResult {
  available?: boolean;
  message?: string;
  [key: string]: unknown;
}

/**
 * POST /api/v1/user/users/verify-phone
 * `countryCode` must be the country list `id` (e.g. "IN").
 * `phoneNumber` is the national number without dial prefix.
 */
export async function verifyPhoneNumber(
  payload: VerifyPhonePayload,
): Promise<VerifyPhoneResult> {
  const countryCode = payload.countryCode.trim().toUpperCase();
  const phoneNumber = payload.phoneNumber.replace(/[^\d]/g, '');

  if (!countryCode || !phoneNumber) {
    throw new Error('Country and phone number are required.');
  }

  const response = await fetch(getUserApiUrl('/users/verify-phone'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ countryCode, phoneNumber }),
  });

  const payloadJson = (await response.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    data?: VerifyPhoneResult;
  };

  if (!response.ok) {
    throw new Error(payloadJson.message || 'Phone number verification failed.');
  }

  const data = payloadJson.data ?? { message: payloadJson.message };
  if (data.available === false) {
    throw new Error(payloadJson.message || 'This phone number is already registered.');
  }

  return data;
}
