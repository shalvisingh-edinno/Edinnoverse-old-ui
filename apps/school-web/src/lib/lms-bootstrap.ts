import { applyInterestedDomainFromApi } from '@/lib/domain-storage';
import { mapApiDomainCodeToDomainId } from '@/lib/domain-api-mapping';
import { extractInterestedDomainCode } from '@/lib/domain-theme-sync';
import { fetchLmsChapters, type LmsChaptersResult } from '@/lib/lms-api';
import { fetchCurrentUserProfile } from '@/lib/user-profile';

let chaptersCache: LmsChaptersResult | null = null;
let chaptersInflight: Promise<LmsChaptersResult> | null = null;

export function peekLmsChaptersCache(): LmsChaptersResult | null {
  return chaptersCache;
}

/** Drop session chapter cache (e.g. admin preview refresh). */
export function clearLmsChaptersCache(): void {
  chaptersCache = null;
  chaptersInflight = null;
}

/** Patch cached chapters (e.g. after progress hydrate) without refetching the list. */
export function updateLmsChaptersCache(chapters: LmsChaptersResult['chapters']): void {
  if (!chaptersCache) return;
  chaptersCache = { ...chaptersCache, chapters };
}

/** Load chapters once per session; reuses in-flight / cached result. */
export function loadLmsChapters(
  accessToken: string,
  options?: { force?: boolean },
): Promise<LmsChaptersResult> {
  if (options?.force) {
    clearLmsChaptersCache();
  }
  if (chaptersCache) return Promise.resolve(chaptersCache);
  if (chaptersInflight) return chaptersInflight;

  chaptersInflight = fetchLmsChapters(accessToken)
    .then((result) => {
      chaptersCache = result;
      return result;
    })
    .finally(() => {
      chaptersInflight = null;
    });

  return chaptersInflight;
}

function persistDomainFromSources(...sources: Array<{ code?: string | null } | string | null | undefined>) {
  for (const source of sources) {
    const domainId = mapApiDomainCodeToDomainId(extractInterestedDomainCode(source));
    if (domainId) {
      applyInterestedDomainFromApi(domainId);
      return domainId;
    }
  }
  return null;
}

/**
 * Run on auth callback before navigating to LMS:
 * profile theme + chapters API — keeps user on “Signing you in…” until ready.
 */
export async function bootstrapLmsSession(accessToken: string): Promise<void> {
  const [profileResult, chaptersResult] = await Promise.allSettled([
    fetchCurrentUserProfile(accessToken),
    loadLmsChapters(accessToken),
  ]);

  const profileDomain =
    profileResult.status === 'fulfilled' ? profileResult.value.interested_domain : null;
  const chaptersDomain =
    chaptersResult.status === 'fulfilled' ? chaptersResult.value.interestedDomain : null;

  persistDomainFromSources(profileDomain, chaptersDomain);
}
