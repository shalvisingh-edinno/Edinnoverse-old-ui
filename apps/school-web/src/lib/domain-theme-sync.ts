import type { DomainId } from '@edinnoverse/config';
import { mapApiDomainCodeToDomainId } from '@/lib/domain-api-mapping';
import { applyInterestedDomainFromApi, shouldApplyApiInterestedDomain } from '@/lib/domain-storage';

export type InterestedDomainSource =
  | string
  | null
  | undefined
  | { code?: string | null };

export function extractInterestedDomainCode(source?: InterestedDomainSource): string | null {
  if (!source) return null;
  if (typeof source === 'string') return source;
  return source.code ?? null;
}

/** Apply profile/chapters API interested domain when the user has not manually overridden it. */
export function applyApiDomainTheme(
  source: InterestedDomainSource,
  setDomainId: (id: DomainId) => void,
): DomainId | null {
  const domainId = mapApiDomainCodeToDomainId(extractInterestedDomainCode(source));
  if (!domainId || !shouldApplyApiInterestedDomain()) return null;
  applyInterestedDomainFromApi(domainId);
  setDomainId(domainId);
  return domainId;
}
