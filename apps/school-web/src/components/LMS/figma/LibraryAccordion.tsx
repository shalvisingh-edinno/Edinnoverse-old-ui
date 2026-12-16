'use client';

import type { ReactNode } from 'react';
import { getIndexChip } from '@/lib/figma-domain-design';
import { pad2 } from '@/components/LMS/figma/LibraryChapterSide';

/**
 * Figma "Ebook library" / "Project library" — one accordion card per chapter:
 * number chip (✓ when complete) · title · counts · status · chevron, with the
 * chapter's items listed underneath when expanded.
 */
export function LibraryChapterRow({
  id,
  index,
  number,
  title,
  meta,
  status,
  complete,
  locked,
  open,
  onToggle,
  children,
}: {
  id?: string;
  index: number;
  number: number;
  title: string;
  meta: ReactNode;
  status: ReactNode;
  complete: boolean;
  locked: boolean;
  open: boolean;
  onToggle: () => void;
  children?: ReactNode;
}) {
  const chip = getIndexChip(index);
  return (
    <section id={id} className="fg-lib-chapter scroll-mt-6">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-6 py-5 text-left"
      >
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[19px] font-bold"
          style={complete ? { background: '#E1F3EB', color: '#2E8B6B' } : { background: chip.bg, color: chip.fg }}
          aria-hidden
        >
          {complete ? '✓' : pad2(number)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[19px] font-bold leading-[1.25] text-[#171A20]">{title}</span>
          <span className="mt-1 block text-[13px] leading-none text-[#5E6E91]">{meta}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3 text-[13px] text-[#66748C]">
          {locked ? (
            <span className="inline-flex items-center gap-1">
              <span aria-hidden>🔒</span> Locked
            </span>
          ) : (
            status
          )}
          <svg
            viewBox="0 0 12 12"
            className={`h-3 w-3 text-[#4A5568] transition-transform ${open ? '' : 'rotate-180'}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden
          >
            <path d="M2.5 7.5 6 4l3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
      {open ? <div className="border-t border-[#F0E8DA]">{children}</div> : null}
    </section>
  );
}

/** One item inside an expanded chapter (topic ebook / chapter project). */
export function LibraryItemRow({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string | null;
  action: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0E8DA] px-6 py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase leading-none tracking-[0.9px] text-[#71809A]">{eyebrow}</p>
        <p className="mt-2 text-[16px] font-medium leading-[1.3] text-[#171A20]">{title}</p>
        {description ? <p className="mt-1.5 line-clamp-2 text-[12px] leading-[1.5] text-[#66748C]">{description}</p> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>
    </div>
  );
}

/** Figma pill action: "✓ Ebook Done" once complete, otherwise an open button. */
export function LibraryActionPill({
  label,
  done,
  disabled,
  onClick,
  icon,
}: {
  label: string;
  done: boolean;
  disabled?: boolean;
  onClick: () => void;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`fg-lib-pill inline-flex h-[44px] items-center gap-2 rounded-xl px-4 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${
        done ? 'fg-lib-pill--done' : ''
      }`}
    >
      {done ? <span className="text-[18px] leading-none">✓</span> : icon}
      {label}
      {done ? <span className="text-[11px] font-medium">Done</span> : <span aria-hidden>→</span>}
    </button>
  );
}

/** "All chapters" header with the overall progress bar. */
export function LibraryAllChaptersHeader({ flow, done, total }: { flow: string; done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="mt-[26px] flex flex-wrap items-end justify-between gap-4 border-t border-[#E3E7EE] pt-7">
      <div>
        <h2 className="text-[19px] font-bold leading-none text-[#171A20]">All chapters</h2>
        <p className="mt-[9px] text-[12px] leading-none text-[#748096]">
          {flow} <span className="mx-1">·</span> {done} of {total} complete
        </p>
      </div>
      <div className="mb-1 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-[#E8ECF2]">
        <div className="h-full rounded-full bg-[var(--fg-action)]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
