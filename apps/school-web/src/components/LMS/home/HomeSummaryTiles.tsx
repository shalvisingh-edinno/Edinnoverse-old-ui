'use client';

import { useDomainTheme } from '@/context/DomainThemeContext';
import { getFigmaDomainDesign } from '@/lib/figma-domain-design';

import type { ReactNode } from 'react';

export interface SummaryStat {
  completed: number | null;
  total: number | null;
}

export interface HomeSummaryTilesProps {
  chapters: SummaryStat;
  videos: SummaryStat;
  ebooks: SummaryStat;
  assessments: SummaryStat;
  projects: SummaryStat;
  /** Hide completion (admin preview). */
  hideProgress?: boolean;
  onChaptersClick?: () => void;
  onVideosClick?: () => void;
  onEbooksClick?: () => void;
  onAssessmentsClick?: () => void;
  onProjectsClick?: () => void;
}

const icons: Record<string, ReactNode> = {
  chapters: (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3.5" y="3.5" width="13" height="13" rx="2" />
      <path d="M6.5 7.5h7M6.5 10h7M6.5 12.5h7" strokeLinecap="round" />
    </svg>
  ),
  videos: (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M6 4.5v11l9-5.5-9-5.5z" strokeLinejoin="round" />
    </svg>
  ),
  ebooks: (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="3.5" y="4" width="13" height="12" rx="1.5" />
      <path d="M7 4v12M10 4v12M13 4v12" />
    </svg>
  ),
  assessments: (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  projects: (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M10 2.8l7.2 7.2-7.2 7.2L2.8 10 10 2.8z" strokeLinejoin="round" />
    </svg>
  ),
};

const ICON_STYLES: Record<string, { bg: string; fg: string }> = {
  chapters: { bg: 'var(--fg-surface)', fg: 'var(--fg-accent)' },
  videos: { bg: '#FFF0E5', fg: '#F28A36' },
  ebooks: { bg: '#F1E7FF', fg: '#9E57FF' },
  assessments: { bg: '#E7EAF9', fg: '#3D4FC4' },
  projects: { bg: '#FBE9F2', fg: '#E0569B' },
};

function Tile({
  id,
  label,
  stat,
  hideProgress,
  active = false,
  onClick,
}: {
  id: keyof typeof ICON_STYLES;
  label: string;
  stat: SummaryStat;
  hideProgress: boolean;
  active?: boolean;
  onClick?: () => void;
}) {
  const { domainId } = useDomainTheme();
  const monoIcon = getFigmaDomainDesign(domainId).home.tileIcon;
  const iconStyle = monoIcon ?? ICON_STYLES[id];
  const known = !hideProgress && stat.completed != null && stat.total != null && stat.total > 0;
  const pct = known ? Math.min(100, Math.round(((stat.completed ?? 0) / (stat.total ?? 1)) * 100)) : 0;
  const caption = known
    ? `${stat.completed} / ${stat.total} completed`
    : stat.total != null
      ? `${stat.total} in this course`
      : '—';
  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={`fg-tile flex min-h-[91px] w-full items-center gap-3.5 px-[18px] py-[18px] text-left transition-transform ${
        active ? 'fg-tile--active' : ''
      } ${onClick ? 'hover:-translate-y-0.5' : ''}`}
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ background: iconStyle.bg, color: iconStyle.fg }}
      >
        {icons[id]}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className="block text-[17px] font-bold leading-none"
          style={{ color: active ? 'var(--fg-tile-active-text)' : 'var(--fg-heading)' }}
        >
          {label}
        </span>
        <span
          className="mt-[7px] block truncate text-[12px] font-medium leading-none"
          style={{ color: monoIcon ? 'color-mix(in srgb, var(--fg-heading) 78%, white)' : '#45516F' }}
        >
          {caption}
        </span>
        <span className="mt-[11px] block h-[4px] w-full overflow-hidden rounded-full" style={{ background: 'var(--fg-tile-track)' }}>
          <span
            className="block h-full rounded-full transition-[width] duration-500"
            style={{ width: `${pct}%`, background: active || monoIcon ? 'var(--fg-accent)' : 'var(--fg-success)' }}
          />
        </span>
      </span>
    </Comp>
  );
}

/** Figma bottom row — Chapters · Videos · Ebooks · Assessments · Projects. */
export function HomeSummaryTiles({
  chapters,
  videos,
  ebooks,
  assessments,
  projects,
  hideProgress = false,
  onChaptersClick,
  onVideosClick,
  onEbooksClick,
  onAssessmentsClick,
  onProjectsClick,
}: HomeSummaryTilesProps) {
  return (
    <section aria-label="Your progress" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      <Tile id="chapters" label="Chapters" stat={chapters} hideProgress={hideProgress} active onClick={onChaptersClick} />
      <Tile id="videos" label="Videos" stat={videos} hideProgress={hideProgress} onClick={onVideosClick} />
      <Tile id="ebooks" label="Ebooks" stat={ebooks} hideProgress={hideProgress} onClick={onEbooksClick} />
      <Tile
        id="assessments"
        label="Assessments"
        stat={assessments}
        hideProgress={hideProgress}
        onClick={onAssessmentsClick}
      />
      <Tile id="projects" label="Projects" stat={projects} hideProgress={hideProgress} onClick={onProjectsClick} />
    </section>
  );
}
