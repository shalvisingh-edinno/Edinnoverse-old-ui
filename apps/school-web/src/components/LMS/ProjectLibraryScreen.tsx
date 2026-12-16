'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { FullScreenLoader, showApiErrorToast, toast } from '@edinnoverse/ui';
import { DomainThemedShell } from '@/components/domain/DomainThemedShell';
import { LmsAppHeader } from '@/components/LMS/LmsAppHeader';
import { LmsBreadcrumbs, buildLmsCrumbs, lmsHomeCrumb, withLmsOrigin } from '@/components/LMS/LmsBreadcrumbs';
import { useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import { BookGlyph, FgEyebrow, FigmaTwoPane, PlayGlyph, SparkGlyph } from '@/components/LMS/figma/FigmaLayout';
import {
  LibraryActionPill,
  LibraryAllChaptersHeader,
  LibraryChapterRow,
  LibraryItemRow,
} from '@/components/LMS/figma/LibraryAccordion';
import {
  LibraryChapterSide,
  LibraryProgressFooter,
  chapterNumberOf,
  pad2,
  useLibraryChapters,
} from '@/components/LMS/figma/LibraryChapterSide';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { tokenManager } from '@/lib/auth';
import {
  isEbookContentAvailable,
  isVideoContentAvailable,
  MEDIA_UNAVAILABLE_MESSAGES,
  projectShowsDiy,
  projectShowsEbook,
  projectShowsVideo,
} from '@/lib/chapter-media-display';
import { DOMAIN_FIGMA_NAME } from '@/lib/domain-dashboard-copy';
import {
  fetchLmsChapterById,
  fetchLmsChapterProjects,
  fetchLmsProjectById,
  isAvailableDiyLabRoute,
  mapLmsProjectToContentItem,
  resolveContentItemLabRoute,
  type LmsContentItem,
} from '@/lib/lms-api';
import {
  fetchChapterProgress,
  fetchChapterProgressConfiguration,
  type ChapterProgressConfiguration,
  type ChapterProgressSnapshot,
} from '@/lib/lms-chapter-progress-api';
import { resolveDiyLabHref } from '@/lib/lms-diy-lab-href';
import type { DomainChapter } from '@/lib/domain-content';
import { chapterAllowsDiy } from '@/lib/chapter-media-display';
import { getChapterRouteId, lmsRoutes } from '@/lib/lms-routes';
import {
  fetchVideosByChapter,
  findChapterVideoForTopic,
  getCachedVideosByChapter,
  mergeChapterVideoIntoContentItem,
  mergeChapterVideosIntoContentItems,
} from '@/lib/lms-videos-api';

interface ChapterProjects {
  projects: LmsContentItem[];
  interestedDomain: string | null;
  configuration: ChapterProgressConfiguration | null;
  progress: ChapterProgressSnapshot | null;
}

const isApiResourceId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

const normalizeDomain = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');
const domainsMatch = (a?: string | null, b?: string | null) => {
  const left = normalizeDomain(a ?? '');
  const right = normalizeDomain(b ?? '');
  return Boolean(left && right && (left === right || left.includes(right) || right.includes(left)));
};

/** Project completion % per project id (PROJECT section rows of chapter progress). */
function projectProgressMap(snapshot: ChapterProgressSnapshot | null | undefined) {
  const map = new Map<string, number>();
  snapshot?.sections
    .filter((section) => section.sectionCode === 'PROJECT')
    .forEach((section) =>
      section.entities.forEach((entity) => map.set(entity.entityId, Math.max(0, Math.min(100, entity.entityProgress)))),
    );
  return map;
}

/**
 * Figma "Project library" — chapters on the left; on the right one accordion
 * card per chapter listing its projects (Chapter → Project). Video / Ebook /
 * DIY open through the same routes and checks as the chapter screen, and the
 * breadcrumb on those screens starts at Projects.
 */
export function ProjectLibraryScreen({ classId }: { classId?: string }) {
  const searchParams = useSearchParams();
  const { navigate } = useLmsNavLoader();
  const { domainId, domainLabel } = useDomainTheme();
  const { isAdminPreview } = useAdminLmsPreview();
  const { chapters, selected, setSelectedId } = useLibraryChapters(searchParams.get('chapter'));

  const [byChapter, setByChapter] = useState<Record<string, ChapterProjects>>({});
  const [progress, setProgress] = useState<Record<string, ChapterProgressSnapshot | null>>({});
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [showAllDomains, setShowAllDomains] = useState(false);
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    if (selected?.apiId) setOpenIds((current) => new Set(current).add(selected.apiId!));
  }, [selected?.apiId]);

  // Progress for every open chapter (completion counts on each card).
  useEffect(() => {
    if (!chapters?.length || isAdminPreview) return;
    const token = tokenManager.getTokens().access_token ?? undefined;
    let cancelled = false;
    chapters.forEach((chapter) => {
      const id = chapter.apiId;
      if (!id || chapter.isUnlocked === false) return;
      void fetchChapterProgress(id, token)
        .then((snapshot) => {
          if (!cancelled) setProgress((current) => ({ ...current, [id]: snapshot }));
        })
        .catch(() => {
          if (!cancelled) setProgress((current) => ({ ...current, [id]: null }));
        });
    });
    return () => {
      cancelled = true;
    };
  }, [chapters, isAdminPreview]);

  // Projects (+ videos, CTA configuration) for each expanded chapter.
  useEffect(() => {
    if (!chapters?.length) return;
    const token = tokenManager.getTokens().access_token ?? undefined;
    let cancelled = false;
    chapters.forEach((chapter) => {
      const id = chapter.apiId;
      if (!id || chapter.isUnlocked === false || !openIds.has(id) || byChapter[id]) return;
      void Promise.allSettled([
        fetchLmsChapterById(id, token),
        fetchLmsChapterProjects(id, token),
        fetchVideosByChapter(id, token),
        isAdminPreview ? Promise.resolve(null) : fetchChapterProgressConfiguration(id, token),
      ]).then(([detailResult, projectsResult, videosResult, configResult]) => {
        if (cancelled) return;
        const detail = detailResult.status === 'fulfilled' ? detailResult.value : null;
        const rawProjects = projectsResult.status === 'fulfilled' ? projectsResult.value.projects : detail?.projects ?? [];
        const grade = detail?.chapter.grade ?? chapter.grade;
        const projects = mergeChapterVideosIntoContentItems(
          rawProjects
            .slice()
            .sort((a, b) => a.orderIndex - b.orderIndex)
            .map((project) => mapLmsProjectToContentItem(project, grade)),
          videosResult.status === 'fulfilled' ? videosResult.value : [],
        ).filter((project) => !project.chapterId || project.chapterId === id);
        setByChapter((current) => ({
          ...current,
          [id]: {
            projects,
            interestedDomain: detail?.interestedDomain ?? null,
            configuration: configResult.status === 'fulfilled' ? configResult.value : null,
            progress: null,
          },
        }));
      });
    });
    return () => {
      cancelled = true;
    };
  }, [chapters, openIds, byChapter, isAdminPreview]);

  const visibleFor = (apiId: string) => {
    const entry = byChapter[apiId];
    const projects = entry?.projects ?? [];
    const myDomain = entry?.interestedDomain || domainLabel;
    const mine = projects.filter((project) => domainsMatch(project.domain, myDomain));
    return { entry, projects: showAllDomains || mine.length === 0 ? projects : mine, hasOther: mine.length > 0 && mine.length < projects.length };
  };
  const doneIn = (apiId?: string) => {
    const map = projectProgressMap(apiId ? progress[apiId] : null);
    return [...map.values()].filter((pct) => pct >= 100).length;
  };
  const totals = (chapters ?? []).reduce(
    (sum, chapter) => ({ done: sum.done + doneIn(chapter.apiId), total: sum.total + (chapter.projects ?? 0) }),
    { done: 0, total: 0 },
  );
  const anyOtherDomains = Object.keys(byChapter).some((id) => visibleFor(id).hasOther);

  const toggle = (apiId: string) =>
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(apiId)) next.delete(apiId);
      else next.add(apiId);
      return next;
    });

  // Same as the chapter screen: fetch the full project, merge its video, check media, open.
  const openMedia = async (chapter: DomainChapter, project: LmsContentItem, action: 'video' | 'ebook') => {
    const chapterRouteId = getChapterRouteId(chapter);
    const go = (item: LmsContentItem) => {
      if (action === 'video' && !isVideoContentAvailable(item)) {
        toast.info(MEDIA_UNAVAILABLE_MESSAGES.video);
        return;
      }
      if (action === 'ebook' && !isEbookContentAvailable(item)) {
        toast.info(MEDIA_UNAVAILABLE_MESSAGES.ebook);
        return;
      }
      navigate(withLmsOrigin(lmsRoutes[action](chapterRouteId, item.id, 'PROJECT'), 'projects'), 'Opening lesson…');
    };
    setOpening(`${project.id}:${action}`);
    try {
      const token = tokenManager.getTokens().access_token;
      if (!isApiResourceId(project.id) || !token) {
        go(project);
        return;
      }
      const detailed = await fetchLmsProjectById(project.id, token);
      const chapterVideos = chapter.apiId ? getCachedVideosByChapter(chapter.apiId) ?? [] : [];
      go(mergeChapterVideoIntoContentItem(detailed, findChapterVideoForTopic(chapterVideos, detailed)));
    } catch (error) {
      showApiErrorToast(error, 'API Error', 'Failed to load project details.');
      go(project);
    } finally {
      setOpening(null);
    }
  };

  const openDiy = (chapter: DomainChapter, project: LmsContentItem) => {
    const labId = resolveContentItemLabRoute(project, chapter.grade);
    const target =
      labId && isAvailableDiyLabRoute(labId)
        ? resolveDiyLabHref(labId, {
            chapterRouteId: getChapterRouteId(chapter),
            chapterNumber: Number(chapter.id),
            project,
            classId,
          })
        : null;
    if (!target) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES.diy);
      return;
    }
    navigate(withLmsOrigin(target.href, 'projects'), target.message);
  };

  return (
    <DomainThemedShell sceneVariant="detail">
      <FullScreenLoader open={chapters === null || Boolean(opening)} message={opening ? 'Opening project…' : 'Edibot is getting things ready...'} />
      <LmsAppHeader />

      <FigmaTwoPane
        sideWidth="lg:grid-cols-[318px_minmax(0,1fr)]"
        mainClassName="lg:!px-[54px] lg:!pt-[30px]"
        side={
          <LibraryChapterSide
            title="Projects"
            intro="Choose a chapter to explore its projects."
            chapters={chapters}
            selected={selected}
            onSelect={(chapter) => {
              if (!chapter.apiId) return;
              setSelectedId(chapter.apiId);
              setOpenIds((current) => new Set(current).add(chapter.apiId!));
              document.getElementById(`lib-${chapter.apiId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            icon={<SparkGlyph />}
            meta={(chapter) =>
              isAdminPreview ? chapter.projects ?? '' : `${doneIn(chapter.apiId)}/${chapter.projects ?? 0}`
            }
            footer={
              isAdminPreview ? null : (
                <LibraryProgressFooter
                  label={`${totals.done} of ${totals.total} projects complete`}
                  pct={totals.total ? (totals.done / totals.total) * 100 : 0}
                />
              )
            }
          />
        }
      >
        <LmsBreadcrumbs items={buildLmsCrumbs(lmsHomeCrumb(), { label: 'Projects', href: lmsRoutes.projectLibrary() })} />
        <FgEyebrow className="mt-1">{DOMAIN_FIGMA_NAME[domainId]} · Library</FgEyebrow>
        <h1 className="mt-[19px] text-[28px] font-bold leading-[1.2] text-[#191D23] lg:text-[34px]">Project library</h1>
        <p className="mt-3 text-[14px] leading-[22.4px] text-[#68758A]">
          Browse the chapter projects and see what is ready to build.
        </p>

        <LibraryAllChaptersHeader flow="Chapter → Project" done={totals.done} total={totals.total} />

        {anyOtherDomains ? (
          <div className="mt-4 flex justify-end">
            <div className="flex rounded-xl bg-[#F3F5F9] p-1 text-[12px] font-semibold" role="tablist" aria-label="Project domains">
              {[
                { key: false, label: 'My domain' },
                { key: true, label: 'All domains' },
              ].map((option) => (
                <button
                  key={String(option.key)}
                  type="button"
                  role="tab"
                  aria-selected={showAllDomains === option.key}
                  onClick={() => setShowAllDomains(option.key)}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    showAllDomains === option.key
                      ? 'bg-white text-[var(--fg-navy)] shadow-[0_2px_6px_rgba(16,28,86,0.1)]'
                      : 'text-[var(--fg-body)]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-4">
          {(chapters ?? []).map((chapter, index) => {
            const number = chapterNumberOf(chapter, index);
            const locked = chapter.isUnlocked === false;
            const id = chapter.apiId ?? String(chapter.id);
            const total = chapter.projects ?? 0;
            const done = doneIn(chapter.apiId);
            const complete = !isAdminPreview && total > 0 && done >= total;
            const diy = chapterAllowsDiy(number);
            const { entry, projects } = visibleFor(id);
            const progressMap = projectProgressMap(chapter.apiId ? progress[chapter.apiId] : null);
            return (
              <LibraryChapterRow
                key={id}
                id={`lib-${id}`}
                index={index}
                number={number}
                title={chapter.title}
                meta={`${total} project${total === 1 ? '' : 's'}${isAdminPreview ? '' : ` · ${done} complete`}`}
                status={complete ? 'Complete' : diy ? 'DIY open' : done > 0 ? 'In progress' : 'Open'}
                complete={complete}
                locked={locked}
                open={!locked && openIds.has(id)}
                onToggle={() => {
                  if (locked) return;
                  toggle(id);
                }}
              >
                {!entry ? (
                  <p className="px-6 py-5 text-sm text-[var(--fg-body)]">Loading projects…</p>
                ) : projects.length === 0 ? (
                  <p className="px-6 py-5 text-sm text-[var(--fg-body)]">No projects are available for this chapter yet.</p>
                ) : (
                  projects.map((project) => {
                    const projectDone = !isAdminPreview && (progressMap.get(project.id) ?? 0) >= 100;
                    const showVideo = projectShowsVideo(project, entry.configuration);
                    const showEbook = projectShowsEbook(project, entry.configuration);
                    const showDiy = projectShowsDiy(chapter.id);
                    return (
                      <LibraryItemRow
                        key={project.id}
                        eyebrow={`Chapter ${pad2(number)} · Project${project.domain ? ` · ${project.domain}` : ''}`}
                        title={project.title}
                        description={project.description}
                        action={
                          <>
                            {projectDone ? (
                              <span className="inline-flex h-[44px] items-center gap-2 rounded-xl bg-[var(--fg-action-soft)] px-4 text-[15px] font-semibold text-[var(--fg-success-deep)]">
                                <span className="text-[18px] leading-none">✓</span> Project
                                <span className="text-[11px] font-medium">Done</span>
                              </span>
                            ) : null}
                            {showVideo ? (
                              <LibraryActionPill
                                label="Video"
                                done={false}
                                icon={<PlayGlyph />}
                                disabled={opening === `${project.id}:video`}
                                onClick={() => void openMedia(chapter, project, 'video')}
                              />
                            ) : null}
                            {showEbook ? (
                              <LibraryActionPill
                                label="Ebook"
                                done={false}
                                icon={<BookGlyph />}
                                disabled={opening === `${project.id}:ebook`}
                                onClick={() => void openMedia(chapter, project, 'ebook')}
                              />
                            ) : null}
                            {showDiy ? (
                              <LibraryActionPill label="DIY" done={false} icon={<SparkGlyph />} onClick={() => openDiy(chapter, project)} />
                            ) : null}
                            {!showVideo && !showEbook && !showDiy && !projectDone ? (
                              <span className="text-[12px] text-[#7A879D]">Coming soon</span>
                            ) : null}
                          </>
                        }
                      />
                    );
                  })
                )}
              </LibraryChapterRow>
            );
          })}
        </div>

        <p className="mt-8 text-right text-[11px] leading-none text-[#62728A]">Chapter → Project</p>
      </FigmaTwoPane>
    </DomainThemedShell>
  );
}
