'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from '@/components/icons';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { tokenManager } from '@/lib/auth';
import { fetchLmsChapterById } from '@/lib/lms-api';
import { lmsRoutes } from '@/lib/lms-routes';

export type LmsCrumb = {
  label: string;
  href: string;
  chapterId?: string;
  currentTopicId?: string;
  currentMedia?: 'video' | 'ebook';
};

/** LMS home is always the root crumb. */
export function lmsHomeCrumb(label = 'LMS'): LmsCrumb {
  return { label, href: lmsRoutes.home() };
}

export function lmsChapterCrumb(chapterId: string, label = 'Chapter'): LmsCrumb {
  return { label, href: lmsRoutes.chapter(chapterId), chapterId };
}

export function lmsTopicCrumb(
  chapterId: string,
  topicId: string,
  media: 'video' | 'ebook',
  label = 'Topic',
): LmsCrumb {
  return {
    label,
    href: lmsRoutes[media](chapterId, topicId),
    chapterId,
    currentTopicId: topicId,
    currentMedia: media,
  };
}

/** Library a lesson / ebook / assessment / DIY was opened from (`?from=`). */
export type LmsOrigin = 'videos' | 'ebooks' | 'assessments' | 'projects';

/** Append `from=<library>` so the next screen's breadcrumb starts at that library. */
export function withLmsOrigin(href: string, from?: LmsOrigin | null): string {
  if (!from) return href;
  return `${href}${href.includes('?') ? '&' : '?'}from=${from}`;
}

/** Build a trail — every crumb must include href (all clickable). */
export function buildLmsCrumbs(...items: LmsCrumb[]): LmsCrumb[] {
  return items.filter((item) => Boolean(item.label && item.href));
}

interface LmsBreadcrumbsProps {
  items: LmsCrumb[];
  className?: string;
}

export function LmsBreadcrumbs({ items, className }: LmsBreadcrumbsProps) {
  const { navigate } = useLmsNavLoader();
  const [chapterTitle, setChapterTitle] = useState<string | null>(null);
  const chapterId = items.find((item) => item.chapterId)?.chapterId;

  useEffect(() => {
    if (!chapterId) {
      setChapterTitle(null);
      return;
    }
    let cancelled = false;
    const token = tokenManager.getTokens().access_token ?? undefined;
    void fetchLmsChapterById(chapterId, token)
      .then((result) => {
        if (!cancelled) setChapterTitle(result.chapter.title || null);
      })
      .catch(() => {
        if (!cancelled) setChapterTitle(null);
      });
    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  const displayItems = useMemo(
    () =>
      items.map((item) => {
        if (item.chapterId && !item.currentTopicId && (item.label === 'Chapter' || chapterTitle)) {
          return { ...item, label: chapterTitle || item.label };
        }
        return item;
      }),
    [items, chapterTitle],
  );

  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={className ?? 'min-w-0'}>
      <ol className="m-0 flex min-w-0 list-none items-center p-0 text-sm">
        {displayItems.map((item, index) => {
          const isLast = index === displayItems.length - 1;
          return (
            <li key={`${item.href}-${index}`} className="flex min-w-0 items-center">
              {index > 0 && (
                <ChevronRight
                  className="mx-1 h-3.5 w-3.5 shrink-0 opacity-40"
                  aria-hidden
                />
              )}
              <Link
                href={item.href}
                aria-current={isLast ? 'page' : undefined}
                title={item.label}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey ||
                    event.button !== 0
                  ) {
                    return;
                  }
                  event.preventDefault();
                  if (isLast) return;
                  navigate(item.href, 'Edibot is getting things ready...');
                }}
                className={`min-w-0 truncate no-underline transition-opacity hover:opacity-100 ${
                  isLast ? 'max-w-[9rem] font-semibold sm:max-w-[16rem]' : 'max-w-[5.5rem] font-medium opacity-70 sm:max-w-[10rem]'
                }`}
                style={{
                  color: isLast
                    ? 'var(--color-text-primary, #f8fafc)'
                    : 'var(--color-text-secondary, rgba(248,250,252,0.72))',
                }}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
