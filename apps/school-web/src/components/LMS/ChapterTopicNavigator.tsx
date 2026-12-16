'use client';

import { useEffect, useState } from 'react';
import { toast } from '@edinnoverse/ui';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { BookOpen, ChevronDown, Play } from '@/components/icons';
import {
  isDiyLabAvailable,
  isEbookContentAvailable,
  isVideoContentAvailable,
  MEDIA_UNAVAILABLE_MESSAGES,
  activityShowsDiy,
  topicShowsEbook,
  topicShowsVideo,
} from '@/lib/chapter-media-display';
import { tokenManager } from '@/lib/auth';
import {
  fetchLmsChapterById,
  fetchLmsChapterTopics,
  type LmsContentItem,
} from '@/lib/lms-api';
import {
  fetchChapterProgressConfiguration,
  type ChapterProgressConfiguration,
} from '@/lib/lms-chapter-progress-api';
import { lmsRoutes } from '@/lib/lms-routes';

interface ChapterTopicNavigatorProps {
  chapterId: string;
  currentTopicId: string;
  currentMedia: 'video' | 'ebook';
  /** Full-height sidebar beside the ebook; card sits in the video column. */
  layout?: 'rail' | 'card';
}

export function ChapterTopicNavigator({
  chapterId,
  currentTopicId,
  currentMedia,
  layout = 'card',
}: ChapterTopicNavigatorProps) {
  const { navigate } = useLmsNavLoader();
  const [chapterTitle, setChapterTitle] = useState('Chapter');
  const [chapterNumber, setChapterNumber] = useState<number | null>(null);
  const [topics, setTopics] = useState<LmsContentItem[]>([]);
  const [configuration, setConfiguration] = useState<ChapterProgressConfiguration | null>(null);
  const [loading, setLoading] = useState(true);
  const [openTopicId, setOpenTopicId] = useState(currentTopicId);

  useEffect(() => {
    setOpenTopicId(currentTopicId);
  }, [currentTopicId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    void (async () => {
      const token = tokenManager.getTokens().access_token ?? undefined;
      try {
        const [chapterSettled, topicsSettled, configSettled] = await Promise.allSettled([
          fetchLmsChapterById(chapterId, token),
          fetchLmsChapterTopics(chapterId, token),
          fetchChapterProgressConfiguration(chapterId, token),
        ]);
        if (cancelled) return;
        setConfiguration(configSettled.status === 'fulfilled' ? configSettled.value : null);

        if (chapterSettled.status === 'fulfilled') {
          setChapterTitle(chapterSettled.value.chapter.title || 'Chapter');
          setChapterNumber(chapterSettled.value.chapter.id);
        }
        const loadedTopics =
          topicsSettled.status === 'fulfilled'
            ? topicsSettled.value.uiTopics
            : chapterSettled.status === 'fulfilled'
              ? chapterSettled.value.uiTopics
              : [];
        setTopics(loadedTopics);
      } catch {
        if (!cancelled) setTopics([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chapterId]);

  const openMedia = (item: LmsContentItem, action: 'video' | 'ebook') => {
    if (action === 'video' && !isVideoContentAvailable(item)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.video);
      return;
    }
    if (action === 'ebook' && !isEbookContentAvailable(item)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.ebook);
      return;
    }
    if (item.id === currentTopicId && action === currentMedia) return;
    navigate(lmsRoutes[action](chapterId, item.id, 'TOPIC'), 'Opening lesson…');
  };

  const openDiy = (item: LmsContentItem) => {
    if (activityShowsDiy(item, chapterNumber)) {
      navigate(
        lmsRoutes.blockyCode({
          chapterId,
          projectId: item.id,
          highlight: 'hardware',
        }),
        'Opening BlockyCode…',
      );
      return;
    }
    if (!isDiyLabAvailable(item)) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.diy);
      return;
    }
    navigate(
      lmsRoutes.diy(item.labId ?? '', {
        projectId: item.id,
        chapterId,
        domainId: item.progressDomainId,
      }),
      'Opening DIY…',
    );
  };

  const isRail = layout === 'rail';

  return (
    <div
      className={
        isRail
          ? 'flex h-full min-h-0 flex-col'
          : 'flex max-h-[min(36rem,70vh)] min-h-0 flex-col overflow-hidden rounded-2xl'
      }
      style={{
        background: 'var(--navbar-bg, #12081c)',
        border: isRail ? 'none' : '1px solid var(--color-border, rgba(255,255,255,0.12))',
        color: 'var(--color-text-primary, #f8fafc)',
      }}
    >
      <div
        className="shrink-0 border-b px-4 py-3"
        style={{ borderColor: 'var(--color-border, rgba(255,255,255,0.12))' }}
      >
        <p
          className="text-[10px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: 'var(--color-text-secondary, rgba(248,250,252,0.55))' }}
        >
          Chapter
        </p>
        <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug" title={chapterTitle}>
          {chapterTitle}
        </h3>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <p
          className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wide"
          style={{ color: 'var(--color-text-secondary, rgba(248,250,252,0.55))' }}
        >
          Topics
        </p>
        {loading ? (
          <p className="px-2 py-4 text-xs opacity-70">Loading topics…</p>
        ) : topics.length === 0 ? (
          <p className="px-2 py-4 text-xs opacity-70">No topics in this chapter.</p>
        ) : (
          <ul className="space-y-1">
            {topics.map((item, index) => {
              const isCurrent = item.id === currentTopicId;
              const isOpen = openTopicId === item.id;
              const showVideo = topicShowsVideo(item, configuration);
              const showEbook = topicShowsEbook(item, configuration);
              const showDiy = activityShowsDiy(item, chapterNumber);

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setOpenTopicId(isOpen ? '' : item.id)}
                    className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/10"
                    style={
                      isCurrent
                        ? { background: 'var(--badge-bg, rgba(255,255,255,0.08))' }
                        : undefined
                    }
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                      style={{
                        background: 'var(--badge-bg, rgba(255,255,255,0.1))',
                        color: 'var(--color-primary, #22d3ee)',
                      }}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">
                      <span className="line-clamp-2">{item.title}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 opacity-70 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className={`grid gap-1.5 px-2 pb-2 pt-1 ${showDiy ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      {showVideo ? (
                        <button
                          type="button"
                          onClick={() => openMedia(item, 'video')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold"
                          style={
                            isCurrent && currentMedia === 'video'
                              ? {
                                  background: 'var(--color-primary, #22d3ee)',
                                  color: '#081018',
                                }
                              : {
                                  background: 'transparent',
                                  color: 'var(--color-text-primary, #f8fafc)',
                                  border: '1px solid var(--color-border, rgba(255,255,255,0.18))',
                                }
                          }
                        >
                          <Play className="h-3 w-3" />
                          Video
                        </button>
                      ) : (
                        <span />
                      )}
                      {showEbook ? (
                        <button
                          type="button"
                          onClick={() => openMedia(item, 'ebook')}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold"
                          style={
                            isCurrent && currentMedia === 'ebook'
                              ? {
                                  background: 'var(--color-secondary, #e879f9)',
                                  color: '#120814',
                                }
                              : {
                                  background: 'transparent',
                                  color: 'var(--color-text-primary, #f8fafc)',
                                  border: '1px solid var(--color-border, rgba(255,255,255,0.18))',
                                }
                          }
                        >
                          <BookOpen className="h-3 w-3" />
                          Ebook
                        </button>
                      ) : (
                        <span />
                      )}
                      {showDiy ? (
                        <button
                          type="button"
                          onClick={() => openDiy(item)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold"
                          style={{
                            background: 'transparent',
                            color: 'var(--color-text-primary, #f8fafc)',
                            border: '1px solid var(--color-border, rgba(255,255,255,0.18))',
                          }}
                        >
                          DIY
                        </button>
                      ) : null}
                      {!showVideo && !showEbook && !showDiy && (
                        <p className="col-span-2 px-1 text-xs opacity-60">No video or ebook yet.</p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
