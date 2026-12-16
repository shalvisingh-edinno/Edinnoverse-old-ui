'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DomainChapter } from '@/lib/domain-content';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getFigmaDomainDesign, type FigmaHomeStyle } from '@/lib/figma-domain-design';
import { clampProgressPct, formatProgressPct } from '@/lib/format-progress-pct';
import { defenceTrailCenterY, JourneyArt, RocketMarker, TankMarker, type JourneyRider } from '@/components/LMS/home/JourneyArt';

interface ChapterJourneyProps {
  chapters: DomainChapter[];
  isLoading: boolean;
  /** Admin / teacher preview — hide student progress. */
  hideProgress?: boolean;
  animateIn: boolean;
  onChapterClick: (chapter: DomainChapter) => void;
  onPrefetchChapter?: (chapter: DomainChapter) => void;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function chapterNumberOf(chapter: DomainChapter, index: number) {
  return Number.isFinite(chapter.id) && chapter.id > 0 ? chapter.id : index + 1;
}

/**
 * "You are here" = the first open chapter that is not yet 100 % complete — the
 * marker (car) waits on that chapter's stretch at its covered distance and only
 * moves on to the next chapter once this one is fully complete. If every open
 * chapter is complete it stays on the last open one. Stretches of other
 * chapters still fill by their own progress.
 */
function pickCurrentIndex(chapters: DomainChapter[]) {
  const open = chapters
    .map((chapter, index) => ({ chapter, index }))
    .filter(({ chapter }) => chapter.isUnlocked !== false);
  if (open.length === 0) return -1;
  const unfinished = open.find(({ chapter }) => clampProgressPct(chapter.progress) < 100);
  return (unfinished ?? open[open.length - 1]).index;
}

function LockGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="2" fill="#C9A227" />
      <path d="M5.5 7V5.5a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#9C7C12" strokeWidth="1.6" />
    </svg>
  );
}

/**
 * Figma "CHAPTERS · Build. Practice. Progress." journey — numbered nodes on a
 * domain-styled path with a chapter card under each node. Scrolls sideways
 * (with arrows) when a grade has more chapters than fit.
 */
