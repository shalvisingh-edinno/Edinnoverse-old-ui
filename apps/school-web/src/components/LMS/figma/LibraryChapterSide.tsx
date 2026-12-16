'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { tokenManager } from '@/lib/auth';
import type { DomainChapter } from '@/lib/domain-content';
import { loadLmsChapters, peekLmsChaptersCache } from '@/lib/lms-bootstrap';
import { FgEyebrow } from '@/components/LMS/figma/FigmaLayout';

export const pad2 = (n: number) => String(n).padStart(2, '0');

export function chapterNumberOf(chapter: DomainChapter, index: number) {
  return Number.isFinite(chapter.id) && chapter.id > 0 ? chapter.id : index + 1;
}

/**
 * Chapter list for the Figma library screens (cached from the dashboard when
 * available) plus the selected chapter: the `?chapter=` one, else the first
 * open unfinished chapter, else the first open one.
 */
export function useLibraryChapters(initialChapterId: string | null) {
  const [chapters, setChapters] = useState<DomainChapter[] | null>(peekLmsChaptersCache()?.chapters ?? null);
  const [selectedId, setSelectedId] = useState<string | null>(initialChapterId);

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
  const chapterNo = selected && selectedIndex >= 0 ? chapterNumberOf(selected, selectedIndex) : null;

  return { chapters, selected, selectedIndex, chapterNo, setSelectedId };
}

interface LibraryChapterSideProps {
  title: string;
  intro: string;
  chapters: DomainChapter[] | null;
  selected: DomainChapter | null;
  onSelect: (chapter: DomainChapter) => void;
  /** Icon inside the 32 px circle for an open chapter. */
  icon: ReactNode;
  /** Right-hand value for each chapter row (e.g. "2/3", "8/10"). */
  meta?: (chapter: DomainChapter) => ReactNode;
  /** Footer under the list (overall progress). */
  footer?: ReactNode;
}

/** Figma library side panel — measured on the "Videos" frame (318 px column). */
export function LibraryChapterSide({ title, intro, chapters, selected, onSelect, icon, meta, footer }: LibraryChapterSideProps) {
  return (
    <>
      <FgEyebrow>Edinnoverse · Library</FgEyebrow>
      <h2 className="mt-[14px] text-[18px] font-bold leading-none text-[#20242B]">{title}</h2>
      <p className="mt-2 text-[12px] leading-[18px] text-[#7B8799]">{intro}</p>
      <div className="mb-3 mt-[18px] border-t border-[#E3E7EE]" />
      <div className="-mx-1 flex min-h-0 flex-col gap-1.5 overflow-y-auto pr-1">
        {(chapters ?? []).map((chapter, index) => {
          const locked = chapter.isUnlocked === false;
          const active = selected === chapter;
          return (
            <button
              key={chapter.apiId ?? chapter.id}
              type="button"
              disabled={locked}
              onClick={() => onSelect(chapter)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                active ? 'bg-[var(--fg-action-soft)] shadow-[inset_3px_0_0_var(--fg-action)]' : 'hover:bg-[#F5F7FB]'
              } ${locked ? 'cursor-not-allowed' : ''}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  locked ? 'bg-[#F2F4F8] text-xs' : 'bg-[#EEF1F7] text-[var(--fg-navy)]'
                }`}
                aria-hidden
              >
                {locked ? '🔒' : icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-bold leading-none text-[#293142]">
                  Chapter {pad2(chapterNumberOf(chapter, index))}
                </span>
                <span className="mt-1 block truncate text-[10px] leading-[13.5px] text-[#7E899A]">{chapter.title}</span>
              </span>
              {meta ? <span className="shrink-0 text-[11px] font-bold text-[#7A879D]">{meta(chapter)}</span> : null}
            </button>
          );
        })}
      </div>
      {footer ? <div className="mt-auto pt-6">{footer}</div> : null}
    </>
  );
}

/** Footer bar used under the library chapter list. */
export function LibraryProgressFooter({ label, pct }: { label: ReactNode; pct: number }) {
  return (
    <>
      <p className="text-[11px] leading-none text-[#627089]">{label}</p>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8ECF2]">
        <div className="h-full rounded-full bg-[var(--fg-action)]" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
    </>
  );
}

/** Library main-panel head: breadcrumb slot + close button. */
export function LibraryCloseButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--fg-line)] bg-white text-xl text-[var(--fg-ink)] shadow-[0_4px_12px_rgba(16,28,86,0.1)] hover:bg-[#F5F7FB]"
    >
      ×
    </button>
  );
}
