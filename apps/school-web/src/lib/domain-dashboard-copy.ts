import type { DomainId } from '@edinnoverse/config';

/** Short display names used in dashboard hero and learning-path headings. */
export const DOMAIN_DISPLAY_NAME: Record<DomainId, string> = {
  agritech: 'AgriTech',
  'smart-infra': 'Smart Infra',
  mobility: 'Mobility',
  defence: 'Defence',
  aerospace: 'Aerospace',
  'it-ai': 'IT & AI',
  health: 'Health Tech',
};

/** Domain names as written in the Figma home screens. */
export const DOMAIN_FIGMA_NAME: Record<DomainId, string> = {
  agritech: 'Agritech',
  'smart-infra': 'Smart Infra and Automation',
  mobility: 'Mobility and Automotive Tech',
  defence: 'Defence Tech',
  aerospace: 'Aerospace Tech',
  'it-ai': 'AI and IT',
  health: 'Health Tech',
};

export function getDomainInterestSubtitle(domainId: DomainId): string {
  const label = DOMAIN_DISPLAY_NAME[domainId];
  return `Your interest domain is ${label}. Explore chapters, topics and projects made for you.`;
}

export function getDomainCareerPathTitle(domainId: DomainId): string {
  return `${DOMAIN_DISPLAY_NAME[domainId]} Career Path`;
}
