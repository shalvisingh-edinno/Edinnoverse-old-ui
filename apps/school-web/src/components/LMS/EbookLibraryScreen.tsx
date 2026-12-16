'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FullScreenLoader, toast } from '@edinnoverse/ui';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { LmsBreadcrumbs, buildLmsCrumbs, lmsHomeCrumb, withLmsOrigin } from '@/components/LMS/LmsBreadcrumbs';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { BookGlyph, FgEyebrow, FigmaTwoPane } from '@/components/LMS/figma/FigmaLayout';
import {
  LibraryChapterSide,
  LibraryProgressFooter,
  chapterNumberOf,
  pad2,
  useLibraryChapters,
} from '@/components/LMS/figma/LibraryChapterSide';
import {
  LibraryActionPill,
  LibraryAllChaptersHeader,
  LibraryChapterRow,
  LibraryItemRow,
} from '@/components/LMS/figma/LibraryAccordion';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { tokenManager } from '@/lib/auth';
import { MEDIA_UNAVAILABLE_MESSAGES, isEbookContentAvailable, topicShowsEbook } from '@/lib/chapter-media-display';
import { fetchProfileAnalyticsPage } from '@/lib/lms-profile-analytics-api';
import { DOMAIN_FIGMA_NAME } from '@/lib/domain-dashboard-copy';
import { fetchLmsChapterTopics, type LmsContentItem } from '@/lib/lms-api';
import {
  fetchChapterProgress,
  fetchChapterProgressConfiguration,
  type ChapterProgressConfiguration,
  type ChapterProgressSnapshot,
} from '@/lib/lms-chapter-progress-api';
import { getChapterRouteId, lmsRoutes } from '@/lib/lms-routes';

interface ChapterEbooks {
  topics: LmsContentItem[];
  configuration: ChapterProgressConfiguration | null;
  progress: ChapterProgressSnapshot | null;
}

/** Ebook completion % per topic id (TOPIC · EBOOK rows of chapter progress). */
function ebookProgressByTopic(snapshot: ChapterProgressSnapshot | null | undefined) {
  const map = new Map<string, number>();
  snapshot?.sections
    .filter((section) => section.sectionCode === 'TOPIC')
    .forEach((section) =>
      section.entities.forEach((entity) => {
        const item = entity.components.find((component) => component.componentCode === 'EBOOK');
        if (item) map.set(entity.entityId, Math.max(0, Math.min(100, item.progressPercentage)));
      }),
    );
  return map;
}

/**
 * Figma "Ebook library" — chapters on the left; on the right one accordion
 * card per chapter listing its topic ebooks (Chapter → Topic → Ebook). Opens
 * ebooks through the existing ebook route (breadcrumb starts at Ebooks).
 */
