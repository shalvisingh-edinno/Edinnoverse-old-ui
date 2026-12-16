'use client';

import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '@edinnoverse/ui';
import type { DomainChapter } from '@/lib/domain-content';
import { fetchLmsChapterById, fetchLmsChapters } from '@/lib/lms-api';
import { tokenManager } from '@/lib/auth';
import { readStoredAdminLmsPreview } from '@/lib/admin-lms-preview';

export function useResolveLmsChapter(chapterId: string) {
  const [chapter, setChapter] = useState<DomainChapter | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function resolveChapter() {
      setLoading(true);
      setError(null);
      setChapter(null);

      const { access_token } = tokenManager.getTokens();
      const token = access_token ?? undefined;
      const preview = readStoredAdminLmsPreview();

      try {
        const result = await fetchLmsChapterById(chapterId, token);
        if (!cancelled) {
          setChapter(
            preview?.active
              ? { ...result.chapter, progress: 0, isUnlocked: true }
              : result.chapter,
          );
          setLoading(false);
        }
        return;
      } catch (detailError) {
        // Detail failed — try chapters list from API only (no static content).
        try {
          const { chapters } = await fetchLmsChapters(token);
          const fromList = chapters.find(
            (item) => item.apiId === chapterId || String(item.id) === chapterId,
          );
          if (fromList) {
            if (!cancelled) {
              setChapter(
                preview?.active
                  ? { ...fromList, progress: 0, isUnlocked: true }
                  : fromList,
              );
              setLoading(false);
            }
            return;
          }
        } catch {
          // List also failed.
        }

        if (!cancelled) {
          setError(
            getApiErrorMessage(detailError, 'Failed to load chapter. Please try again.'),
          );
          setLoading(false);
        }
      }
    }

    void resolveChapter();

    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  return { chapter, loading, error };
}
