'use client';

import type { CSSProperties } from 'react';
import { Play } from '../icons';
import { CustomIcon } from '../ui/CustomIcon';
import { DomainContinueCardDecor } from './DomainContinueCardDecor';
import { DomainThemedButton } from './DomainThemedButton';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainSceneConfig } from '@/lib/domain-scene-config';
import { clampProgressPct } from '@/lib/format-progress-pct';

interface DomainContinueLearningCardProps {
  widgetTitle?: string;
  chapterTitle: string;
  chapterNumber?: number | null;
  contentName?: string | null;
  activityTypeLabel?: string | null;
  /** e.g. "Chapter complete! Next: Chapter 2" */
  statusBadge?: string | null;
  ctaLabel: string;
  description?: string | null;
  progressPct?: number | null;
  animateIn: boolean;
  onResume: () => void;
  onPrefetch?: () => void;
}

export function DomainContinueLearningCard({
  widgetTitle = 'Resume Recent Activity',
  chapterTitle,
  chapterNumber,
  contentName,
  activityTypeLabel,
  statusBadge,
  ctaLabel,
  description,
  progressPct,
  animateIn,
  onResume,
  onPrefetch,
}: DomainContinueLearningCardProps) {
  const { theme } = useDomainTheme();
  const scene = getDomainSceneConfig(theme.id);
  const progress = clampProgressPct(progressPct);
  const heading =
    chapterNumber != null
      ? `Chapter ${chapterNumber}: ${chapterTitle}`
      : chapterTitle;
  const subtitle = contentName?.trim() || description?.trim() || '';

  return (
    <article
      className={`domain-card domain-continue-card relative mb-4 shadow-lg transform transition-all duration-500 ${
        animateIn ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      }`}
      style={
        {
          background: 'var(--hero-bg)',
          color: 'var(--color-text-primary)',
          borderColor: 'var(--color-border)',
          '--continue-progress': `${progress}%`,
        } as CSSProperties
      }
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
    >
      <div className="relative px-4 py-3">
        <DomainContinueCardDecor />

        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="domain-badge inline-flex w-fit items-center px-3 py-1 text-xs font-bold shadow-sm backdrop-blur-sm">
                <CustomIcon name="learning" size={16} className="mr-1.5" />
                {widgetTitle}
              </span>
              {activityTypeLabel ? (
                <span className="domain-text-muted text-xs font-semibold uppercase tracking-wide">
                  {activityTypeLabel}
                </span>
              ) : null}
              {statusBadge ? (
                <span
                  className="inline-flex w-fit items-center rounded-full px-2.5 py-1 text-[11px] font-bold"
                  style={{
                    background: 'color-mix(in srgb, var(--color-accent) 18%, transparent)',
                    color: 'var(--color-accent)',
                  }}
                >
                  {statusBadge}
                </span>
              ) : null}
            </div>

            <h2 className="domain-heading flex items-center text-base font-bold sm:text-lg">
              <Play className="mr-2 h-4 w-4 shrink-0" style={{ color: 'var(--color-accent)' }} />
              {heading}
            </h2>
            {subtitle ? (
              <p
                className="domain-text-muted mt-1 text-sm leading-snug"
                style={{ color: 'var(--color-text-primary)', opacity: 0.9 }}
              >
                {subtitle}
              </p>
            ) : null}
          </div>

          <DomainThemedButton
            size="md"
            variant="light"
            icon={scene.continueIcon}
            trailingIcon=""
            className="domain-continue-btn shrink-0 self-start sm:self-center"
            onClick={onResume}
          >
            {ctaLabel}
          </DomainThemedButton>
        </div>
      </div>
    </article>
  );
}
