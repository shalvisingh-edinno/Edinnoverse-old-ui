import type { DomainId } from '@edinnoverse/config';

const MASCOT_BASE = '/assets/edinnoverse-image';

/** Filenames in `public/assets/edinnoverse-image/` — domain mascot robots. */
export const DOMAIN_MASCOT_FILES: Record<DomainId, string> = {
  agritech: 'Agri-Tech.png',
  'smart-infra': 'Smart Infra.png',
  mobility: 'Automotive Tech.png',
  defence: 'Defence Tech.png',
  aerospace: 'Aerospace.png',
  'it-ai': 'ai-it.png',
  health: 'Health Tech.png',
};

export function getDomainMascotUrl(domainId: DomainId): string {
  const fileName = DOMAIN_MASCOT_FILES[domainId];
  // Use simple paths for URL-safe filenames; encode only when needed (spaces, etc.).
  const needsEncoding = /[^a-zA-Z0-9._-]/.test(fileName);
  return needsEncoding
    ? `${MASCOT_BASE}/${encodeURIComponent(fileName)}`
    : `${MASCOT_BASE}/${fileName}`;
}