export function EbookLibraryScreen() {
  const searchParams = useSearchParams();
  const { navigate } = useLmsNavLoader();
  const { domainId } = useDomainTheme();
  const { isAdminPreview } = useAdminLmsPreview();
  const { chapters, selected, setSelectedId } = useLibraryChapters(searchParams.get('chapter'));

  const [data, setData] = useState<Record<string, ChapterEbooks>>({});
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [glance, setGlance] = useState<{ opened: number; total: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchProfileAnalyticsPage()
      .then((page) => {
        if (!cancelled) setGlance(page.glance?.ebooksOpened ?? null);
      })
      .catch(() => {
        if (!cancelled) setGlance(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Expand the selected chapter (first open unfinished one by default).
  useEffect(() => {
    if (selected?.apiId) setOpenIds((current) => new Set(current).add(selected.apiId!));
  }, [selected?.apiId]);

  // Topics + CTA config + progress for every open chapter (counts on each card).
  useEffect(() => {
    if (!chapters?.length) return;
    const token = tokenManager.getTokens().access_token ?? undefined;
    let cancelled = false;
    chapters.forEach((chapter) => {
      const id = chapter.apiId;
      if (!id || chapter.isUnlocked === false || data[id]) return;
      void Promise.allSettled([
        fetchLmsChapterTopics(id, token),
        isAdminPreview ? Promise.resolve(null) : fetchChapterProgressConfiguration(id, token),
        isAdminPreview ? Promise.resolve(null) : fetchChapterProgress(id, token),
      ]).then(([topicsResult, configResult, progressResult]) => {
        if (cancelled) return;
        setData((current) => ({
          ...current,
          [id]: {
            topics: topicsResult.status === 'fulfilled' ? topicsResult.value.uiTopics : [],
            configuration: configResult.status === 'fulfilled' ? configResult.value : null,
            progress: progressResult.status === 'fulfilled' ? progressResult.value : null,
          },
        }));
      });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapters, isAdminPreview]);

  const summary = (apiId?: string) => {
    const entry = apiId ? data[apiId] : undefined;
    // Count the ebooks that exist, so this agrees with the home tile.
    const ebooks = (entry?.topics ?? []).filter(
      (topic) => topicShowsEbook(topic, entry?.configuration ?? null) && isEbookContentAvailable(topic),
    );
    const progress = ebookProgressByTopic(entry?.progress);
    const done = ebooks.filter((topic) => (progress.get(topic.id) ?? 0) >= 100).length;
    return { entry, ebooks, progress, done };
  };
  // The course catalog is the source of truth for the overall count, so this
  // header agrees with the Ebooks tile on the home screen.
  const computed = (chapters ?? []).reduce(
    (sum, chapter) => {
      const s = summary(chapter.apiId);
      return { done: sum.done + s.done, total: sum.total + (s.entry ? s.ebooks.length : 0) };
    },
    { done: 0, total: 0 },
  );
  const totals = glance ? { done: glance.opened, total: glance.total } : computed;

  const toggle = (apiId: string) =>
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(apiId)) next.delete(apiId);
      else next.add(apiId);
      return next;
    });

  const openEbook = (chapterRouteId: string, topic: LmsContentItem) => {
    if (!topic.ebookUrl && !topic.ebookId && !topic.hasEbook) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.ebook);
      return;
    }
    navigate(withLmsOrigin(lmsRoutes.ebook(chapterRouteId, topic.id, 'TOPIC'), 'ebooks'), 'Opening ebook…');
  };

  return (
    <DomainThemedShell sceneVariant="detail">
      <FullScreenLoader open={chapters === null} message="Edibot is getting things ready..." />
      <LmsAppHeader />

      <FigmaTwoPane
        sideWidth="lg:grid-cols-[318px_minmax(0,1fr)]"
        mainClassName="lg:!px-[54px] lg:!pt-[30px]"
        side={
          <LibraryChapterSide
            title="Ebooks"
            intro="Choose a chapter to explore its ebooks."
            chapters={chapters}
            selected={selected}
            onSelect={(chapter) => {
              if (!chapter.apiId) return;
              setSelectedId(chapter.apiId);
              setOpenIds((current) => new Set(current).add(chapter.apiId!));
              document.getElementById(`lib-${chapter.apiId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            icon={<BookGlyph />}
            meta={(chapter) => {
              if (chapter.isUnlocked === false) return '0/0';
              const s = summary(chapter.apiId);
              return isAdminPreview ? s.ebooks.length : `${s.done}/${s.ebooks.length}`;
            }}
            footer={
              isAdminPreview ? null : (
                <LibraryProgressFooter
                  label={`${totals.done} of ${totals.total} ebooks complete`}
                  pct={totals.total ? (totals.done / totals.total) * 100 : 0}
                />
              )
            }
          />
        }
      >
        <LmsBreadcrumbs items={buildLmsCrumbs(lmsHomeCrumb(), { label: 'Ebooks', href: lmsRoutes.ebookLibrary() })} />
        <FgEyebrow className="mt-1">{DOMAIN_FIGMA_NAME[domainId]} · Library</FgEyebrow>
        <h1 className="mt-[19px] text-[28px] font-bold leading-[1.2] text-[#191D23] lg:text-[34px]">Ebook library</h1>
        <p className="mt-3 text-[14px] leading-[22.4px] text-[#68758A]">Browse one ebook for each topic, grouped by chapter.</p>

        <LibraryAllChaptersHeader flow="Chapter → Topic → Ebook" done={totals.done} total={totals.total} />

        <div className="mt-6 flex flex-col gap-4">
          {(chapters ?? []).map((chapter, index) => {
            const number = chapterNumberOf(chapter, index);
            const locked = chapter.isUnlocked === false;
            const id = chapter.apiId ?? String(chapter.id);
            const s = summary(chapter.apiId);
            const total = s.ebooks.length;
            const complete = !isAdminPreview && total > 0 && s.done >= total;
            return (
              <LibraryChapterRow
                key={id}
                id={`lib-${id}`}
                index={index}
                number={number}
                title={chapter.title}
                meta={`${chapter.topics || s.entry?.topics.length || 0} topics · ${total} ebooks${
                  isAdminPreview ? '' : ` · ${s.done} complete`
                }`}
                status={complete ? 'Complete' : s.done > 0 ? 'In progress' : 'Open'}
                complete={complete}
                locked={locked}
                open={!locked && openIds.has(id)}
                onToggle={() => {
                  if (locked) return;
                  toggle(id);
                }}
              >
                {!s.entry ? (
                  <p className="px-6 py-5 text-sm text-[var(--fg-body)]">Loading ebooks…</p>
                ) : s.ebooks.length === 0 ? (
                  <p className="px-6 py-5 text-sm text-[var(--fg-body)]">No ebooks are available for this chapter yet.</p>
                ) : (
                  s.ebooks.map((topic) => {
                    const topicIndex = s.entry!.topics.indexOf(topic);
                    const done = !isAdminPreview && (s.progress.get(topic.id) ?? 0) >= 100;
                    return (
                      <LibraryItemRow
                        key={topic.id}
                        eyebrow={`Topic ${pad2(number)}.${topicIndex + 1}`}
                        title={topic.title}
                        action={
                          <LibraryActionPill
                            label="Ebook"
                            done={done}
                            icon={<BookGlyph />}
                            onClick={() => openEbook(getChapterRouteId(chapter), topic)}
                          />
                        }
                      />
                    );
                  })
                )}
              </LibraryChapterRow>
            );
          })}
        </div>

        <p className="mt-8 text-right text-[11px] leading-none text-[#62728A]">Chapter → Topic → Ebook</p>
      </FigmaTwoPane>
    </DomainThemedShell>
  );
}
