'use client';

import { useCallback, useRef } from 'react';
import {
  upsertComponentProgress,
  type ChapterProgressComponentCode,
  type ChapterProgressSectionCode,
} from '@/lib/lms-chapter-progress-api';
import { refreshResumeActivityAfterComplete } from '@/lib/lms-resume-activity-api';
import {
  awardXpCompleteInBackground,
  isXpUuid,
  type XpContentType,
} from '@/lib/lms-xp-api';

/**
 * Debounced component-progress reporter for video/ebook/DIY screens.
 * Once that chapter or component is already 100%, the progress save is not called again.
 * On 100% complete, immediately refreshes GET /lms/resume-activity (backend sequence)
 * and awards curriculum XP via POST /lms/xp/complete when configured.
 */
export function useComponentProgressReporter(params: {
  chapterId?: string | null;
  entityId?: string | null;
  sectionCode: ChapterProgressSectionCode;
  componentCode: ChapterProgressComponentCode;
  /** Media UUID for XP (video/ebook). Falls back to entityId when UUID-shaped. */
  xpEntityId?: string | null;
  /** Optional domain UUID — match EdiQuest interest → core, else bonus. */
  domainId?: string | null;
  grade?: number | null;
}) {
  const lastSentPct = useRef(0);
  const inFlight = useRef(false);
  const pendingPct = useRef<number | null>(null);
  const pendingPosition = useRef<number | undefined>(undefined);
  const xpAwardedRef = useRef(false);

  const reportProgress = useCallback(
    async (progressPercentage: number, lastPosition?: number) => {
      const chapterId = params.chapterId;
      const entityId = params.entityId;
      if (!chapterId || !entityId) return;

      const pct = Math.max(0, Math.min(100, Math.round(progressPercentage)));
      if (pct < lastSentPct.current && pct < 100) return;
      if (pct === lastSentPct.current && pct < 100) return;
      if (inFlight.current) {
        if (pendingPct.current == null || pct >= pendingPct.current) {
          pendingPct.current = pct;
          pendingPosition.current = lastPosition;
        }
        return;
      }

      inFlight.current = true;
      let nextPct = pct;
      let nextPosition = lastPosition;
      try {
        while (true) {
          await upsertComponentProgress({
            chapterId,
            entityId,
            sectionCode: params.sectionCode,
            componentCode: params.componentCode,
            progressPercentage: nextPct,
            lastPosition: nextPosition,
          });
          lastSentPct.current = nextPct;
          if (nextPct >= 100) {
            refreshResumeActivityAfterComplete();
            if (!xpAwardedRef.current) {
              const xpType: XpContentType | null =
                params.componentCode === 'VIDEO'
                  ? 'video'
                  : params.componentCode === 'EBOOK'
                    ? 'ebook'
                    : null;
              const xpEntityId = params.xpEntityId?.trim() || entityId;
              if (xpType && isXpUuid(xpEntityId)) {
                xpAwardedRef.current = true;
                awardXpCompleteInBackground({
                  type: xpType,
                  entity_id: xpEntityId,
                  chapter_id: chapterId,
                  domain_id: params.domainId ?? undefined,
                  grade: params.grade ?? undefined,
                });
              }
            }
          }
          const queued = pendingPct.current;
          if (queued == null || queued <= nextPct) {
            pendingPct.current = null;
            pendingPosition.current = undefined;
            break;
          }
          nextPct = queued;
          nextPosition = pendingPosition.current;
          pendingPct.current = null;
          pendingPosition.current = undefined;
        }
      } catch (error) {
        console.warn('[school-web] component progress save failed:', error);
      } finally {
        inFlight.current = false;
      }
    },
    [
      params.chapterId,
      params.entityId,
      params.sectionCode,
      params.componentCode,
      params.xpEntityId,
      params.domainId,
      params.grade,
    ],
  );

  return { reportProgress };
}
