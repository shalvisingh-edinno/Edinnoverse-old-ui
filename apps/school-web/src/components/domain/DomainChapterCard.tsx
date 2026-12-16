'use client';

import type { DomainChapter } from '@/lib/domain-content';
import type { DomainTheme } from '@/lib/domain-themes';
import { clampProgressPct, formatProgressPct } from '@/lib/format-progress-pct';

interface DomainChapterCardProps {
  chapter: DomainChapter;
  theme: DomainTheme;
  index: number;
  animateIn: boolean;
  onClick: () => void;
  onPrefetch?: () => void;
  /** Hide student progress (admin / teacher preview). */
  hideProgress?: boolean;
}

export function DomainChapterCard({
  chapter,
  theme: _theme,
  index,
  animateIn,
  onClick,
  onPrefetch,
  hideProgress = false,
}: DomainChapterCardProps) {
  const progress = clampProgressPct(chapter.progress);
  const isComplete = !hideProgress && progress >= 100;
  const inProgress = !hideProgress && progress > 0 && progress < 100;
  const isLocked = chapter.isUnlocked === false;
  const secondaryCount = chapter.projects ?? chapter.quizzes;
  const secondaryLabel = chapter.projects != null ? 'projects' : 'quizzes';
  const chapterNumber = Number.isFinite(chapter.id) && chapter.id > 0 ? chapter.id : index + 1;

  const handleClick = () => {
    if (isLocked) return;
    onClick();
  };

  return (
    <article
      className={`domain-card group backdrop-blur-md transition-all duration-500 ${
        isLocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:scale-[1.03] hover:shadow-2xl'
      } ${animateIn ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}
      style={{ transitionDelay: `${index * 50}ms` }}
      onClick={handleClick}
      onMouseEnter={() => {
        if (!isLocked) onPrefetch?.();
      }}
      onFocus={() => {
        if (!isLocked) onPrefetch?.();
      }}
      role="button"
      tabIndex={isLocked ? -1 : 0}
      onKeyDown={(e) => e.key === 'Enter' && handleClick()}
    >
      <div className="domain-card-body domain-card-body-balanced relative flex h-full flex-col">
        <div className="pointer-events-none absolute -right-4 -top-4 text-5xl opacity-10">{chapter.icon}</div>

        <div className="relative mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="domain-icon-wrap h-9 w-9 shrink-0 text-base shadow-md">
              {chapter.icon}
            </div>
            <span
              className="rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
              style={{
                borderColor: 'color-mix(in srgb, var(--color-accent) 45%, transparent)',
                background: 'color-mix(in srgb, var(--color-accent) 14%, transparent)',
                color: 'var(--color-accent)',
              }}
            >
              Chapter {chapterNumber}
            </span>
          </div>
          {isLocked ? (
            <span
              className="shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
              style={{ background: 'var(--color-border)', color: 'var(--color-text-primary)', opacity: 0.9 }}
            >
              Locked
            </span>
          ) : isComplete ? (
            <span
              className="shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
              style={{ background: 'var(--status-success)', color: 'var(--color-bg-page)', opacity: 0.9 }}
            >
              Done
            </span>
          ) : null}
        </div>

        <h3 className="domain-heading mb-2 text-base font-bold leading-snug">{chapter.title}</h3>
        <p className="domain-text-muted mb-4 text-sm leading-relaxed">
          {chapter.topics} topics · {secondaryCount} {secondaryLabel}
        </p>

        {!hideProgress ? (
          <div className="mt-auto space-y-2">
            <div className="domain-text-muted flex justify-between text-xs font-semibold uppercase tracking-wider">
              <span>Progress</span>
              <span style={{ color: isComplete ? 'var(--status-success)' : inProgress ? 'var(--color-accent)' : undefined }}>
                {formatProgressPct(progress)}%
              </span>
            </div>
            <div className="domain-progress-track h-2">
              <div className="domain-progress-fill h-full" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <p className="domain-text-muted mt-auto text-xs font-medium">
            Preview · progress not tracked
          </p>
        )}
      </div>
    </article>
  );
}
