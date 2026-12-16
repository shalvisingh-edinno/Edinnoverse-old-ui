import { getDomainLabel, LEARNING_DOMAINS, type DomainId } from '@edinnoverse/config';
import {
  mapApiDomainCodeToDomainId,
  mapApiDomainCodeToDomainIdOrDefault,
} from '@/lib/domain-api-mapping';
import type { EdiQuestResultData } from '@/lib/edi-quest-api';
import { getDomainTheme } from '@/lib/domain-themes';

export const EDI_QUEST_ACTIVITY_TAGS: Record<string, string> = {
  R: 'Builder',
  I: 'Thinker',
  A: 'Creator',
  S: 'Helper',
  E: 'Leader',
  C: 'Organizer',
};

export function normalizeEdiQuestResult(raw: unknown): EdiQuestResultData | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Partial<EdiQuestResultData>;
  if (!data.result_id && !data.attempt_id && !data.career_key) return null;

  return {
    ...(data as EdiQuestResultData),
    scores: data.scores ?? { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 },
    riasec_labels: data.riasec_labels ?? {
      R: 'Realistic',
      I: 'Investigative',
      A: 'Artistic',
      S: 'Social',
      E: 'Enterprising',
      C: 'Conventional',
    },
    career_scores: data.career_scores ?? {},
  };
}

export function resolveEdiQuestDomainId(result: EdiQuestResultData): DomainId {
  const fromCareerKey = mapApiDomainCodeToDomainId(result.career_key);
  if (fromCareerKey) return fromCareerKey;

  const topSector = Object.entries(result.career_scores ?? {})
    .sort(([, a], [, b]) => b - a)[0]?.[0];
  return mapApiDomainCodeToDomainIdOrDefault(topSector);
}

export function getTopCareerSectors(result: EdiQuestResultData, limit = 3): string[] {
  return Object.entries(result.career_scores ?? {})
    .sort(([, a], [, b]) => b - a)
    .slice(0, limit)
    .map(([key]) => key);
}

export function getEdiQuestActivityTag(result: EdiQuestResultData): string {
  const topActivity = EDI_QUEST_ACTIVITY_TAGS[result.top_category ?? ''] || 'Explorer';
  const secondActivity = EDI_QUEST_ACTIVITY_TAGS[result.second_category ?? ''] || '';
  return secondActivity ? `${topActivity} + ${secondActivity}` : topActivity;
}

export function getCareerSectorDisplay(careerKey: string) {
  const domainId = mapApiDomainCodeToDomainId(careerKey);
  if (!domainId) {
    return { name: careerKey, emoji: '🔬', colorClass: 'text-gray-700' };
  }

  const theme = getDomainTheme(domainId);
  const domain = LEARNING_DOMAINS.find((item) => item.id === domainId);

  return {
    name: getDomainLabel(domainId),
    emoji: domain?.icon ?? theme.icon,
    colorClass: theme.accent,
  };
}
