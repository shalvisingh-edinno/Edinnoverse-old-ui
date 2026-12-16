export type DomainId =
  | 'agritech'
  | 'smart-infra'
  | 'mobility'
  | 'defence'
  | 'aerospace'
  | 'it-ai'
  | 'health';

export interface DomainOption {
  id: DomainId;
  label: string;
  icon: string;
}

/** Canonical list of the 7 learning domains (shared across auth + school). */
export const LEARNING_DOMAINS: DomainOption[] = [
  { id: 'agritech', label: 'AgriTech & Environmental Sustainability', icon: '🌱' },
  { id: 'smart-infra', label: 'Smart Infra & Automation', icon: '🏭' },
  { id: 'mobility', label: 'Mobility and Automotive Tech', icon: '🚗' },
  { id: 'defence', label: 'Defence Tech, Security & Disaster Management', icon: '🛡️' },
  { id: 'aerospace', label: 'Aerospace Tech', icon: '🚀' },
  { id: 'it-ai', label: 'Information Technology & AI', icon: '💻' },
  { id: 'health', label: 'Health Tech', icon: '🏥' },
];

export const DEFAULT_DOMAIN_ID: DomainId = 'aerospace';

export function isDomainId(value: string | null | undefined): value is DomainId {
  return LEARNING_DOMAINS.some((domain) => domain.id === value);
}

export function getDomainLabel(id: DomainId): string {
  return LEARNING_DOMAINS.find((domain) => domain.id === id)?.label ?? id;
}
