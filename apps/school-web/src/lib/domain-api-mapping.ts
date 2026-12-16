import { DEFAULT_DOMAIN_ID, type DomainId, isDomainId } from '@edinnoverse/config';

/** Maps API / Edi-Quest domain codes to internal `DomainId` values. */
const API_DOMAIN_CODE_TO_ID: Record<string, DomainId> = {
  automotive: 'mobility',
  mobility: 'mobility',
  agritech: 'agritech',
  'agri-tech': 'agritech',
  'smart-infra': 'smart-infra',
  smart_infra: 'smart-infra',
  defence: 'defence',
  defense: 'defence',
  aerospace: 'aerospace',
  'it-ai': 'it-ai',
  it: 'it-ai',
  ai: 'it-ai',
  health: 'health',
  'health-tech': 'health',
};

export function mapApiDomainCodeToDomainId(code?: string | null): DomainId | null {
  if (!code) return null;
  const normalized = code.trim().toLowerCase();
  if (isDomainId(normalized)) return normalized;
  return API_DOMAIN_CODE_TO_ID[normalized] ?? null;
}

export function mapApiDomainCodeToDomainIdOrDefault(
  code?: string | null,
  fallback: DomainId = DEFAULT_DOMAIN_ID,
): DomainId {
  return mapApiDomainCodeToDomainId(code) ?? fallback;
}

/** Prefer API-style domain codes when calling LMS progress endpoints. */
const DOMAIN_ID_TO_API_CODE: Record<DomainId, string> = {
  agritech: 'agri-tech',
  'smart-infra': 'smart-infra',
  mobility: 'mobility',
  defence: 'defence',
  aerospace: 'aerospace',
  'it-ai': 'it-ai',
  health: 'health',
};

export function mapDomainIdToApiCode(domainId: DomainId): string {
  return DOMAIN_ID_TO_API_CODE[domainId] ?? domainId;
}
