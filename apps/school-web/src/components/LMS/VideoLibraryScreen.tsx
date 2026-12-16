'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FullScreenLoader } from '@edinnoverse/ui';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { LmsBreadcrumbs, buildLmsCrumbs, lmsHomeCrumb, withLmsOrigin } from '@/components/LMS/LmsBreadcrumbs';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { BookGlyph, FgEyebrow, FigmaTwoPane, PlayGlyph } from '@/components/LMS/figma/FigmaLayout';
import { fetchProfileAnalyticsPage } from '@/lib/lms-profile-analytics-api';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { tokenManager } from '@/lib/auth';
import { topicShowsEbook, topicShowsVideo } from '@/lib/chapter-media-display';
import type { DomainChapter } from '@/lib/domain-content';
import { DOMAIN_FIGMA_NAME } from '@/lib/domain-dashboard-copy';
import { getFigmaDomainDesign } from '@/lib/figma-domain-design';
import { fetchLmsChapterTopics, type LmsContentItem } from '@/lib/lms-api';
import { loadLmsChapters, peekLmsChaptersCache } from '@/lib/lms-bootstrap';
import {
  fetchChapterProgress,
  fetchChapterProgressConfiguration,
  type ChapterProgressConfiguration,
  type ChapterProgressSnapshot,
} from '@/lib/lms-chapter-progress-api';
import { getChapterRouteId, lmsRoutes } from '@/lib/lms-routes';
import { fetchVideosByChapter, mergeChapterVideosIntoContentItems } from '@/lib/lms-videos-api';

const pad2 = (n: number) => String(n).padStart(2, '0');

export type LibraryKind = 'videos' | 'ebooks';

/** Wording + routes for each Figma library (Videos is the Figma frame; Ebooks mirrors it). */
const LIBRARY = {
  videos: {
    component: 'VIDEO' as const,
    title: 'Videos',
    libraryLabel: 'Video library',
    sideIntro: 'Choose a chapter to explore its topic lessons.',
    pageIntro: 'Watch one focused video for each topic. Your progress is saved automatically.',
    itemLabel: 'Video',
    itemNoun: 'topic video',
    doneNoun: 'videos',
    cardFooter: 'Video lesson',
    footerNote: 'Videos are organized by chapter and topic',
    loading: 'Loading videos…',
    empty: 'No videos are available for this chapter yet.',
    locked: 'Complete the previous chapter to unlock these videos.',
    doneBadge: 'Watched',
    startedBadge: (pct: number) => `${Math.round(pct)}% watched`,
    cta: { done: 'Watch again', started: 'Continue watching', fresh: 'Watch video' },
    opening: 'Opening lesson…',
    closeLabel: 'Close video library',
    action: 'Play',
  },
  ebooks: {
    component: 'EBOOK' as const,
    title: 'Ebooks',
    libraryLabel: 'Ebook library',
    sideIntro: 'Choose a chapter to explore its topic readings.',
    pageIntro: 'Read one focused ebook for each topic. Your progress is saved automatically.',
    itemLabel: 'Ebook',
    itemNoun: 'topic ebook',
    doneNoun: 'ebooks',
    cardFooter: 'Ebook reading',
    footerNote: 'Ebooks are organized by chapter and topic',
    loading: 'Loading ebooks…',
    empty: 'No ebooks are available for this chapter yet.',
    locked: 'Complete the previous chapter to unlock these ebooks.',
    doneBadge: 'Read',
    startedBadge: (pct: number) => `${Math.round(pct)}% read`,
    cta: { done: 'Read again', started: 'Continue reading', fresh: 'Read ebook' },
    opening: 'Opening ebook…',
    closeLabel: 'Close ebook library',
    action: 'Read',
  },
};

