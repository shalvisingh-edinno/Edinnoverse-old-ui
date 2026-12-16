'use client';

import { useEffect, useState } from 'react';
import { tokenManager } from '@/lib/auth';
import { fetchLmsChapterById, fetchLmsChapterTopics } from '@/lib/lms-api';

export interface LmsTopicPosition {
  chapterNumber: number | null;
  chapterTitle: string | null;
  /** 1-based position of the topic inside its chapter (null when unknown). */
  topicNumber: number | null;
}

type ChapterMeta = { number: number | null; title: string | null; topicIds: string[] };

/** Per-session cache so the video / ebook header and the topic navigator share one request. */
const chapterMetaCache = new Map<string, Promise<ChapterMeta>>();

function loadChapterMeta(chapterId: string): Promise<ChapterMeta> {
  const cached = chapterMetaCache.get(chapterId);
  if (cached) return cached;
  const token = tokenManager.getTokens().access_token ?? undefined;
  const request = Promise.allSettled([
    fetchLmsChapterById(chapterId, token),
    fetchLmsChapterTopics(chapterId, token),
  ]).then(([chapterResult, topicsResult]) => {
    const chapter = chapterResult.status === 'fulfilled' ? chapterResult.value.chapter : null;
    const topics =
      topicsResult.status === 'fulfilled'
        ? topicsResult.value.uiTopics
        : chapterResult.status === 'fulfilled'
          ? chapterResult.value.uiTopics
          : [];
    const rawNumber = Number(chapter?.id);
    return {
      number: Number.isFinite(rawNumber) && rawNumber > 0 ? rawNumber : null,
      title: chapter?.title ?? null,
      topicIds: topics.map((topic) => String(topic.id)),
    };
  });
  chapterMetaCache.set(chapterId, request);
  request.catch(() => chapterMetaCache.delete(chapterId));
  return request;
}

/**
 * Chapter number + topic position for Figma labels like "CHAPTER 01 · TOPIC 1.1".
 * Read-only GETs (same endpoints the breadcrumbs / topic navigator already use).
 */
export function useLmsTopicPosition(chapterId: string | null | undefined, topicId: string | null | undefined) {
  const [position, setPosition] = useState<LmsTopicPosition>({
    chapterNumber: null,
    chapterTitle: null,
    topicNumber: null,
  });

  useEffect(() => {
    if (!chapterId) return;
    let cancelled = false;
    void loadChapterMeta(chapterId).then((meta) => {
      if (cancelled) return;
      const index = topicId ? meta.topicIds.indexOf(String(topicId)) : -1;
      setPosition({
        chapterNumber: meta.number,
        chapterTitle: meta.title,
        topicNumber: index >= 0 ? index + 1 : null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [chapterId, topicId]);

  return position;
}

/** "Chapter 01 · Topic 1.1" style label from a position (falls back gracefully). */
export function formatTopicEyebrow(position: LmsTopicPosition, suffix?: string) {
  const parts: string[] = [];
  if (position.chapterNumber != null) {
    parts.push(`Chapter ${String(position.chapterNumber).padStart(2, '0')}`);
    if (position.topicNumber != null) parts.push(`Topic ${position.chapterNumber}.${position.topicNumber}`);
  } else {
    parts.push('Topic');
  }
  if (suffix) parts.push(suffix);
  return parts.join(' · ');
}