export function ChapterJourney({
  chapters,
  isLoading,
  hideProgress = false,
  animateIn,
  onChapterClick,
  onPrefetchChapter,
}: ChapterJourneyProps) {
  const { domainId } = useDomainTheme();
  const design = getFigmaDomainDesign(domainId);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState(0);
  const home = design.home;
  const [canScroll, setCanScroll] = useState({ left: false, right: false });
  const currentIndex = hideProgress ? -1 : pickCurrentIndex(chapters);

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScroll({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
    };
  }, [chapters.length, updateScrollState]);

  const scrollBy = (direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(260, el.clientWidth * 0.7), behavior: 'smooth' });
  };

  // Column centres drive the per-domain path art (nodes sit at column centres).
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    // offsetWidth = layout width (unaffected by the fit-to-window scale transform).
    const update = () => setGridWidth(el.offsetWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [chapters.length]);
  const centers = chapters.map((_, index) => ((index + 0.5) * gridWidth) / Math.max(1, chapters.length));
  const cardWidth = home.cardWidth ?? 210;

  const totalProjects = chapters.reduce((sum, chapter) => sum + (chapter.projects ?? 0), 0);
  const totalAssessments = chapters.reduce((sum, chapter) => sum + (chapter.quizzes ?? 0), 0);

  return (
    <section id="chapter-journey" aria-labelledby="chapter-journey-title" className="scroll-mt-24">
      <div className="mt-4">
        <p className="text-[17px] font-bold uppercase leading-none" style={{ color: 'var(--fg-heading)' }}>Chapters</p>
        <h2
          id="chapter-journey-title"
          className="mt-2 text-[24px] font-bold leading-[25.92px]"
          style={{ color: 'var(--fg-heading)' }}
        >
          {design.tagline}
        </h2>
        <p className="mt-3 text-[18px] leading-[25.2px]" style={{ color: 'var(--fg-desc)' }}>
          Complete all topics, then the chapter project and assessment to unlock the next chapter.
        </p>
      </div>

      {chapters.length > 5 ? (
        <div className="mb-1 mt-[30px] flex min-h-9 items-center justify-end gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              disabled={!canScroll.left}
              aria-label="Previous chapters"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E7EE] bg-white text-[var(--fg-navy)] shadow-[0_4px_12px_rgba(16,28,86,0.1)] transition-opacity disabled:opacity-40"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              disabled={!canScroll.right}
              aria-label="Next chapters"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E7EE] bg-white text-[var(--fg-navy)] shadow-[0_4px_12px_rgba(16,28,86,0.1)] transition-opacity disabled:opacity-40"
            >
              →
            </button>
          </div>
        </div>
      ) : chapters.length > 0 ? (
        <div className="mt-6" />
      ) : (
        <div className="mb-6" />
      )}

      {chapters.length === 0 ? (
        !isLoading ? (
          <p className="rounded-2xl bg-white/70 px-5 py-6 text-sm text-[var(--fg-body)]">No chapters available yet.</p>
        ) : null
      ) : (
        <div
          className={`fg-journey-panel rounded-[28px] px-2 pb-6 pt-2 sm:px-4 ${home.panel ? '' : 'fg-journey-panel--bare'}`}
          data-art={home.art.kind}
        >
          <div ref={scrollerRef} className="fg-scroll-x overflow-x-auto">
            <div
              ref={gridRef}
              className="fg-journey relative grid min-w-full"
              data-path={design.path}
              data-node={home.node}
              style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(${Math.max(220, cardWidth + 14)}px, 1fr))` }}
            >
              {/* domain path art behind the nodes (Figma home frame per domain) */}
              <JourneyArt
                home={home}
                width={gridWidth}
                centers={centers}
                progress={chapters.map((chapter) =>
                  hideProgress || chapter.isUnlocked === false ? 0 : clampProgressPct(chapter.progress),
                )}
                currentIndex={currentIndex}
                rider={journeyRider(home, design.edibot)}
              />

              {chapters.map((chapter, index) => {
                const number = chapterNumberOf(chapter, index);
                const progress = clampProgressPct(chapter.progress);
                const isLocked = chapter.isUnlocked === false;
                const isDone = !hideProgress && !isLocked && progress >= 100;
                const isCurrent = index === currentIndex;
                const prevNumber = index > 0 ? chapterNumberOf(chapters[index - 1], index - 1) : null;
                const status = isLocked ? 'Locked' : isDone ? 'Completed' : 'Explore';
                const open = () => {
                  if (!isLocked) onChapterClick(chapter);
                };
                const prefetch = () => {
                  if (!isLocked) onPrefetchChapter?.(chapter);
                };

                return (
                  <div
                    key={chapter.apiId ?? chapter.id}
                    className={`flex flex-col items-center px-1.5 transition-all duration-500 sm:px-2 ${
                      animateIn ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
                    }`}
                    style={{ transitionDelay: `${index * 60}ms` }}
                  >
                    {/* node band: node at its Figma height on the path, pill above it */}
                    <div className="relative w-full" style={{ height: home.trackHeight }}>
                      <div
                        className="absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                        style={{
                          top:
                            home.art.kind === 'trail'
                              ? defenceTrailCenterY((index + 0.5) / chapters.length)
                              : home.nodeTop + home.nodeOffsets[index % home.nodeOffsets.length],
                        }}
                      >
                        {isCurrent ? (
                          <span
                            className="fg-journey-pill absolute bottom-full mb-[18px] whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-semibold"
                            style={{ color: 'var(--fg-pill)', background: 'var(--fg-pill-bg)' }}
                          >
                            You are here
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={open}
                          onMouseEnter={prefetch}
                          onFocus={prefetch}
                          disabled={isLocked}
                          aria-label={`Chapter ${number}${isLocked ? ' (locked)' : ''}`}
                          data-deco={home.nodeDeco}
                          className={`fg-node ${isCurrent ? 'fg-node--current' : ''} ${isDone && !isCurrent ? 'fg-node--done' : ''} ${
                            isLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:scale-105'
                          }`}
                        >
                          {pad2(number)}
                          {isLocked ? (
                            <span className="fg-node-lock">
                              <LockGlyph />
                            </span>
                          ) : null}
                        </button>
                      </div>
                    </div>

                    {/* chapter card */}
                    <article
                      role="button"
                      tabIndex={isLocked ? -1 : 0}
                      aria-disabled={isLocked}
                      onClick={open}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          open();
                        }
                      }}
                      onMouseEnter={prefetch}
                      onFocus={prefetch}
                      className={`fg-chapter-card mt-5 flex min-h-[170px] w-full flex-col px-[18px] pb-[18px] pt-5 text-left ${
                        isCurrent ? 'fg-chapter-card--current' : ''
                      } ${isLocked ? 'cursor-not-allowed' : 'fg-chapter-card--open cursor-pointer'}`}
                    >
                      <p
                        className="text-[9px] font-bold uppercase leading-[12.6px] tracking-[0.45px]"
                        style={{ color: 'var(--fg-card-eyebrow, #A7845D)' }}
                      >
                        Chapter {pad2(number)} · {status}
                      </p>
                      <h3 className="mt-[9px] line-clamp-2 text-[17px] font-bold leading-[22.1px]" style={{ color: 'var(--fg-heading)' }}>
                        {chapter.title}
                      </h3>
                      <p className="mt-[11px] text-[11px] leading-[16.5px]" style={{ color: 'var(--fg-card-meta, #9A8B76)' }}>
                        {chapter.topics} topics
                        <span className="mx-1.5">·</span>
                        {chapter.projects ?? 0} projects
                        <span className="mx-1.5">·</span>
                        {chapter.quizzes} assessments
                      </p>
                      {!hideProgress && !isLocked ? (
                        <>
                          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full" style={{ background: 'var(--fg-tile-track)' }}>
                            <div
                              className="h-full rounded-full transition-[width] duration-500"
                              style={{
                                width: `${progress}%`,
                                background: isDone ? 'var(--fg-success)' : 'var(--fg-accent)',
                              }}
                            />
                          </div>
                          <p className="mt-1.5 text-[11px] leading-none" style={{ color: 'var(--fg-card-meta, #9A8B76)' }}>
                            {formatProgressPct(progress)}% complete
                          </p>
                        </>
                      ) : null}
                      <p
                        className="mt-auto pt-3 text-[10px] leading-none"
                        style={{ color: isLocked ? 'var(--fg-card-meta, #9A8B76)' : 'var(--fg-card-cta, #B77C3E)' }}
                      >
                        {isLocked
                          ? prevNumber != null
                            ? `Complete Chapter ${prevNumber} to unlock`
                            : 'Locked'
                          : isDone
                            ? 'Chapter complete · Revisit →'
                            : 'Click to explore chapter →'}
                      </p>
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {chapters.length > 0 ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1.5 text-[12px] leading-none" style={{ color: 'var(--fg-card-meta, #9C8B74)' }}>
          <p>
            {chapters.length} chapters <span className="mx-1.5">·</span> {totalProjects} projects{' '}
            <span className="mx-1.5">·</span> {totalAssessments} assessments
          </p>
          <p>Your progress is saved automatically.</p>
        </div>
      ) : null}
    </section>
  );
}

/** The domain's "You are here" marker, ridden along the path by JourneyArt. */
function journeyRider(home: FigmaHomeStyle, edibot: string): JourneyRider {
  const m = home.marker;
  if (m.kind === 'plus') {
    return {
      width: 76,
      rotate: false,
      anchorY: 0.5,
      node: (
        <span
          className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-white text-[46px] font-bold leading-none shadow-[0_0_0_8px_rgba(73,177,169,0.18),0_6px_14px_rgba(35,117,105,0.25)]"
          style={{ color: 'var(--fg-accent-deep)' }}
        >
          +
        </span>
      ),
    };
  }
  if (m.kind === 'rocket') return { width: 120, rotate: false, anchorY: 0.5, node: <RocketMarker /> };
  if (m.kind === 'tank') return { width: 124, rotate: false, anchorY: 0.5, node: <TankMarker /> };
  if (m.kind === 'edibot') {
    return {
      width: Math.round(m.height * 0.87),
      rotate: false,
      anchorY: 0.91,
      side: m.side,
      // eslint-disable-next-line @next/next/no-img-element
      node: <img src={m.src ?? edibot} alt="" className="max-w-none" style={{ height: m.height, width: 'auto' }} />,
    };
  }
  return {
    width: m.width,
    rotate: true,
    anchorY: 0.5,
    // eslint-disable-next-line @next/next/no-img-element
    node: <img src={m.src} alt="" className="max-w-none" style={{ width: m.width, height: 'auto' }} />,
  };
}