/** Completion % per topic id, from GET /lms/chapters/:id/progress (TOPIC · VIDEO / EBOOK rows). */
function componentProgressByTopic(
  snapshot: ChapterProgressSnapshot | null | undefined,
  componentCode: 'VIDEO' | 'EBOOK',
) {
  const map = new Map<string, number>();
  snapshot?.sections
    .filter((section) => section.sectionCode === 'TOPIC')
    .forEach((section) =>
      section.entities.forEach((entity) => {
        const item = entity.components.find((component) => component.componentCode === componentCode);
        if (item) map.set(entity.entityId, Math.max(0, Math.min(100, item.progressPercentage)));
      }),
    );
  return map;
}

function chapterNumberOf(chapter: DomainChapter, index: number) {
  return Number.isFinite(chapter.id) && chapter.id > 0 ? chapter.id : index + 1;
}

interface ChapterVideos {
  topics: LmsContentItem[];
  configuration: ChapterProgressConfiguration | null;
}

/**
 * Figma "Videos" library — chapters on the left, one card per topic video on
 * the right. Read-only: it reuses the chapter list, chapter progress and topic
 * endpoints, and opens lessons through the existing video / ebook routes.
 * `kind="ebooks"` renders the same screen for topic ebooks.
 */
export function VideoLibraryScreen({ kind = 'videos' }: { kind?: LibraryKind } = {}) {
  const copy = LIBRARY[kind];
  // The course catalog is the source of truth for the overall count, so this
  // header agrees with the matching tile on the home screen.
  const [glance, setGlance] = useState<{ done: number; total: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchProfileAnalyticsPage()
      .then((page) => {
        if (cancelled) return;
        const g = kind === 'ebooks' ? page.glance?.ebooksOpened : page.glance?.videosCompleted;
        if (!g) {
          setGlance(null);
          return;
        }
        setGlance({ done: 'opened' in g ? g.opened : g.completed, total: g.total });
      })
      .catch(() => {
        if (!cancelled) setGlance(null);
      });
    return () => {
      cancelled = true;
    };
  }, [kind]);
  const libraryHref = (chapterId?: string) =>
    kind === 'ebooks' ? lmsRoutes.ebookLibrary(chapterId) : lmsRoutes.videoLibrary(chapterId);
  const searchParams = useSearchParams();
  const { navigate } = useLmsNavLoader();
  const { domainId } = useDomainTheme();
  const { isAdminPreview } = useAdminLmsPreview();
  const design = getFigmaDomainDesign(domainId);

  const [chapters, setChapters] = useState<DomainChapter[] | null>(peekLmsChaptersCache()?.chapters ?? null);
  const [progress, setProgress] = useState<Record<string, ChapterProgressSnapshot | null>>({});
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('chapter'));
  const [chapterVideos, setChapterVideos] = useState<Record<string, ChapterVideos>>({});
  const [loadingTopics, setLoadingTopics] = useState(false);

  // Chapter list (cached from the dashboard when available).
  useEffect(() => {
    if (chapters) return;
    const { access_token } = tokenManager.getTokens();
    if (!access_token) {
      setChapters([]);
      return;
    }
    let cancelled = false;
    void loadLmsChapters(access_token)
      .then((result) => {
        if (!cancelled) setChapters(result.chapters);
      })
      .catch(() => {
        if (!cancelled) setChapters([]);
      });
    return () => {
      cancelled = true;
    };
  }, [chapters]);

  // Per-chapter progress (video completion counts on the left list).
  useEffect(() => {
    if (!chapters?.length || isAdminPreview) return;
    let cancelled = false;
    chapters.forEach((chapter) => {
      if (!chapter.apiId || chapter.isUnlocked === false) return;
      void fetchChapterProgress(chapter.apiId)
        .then((snapshot) => {
          if (!cancelled) setProgress((current) => ({ ...current, [chapter.apiId!]: snapshot }));
        })
        .catch(() => {
          if (!cancelled) setProgress((current) => ({ ...current, [chapter.apiId!]: null }));
        });
    });
    return () => {
      cancelled = true;
    };
  }, [chapters, isAdminPreview]);

  const selected = useMemo(() => {
    if (!chapters?.length) return null;
    return (
      chapters.find((chapter) => chapter.apiId === selectedId) ??
      chapters.find((chapter) => chapter.isUnlocked !== false && (chapter.progress ?? 0) < 100) ??
      chapters.find((chapter) => chapter.isUnlocked !== false) ??
      chapters[0]
    );
  }, [chapters, selectedId]);
  const selectedIndex = selected && chapters ? chapters.indexOf(selected) : -1;

  // Topics (+ video thumbnails) for the selected chapter.
  useEffect(() => {
    const chapterId = selected?.apiId;
    if (!chapterId || chapterVideos[chapterId]) return;
    let cancelled = false;
    setLoadingTopics(true);
    const token = tokenManager.getTokens().access_token ?? undefined;
    void Promise.allSettled([
      fetchLmsChapterTopics(chapterId, token),
      fetchVideosByChapter(chapterId),
      fetchChapterProgressConfiguration(chapterId, token),
    ]).then(([topicsResult, videosResult, configResult]) => {
      if (cancelled) return;
      const topics = topicsResult.status === 'fulfilled' ? topicsResult.value.uiTopics : [];
      const videos = videosResult.status === 'fulfilled' ? videosResult.value : [];
      setChapterVideos((current) => ({
        ...current,
        [chapterId]: {
          topics: mergeChapterVideosIntoContentItems(topics, videos),
          configuration: configResult.status === 'fulfilled' ? configResult.value : null,
        },
      }));
      setLoadingTopics(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selected?.apiId, chapterVideos]);

  const counts = (chapter: DomainChapter) => {
    const map = chapter.apiId ? componentProgressByTopic(progress[chapter.apiId], copy.component) : new Map<string, number>();
    const total = map.size || chapter.topics || 0;
    const done = [...map.values()].filter((pct) => pct >= 100).length;
    return { done, total };
  };
  const computed = (chapters ?? []).reduce(
    (sum, chapter) => {
      const c = counts(chapter);
      return { done: sum.done + c.done, total: sum.total + c.total };
    },
    { done: 0, total: 0 },
  );
  const totals = glance ?? computed;

  const current = selected?.apiId ? chapterVideos[selected.apiId] : undefined;
  const watchMap = selected?.apiId ? componentProgressByTopic(progress[selected.apiId], copy.component) : new Map<string, number>();
  const videoTopics = (current?.topics ?? []).filter((topic) =>
    kind === 'ebooks'
      ? topicShowsEbook(topic, current?.configuration ?? null)
      : topicShowsVideo(topic, current?.configuration ?? null) || topic.hasVideo,
  );
  const watchedCount = videoTopics.filter((topic) => (watchMap.get(topic.id) ?? 0) >= 100).length;
  const chapterNo = selected && selectedIndex >= 0 ? chapterNumberOf(selected, selectedIndex) : null;

  const openVideo = (topic: LmsContentItem) => {
    if (!selected) return;
    const chapterRouteId = getChapterRouteId(selected);
    navigate(
      withLmsOrigin(
        kind === 'ebooks'
          ? lmsRoutes.ebook(chapterRouteId, topic.id, 'TOPIC')
          : lmsRoutes.video(chapterRouteId, topic.id, 'TOPIC'),
        kind,
      ),
      copy.opening,
    );
  };

  return (
    <DomainThemedShell sceneVariant="detail">
      <FullScreenLoader open={chapters === null} message="Edibot is getting things ready..." />
      <LmsAppHeader />

      <FigmaTwoPane
        sideWidth="lg:grid-cols-[318px_minmax(0,1fr)]"
        mainClassName="lg:!px-[54px] lg:!pt-[30px]"
        side={
          <>
            <FgEyebrow>Edinnoverse · Library</FgEyebrow>
            <h2 className="mt-[14px] text-[18px] font-bold leading-none text-[#20242B]">{copy.title}</h2>
            <p className="mt-2 text-[12px] leading-[18px] text-[#7B8799]">{copy.sideIntro}</p>
            <div className="mb-3 mt-[18px] border-t border-[#E3E7EE]" />
            <div className="-mx-1 flex min-h-0 flex-col gap-1.5 overflow-y-auto pr-1">
              {(chapters ?? []).map((chapter, index) => {
                const locked = chapter.isUnlocked === false;
                const active = selected === chapter;
                const c = counts(chapter);
                return (
                  <button
                    key={chapter.apiId ?? chapter.id}
                    type="button"
                    disabled={locked}
                    onClick={() => setSelectedId(chapter.apiId ?? null)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                      active
                        ? 'bg-[var(--fg-action-soft)] shadow-[inset_3px_0_0_var(--fg-action)]'
                        : 'hover:bg-[#F5F7FB]'
                    } ${locked ? 'cursor-not-allowed' : ''}`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        locked ? 'bg-[#F2F4F8] text-xs' : 'bg-[#EEF1F7] text-[var(--fg-navy)]'
                      }`}
                      aria-hidden
                    >
                      {locked ? '🔒' : kind === 'ebooks' ? <BookGlyph /> : <PlayGlyph />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] font-bold leading-none text-[#293142]">
                        Chapter {pad2(chapterNumberOf(chapter, index))}
                      </span>
                      <span className="mt-1 block truncate text-[10px] leading-[13.5px] text-[#7E899A]">{chapter.title}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-bold text-[#7A879D]">
                      {isAdminPreview ? c.total : `${c.done}/${c.total}`}
                    </span>
                  </button>
                );
              })}
            </div>
            {!isAdminPreview ? (
              <div className="mt-auto pt-6">
                <p className="text-[11px] leading-none text-[#627089]">
                  {totals.done} of {totals.total} {copy.doneNoun} complete
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8ECF2]">
                  <div
                    className="h-full rounded-full bg-[var(--fg-action)]"
                    style={{ width: `${totals.total ? Math.round((totals.done / totals.total) * 100) : 0}%` }}
                  />
                </div>
              </div>
            ) : null}
          </>
        }
      >
        <div className="flex items-start justify-between gap-4 [&_ol]:!text-[14px]">
          <LmsBreadcrumbs
            items={buildLmsCrumbs(
              lmsHomeCrumb(),
              { label: copy.title, href: libraryHref() },
              ...(selected?.apiId && chapterNo != null
                ? [{ label: `Chapter ${chapterNo}`, href: libraryHref(selected.apiId) }]
                : []),
            )}
          />
        </div>

        <FgEyebrow className="mt-1">
          {DOMAIN_FIGMA_NAME[domainId]} · {copy.libraryLabel}
        </FgEyebrow>
        <h1 className="mt-[19px] text-[28px] font-bold leading-[1.2] text-[#191D23] lg:text-[34px]">
          {selected?.title ?? copy.libraryLabel}
        </h1>
        <p className="mt-3 text-[14px] leading-[22.4px] text-[#68758A]">
          {copy.pageIntro}
        </p>

        <div className="mt-[26px] flex flex-wrap items-end justify-between gap-4 border-t border-[#E3E7EE] pt-7">
          <div>
            <h2 className="text-[19px] font-bold leading-none text-[#171A20]">
              {chapterNo != null ? `Chapter ${pad2(chapterNo)} ${copy.doneNoun}` : copy.title}
            </h2>
            <p className="mt-[9px] text-[12px] leading-none text-[#748096]">
              {videoTopics.length} {copy.itemNoun}{videoTopics.length === 1 ? '' : 's'}
              {!isAdminPreview ? ` · ${watchedCount} completed` : ''}
            </p>
          </div>
          {!isAdminPreview ? (
            <div className="mb-1 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-[#E8ECF2]">
              <div
                className="h-full rounded-full bg-[var(--fg-action)]"
                style={{ width: `${videoTopics.length ? Math.round((watchedCount / videoTopics.length) * 100) : 0}%` }}
              />
            </div>
          ) : null}
        </div>

        <div className="mt-[26px] grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loadingTopics && !current ? (
            <p className="col-span-full py-10 text-center text-sm text-[var(--fg-body)]">{copy.loading}</p>
          ) : videoTopics.length === 0 ? (
            <p className="col-span-full py-10 text-center text-sm text-[var(--fg-body)]">
              {selected?.isUnlocked === false
                ? copy.locked
                : copy.empty}
            </p>
          ) : (
            videoTopics.map((topic) => {
              const topicIndex = (current?.topics ?? []).indexOf(topic);
              const pct = isAdminPreview ? 0 : watchMap.get(topic.id) ?? (topic.completed ? 100 : 0);
              const watched = pct >= 100;
              const started = pct > 0 && !watched;
              return (
                <article
                  key={topic.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#E8ECF2] bg-white shadow-[0_6px_18px_rgba(16,28,86,0.06)]"
                >
                  <button
                    type="button"
                    onClick={() => openVideo(topic)}
                    className="relative block h-[172px] w-full overflow-hidden bg-[#1b2742]"
                    aria-label={`${copy.action} ${topic.title}`}
                  >
                    {topic.thumbnailUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={topic.thumbnailUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span
                        className="block h-full w-full"
                        style={{
                          backgroundImage: design.heroImage ? `url("${design.heroImage}")` : design.heroFallback,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center 18%',
                        }}
                      />
                    )}
                    <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(16,28,86,0.25))]" />
                    <span className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-lg text-[var(--fg-success)] shadow-[0_6px_16px_rgba(16,28,86,0.25)]">
                      {watched ? '✓' : kind === 'ebooks' ? <BookGlyph /> : <PlayGlyph />}
                    </span>
                    {!isAdminPreview ? (
                      <span className="absolute bottom-2 right-2 rounded-md bg-[#101C56]/80 px-2 py-0.5 text-[11px] font-medium text-white">
                        {watched ? copy.doneBadge : started ? copy.startedBadge(pct) : 'Not started'}
                      </span>
                    ) : null}
                  </button>
                  <div className="flex flex-1 flex-col px-3 pb-3 pt-[14px]">
                    <p className="text-[9px] font-extrabold uppercase leading-none tracking-[0.81px] text-[#71809A]">
                      Topic {chapterNo ?? ''}.{topicIndex + 1} · {copy.itemLabel}
                      {kind === 'videos' && topic.duration ? ` · ${topic.duration}` : ''}
                    </p>
                    <h3 className="mt-2 text-[14px] font-bold leading-[18.2px] text-[#171A20]">{topic.title}</h3>
                    {topic.description ? (
                      <p className="mt-2 line-clamp-2 text-[10px] leading-[14.5px] text-[#6F7B8E]">{topic.description}</p>
                    ) : null}
                    <div className="mt-auto pt-3">
                      <div className="flex items-center justify-between text-[9px] leading-none text-[#77849A]">
                        <span>
                          {isAdminPreview ? 'Preview' : watched ? '✓ Completed' : started ? 'In progress' : 'Not started'}
                        </span>
                        <span>{copy.cardFooter}</span>
                      </div>
                      <div className="mt-1.5 h-[5px] w-full overflow-hidden rounded-full bg-[#E8ECF2]">
                        <div className="h-full rounded-full bg-[var(--fg-action)]" style={{ width: `${pct}%` }} />
                      </div>
                      <button type="button" onClick={() => openVideo(topic)} className="fg-btn mt-[10px] h-[44px] w-full gap-[9px] !py-0 text-[11px] font-semibold">
                        {watched ? copy.cta.done : started ? copy.cta.started : copy.cta.fresh} <span aria-hidden>→</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <p className="mt-[60px] text-right text-[11px] leading-none text-[#62728A]">{copy.footerNote}</p>
      </FigmaTwoPane>
    </DomainThemedShell>
  );
}
