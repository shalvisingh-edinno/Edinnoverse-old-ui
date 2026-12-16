import { DEFAULT_DOMAIN_ID, type DomainId, isDomainId } from '@edinnoverse/config';

const STORAGE_KEY = 'student_domain';

/** In-memory for current tab session — resets on full page refresh. */
let manualDomainSelectionActive = false;

export function getStoredDomainId(): DomainId {
  if (typeof window === 'undefined') {
    return DEFAULT_DOMAIN_ID;
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  return isDomainId(stored) ? stored : DEFAULT_DOMAIN_ID;
}

/** True when the user already has a saved domain (skip default aerospace flash on load). */
export function hasPersistedDomainChoice(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(STORAGE_KEY) != null;
}

export function setStoredDomainId(domainId: DomainId) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, domainId);
  }
}

export function clearStoredDomainId() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
  manualDomainSelectionActive = false;
}

export function markDomainManuallySelected(): void {
  manualDomainSelectionActive = true;
}

/** Apply API/Edi-Quest interested domain — overrides stale manual picks until user changes domain again. */
export function applyInterestedDomainFromApi(domainId: DomainId) {
  manualDomainSelectionActive = false;
  setStoredDomainId(domainId);
}

export function shouldApplyApiInterestedDomain(): boolean {
  return !manualDomainSelectionActive;
}
