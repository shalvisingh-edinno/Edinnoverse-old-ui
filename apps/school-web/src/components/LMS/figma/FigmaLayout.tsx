'use client';

import type { ReactNode } from 'react';

/**
 * Shared building blocks for the Figma inner screens (Topics, Video library,
 * Ebook, Assessment, Projects): a white side panel + a white main panel on the
 * domain page tint, with Figtree type and the navy / grey-blue palette.
 */

/*
 * Measurements below are read from the Figma file (Topics / Videos frames,
 * 1512 px wide): navbar 80 px, panels 21 px below it, 37 px page margins,
 * 21 px gap, side panel padding 30/18, main panel padding 32/60, Figtree type
 * scale 34 · 25 · 17 · 15 · 14 · 13 · 12 · 11 · 10 · 9.
 */

export function FigmaTwoPane({
  side,
  children,
  sideWidth = 'lg:grid-cols-[348px_minmax(0,1fr)]',
  className = '',
  bareSide = false,
  mainClassName = '',
  sideClassName = '',
}: {
  /** Pass null to render the main panel full width. */
  side: ReactNode | null;
  children: ReactNode;
  sideWidth?: string;
  className?: string;
  /** Side content brings its own padding / header (e.g. ChapterTopicNavigator). */
  bareSide?: boolean;
  /** Override main panel padding (Figma library screens use 54 px sides). */
  mainClassName?: string;
  /** Extra classes for the side panel (for example tighter chapter padding). */
  sideClassName?: string;
}) {
  const hasSide = side != null && side !== false;
  return (
    <main
      className={`fg-twopane relative z-10 mx-auto grid w-full grid-cols-1 items-stretch gap-5 px-4 pb-11 pt-5 sm:px-8 lg:gap-[21px] lg:px-[37px] lg:pt-[21px] ${
        hasSide ? sideWidth : ''
      } ${className}`}
    >
      {hasSide ? (
        <aside
          className={`fg-surface fg-pane fg-pane--side flex flex-col overflow-hidden lg:min-h-[calc(100vh-145px)] ${
            bareSide ? 'p-0' : 'px-[18px] pb-6 pt-[30px]'
          } ${sideClassName}`}
        >
          {side}
        </aside>
      ) : null}
      <section
        className={`fg-surface fg-pane fg-pane--main min-w-0 p-5 sm:p-8 lg:min-h-[calc(100vh-145px)] lg:px-[60px] lg:pb-10 lg:pt-8 ${mainClassName}`}
      >
        {children}
      </section>
    </main>
  );
}

/** Full-width single white panel (screens without a side navigator). */
export function FigmaSinglePane({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <main className={`fg-singlepane relative z-10 mx-auto w-full px-4 pb-11 pt-5 sm:px-8 lg:px-[37px] lg:pt-[21px] ${className}`}>
      <section className="fg-surface fg-pane fg-pane--main min-w-0 p-5 sm:p-8 lg:px-[60px] lg:pb-10 lg:pt-8">{children}</section>
    </main>
  );
}

/** Figma eyebrow: 11 px ExtraBold, 0.99 px tracking, #71809A (9 px / 0.9 px for "Your next step"). */
export function FgEyebrow({
  children,
  tone = 'muted',
  size = 'md',
  className = '',
}: {
  children: ReactNode;
  tone?: 'muted' | 'accent' | 'success';
  size?: 'md' | 'sm';
  className?: string;
}) {
  const color =
    tone === 'accent' ? 'var(--fg-accent-text)' : tone === 'success' ? 'var(--fg-success)' : '#71809A';
  return (
    <p
      className={`font-extrabold uppercase leading-none ${
        size === 'sm' ? 'text-[9px] tracking-[0.9px]' : 'text-[11px] tracking-[0.99px]'
      } ${className}`}
      style={{ color }}
    >
      {children}
    </p>
  );
}

/** Figma page title: 34 / 40.8 Bold, #191D23, 12 px under the eyebrow. */
export function FgTitle({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <h1 className={`mt-3 text-[28px] font-bold leading-[1.2] text-[#191D23] lg:text-[34px] lg:leading-[40.8px] ${className}`}>
      {children}
    </h1>
  );
}

/** Figma meta line under titles: 13 px, #66748C. */
export function FgMeta({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-none text-[#66748C] ${className}`}>
      {children}
    </div>
  );
}

/** Figma body copy: 17 / 28.9 Regular, #262A31. */
export function FgBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`mt-[26px] max-w-[950px] text-[17px] leading-[28.9px] text-[#262A31] ${className}`}>{children}</p>;
}

/** Figma section heading ("Learning activities"): 17 Bold #262A31, divider 12 px below. */
export function FgSectionHeading({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3 border-b border-[#E3E7EE] pb-3">
      <h2 className="text-[17px] font-bold leading-none text-[#262A31]">{children}</h2>
      {right}
    </div>
  );
}

/** Side panel header: 14 px kicker (#64728B) + 25 / 32.5 Bold title (#161A20), 28 px apart. */
export function SidePanelHeader({
  kicker,
  title,
  compact = false,
}: {
  kicker: ReactNode;
  title: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'mb-3 shrink-0' : 'mb-[37px]'}>
      <p className="text-[14px] leading-none text-[#64728B]">{kicker}</p>
      <h2 className={`${compact ? 'mt-2' : 'mt-7'} px-1.5 text-[25px] font-bold leading-[32.5px] text-[#161A20]`}>{title}</h2>
    </div>
  );
}

export type NavStatus = 'done' | 'active' | 'open' | 'locked';

export function StatusDot({ status, label }: { status: NavStatus; label?: ReactNode }) {
  if (status === 'done') {
    return (
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#2E9E4F] text-[13px] font-bold text-white">
        ✓
      </span>
    );
  }
  if (status === 'locked') {
    return (
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#F2F4F8] text-[11px]" aria-hidden>
        🔒
      </span>
    );
  }
  if (label != null && label !== '') {
    return (
      <span
        className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
          status === 'active' ? 'border-[#8A94B8] text-[var(--fg-ink)]' : 'border-[#C9D1E3] text-[var(--fg-body)]'
        }`}
      >
        {label}
      </span>
    );
  }
  // Figma radio-style ring: active = ring with an inner ring, open = plain ring.
  return (
    <span
      className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${
        status === 'active' ? 'border-[#8A94B8] bg-white' : 'border-[#D3D9E4] bg-[#F6F7FA]'
      }`}
      aria-hidden
    >
      {status === 'active' ? <span className="h-[10px] w-[10px] rounded-full border-[1.5px] border-[#8A94B8]" /> : null}
    </span>
  );
}

/**
 * Side navigator row. `topic` rows: 14 / 18.9 SemiBold #242933 + 11 / 14.3 #7A879D.
 * `section` rows (Chapter project / assessment): 13 Bold #293142 + 11 px.
 */
export function SideNavItem({
  title,
  subtitle,
  status,
  dotLabel,
  active = false,
  onClick,
  disabled = false,
  variant = 'topic',
  compact = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  status: NavStatus;
  dotLabel?: ReactNode;
  active?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  variant?: 'topic' | 'section';
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-current={active ? 'true' : undefined}
      className={`flex w-full items-center rounded-xl text-left transition-colors ${
        compact ? 'gap-2 px-2 py-1.5' : variant === 'section' ? 'gap-3 px-2 py-2.5' : 'gap-3 px-3 py-[11px]'
      } ${active ? 'bg-[#EEF4FD]' : 'hover:bg-[#F5F7FB]'} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
    >
      <StatusDot status={status} label={dotLabel} />
      <span className="min-w-0 flex-1">
        <span
          className={
            variant === 'section'
              ? 'block text-[13px] font-bold leading-none text-[#293142]'
              : 'block text-[14px] font-semibold leading-[18.9px] text-[#242933]'
          }
        >
          {title}
        </span>
        {subtitle ? (
          <span
            className={`block truncate text-[11px] leading-[14.3px] ${
              compact ? 'mt-0.5 text-[#7A879D]' : variant === 'section' ? 'mt-1.5 text-[#7A879D]' : 'mt-1 text-[#7A879D]'
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </button>
  );
}

/** Side footer: 11 px #617087 label, 6 px bar, 10 px #8993A3 note. */
export function SideProgressFooter({
  label,
  pct,
  note,
  compact = false,
}: {
  label: ReactNode;
  pct: number;
  note?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`mt-auto shrink-0 px-1.5 ${compact ? 'pt-3' : 'pt-6'}`}>
      <p className="text-[11px] leading-none text-[#617087]">{label}</p>
      <div className={`${compact ? 'mt-2' : 'mt-[14px]'} h-[5px] w-full overflow-hidden rounded-full bg-[#E5E9F0]`}>
        <div
          className="h-full rounded-full bg-[var(--fg-action)] transition-[width] duration-500"
          style={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
        />
      </div>
      {note ? <p className={`${compact ? 'mt-2' : 'mt-[14px]'} text-[10px] leading-none text-[#8993A3]`}>{note}</p> : null}
    </div>
  );
}

/** Figma "Learning activities" row: 30 px icon circle, 15 Medium title, 12 px meta, trailing arrow. */
export function ActivityRow({
  icon,
  title,
  meta,
  onClick,
  disabled = false,
  done = false,
  trailing,
}: {
  icon: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  done?: boolean;
  trailing?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group flex w-full items-center gap-4 rounded-xl px-3 py-[19px] text-left transition-colors hover:bg-[#F7F9FC] disabled:cursor-wait disabled:opacity-60"
    >
      <span
        className={`flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full ${
          done ? 'bg-[var(--fg-success)] text-white' : 'bg-[#EDF0F6] text-[#7C8AA5]'
        }`}
      >
        {done ? '✓' : icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-none text-[#262B34]">{title}</span>
        {meta ? <span className="mt-[7px] block text-[12px] leading-none text-[#78859A]">{meta}</span> : null}
      </span>
      {trailing ?? (
        <span className="pr-3 text-base text-[#7A879D] transition-transform group-hover:translate-x-1" aria-hidden>
          →
        </span>
      )}
    </button>
  );
}

export function StatBox({ value, label }: { value: ReactNode; label: ReactNode }) {
  return (
    <div className="min-w-[120px] rounded-xl border border-[#E3E7EE] bg-white px-[18px] py-[18px]">
      <p className="text-[17px] font-bold leading-none text-[#191D23]">{value}</p>
      <p className="mt-2 text-[11px] leading-none text-[#7A879D]">{label}</p>
    </div>
  );
}

/** Figma back link: 12 px #647590. */
export function BackLink({ onClick, children = 'Back to chapter journey' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-[37px] inline-flex items-center gap-1.5 text-[12px] leading-none text-[#647590] hover:text-[var(--fg-ink)]"
    >
      <span aria-hidden>←</span> {children}
    </button>
  );
}

/** Pressable chip button used for Video / Ebook / DIY actions inside lists. */
export function ActionChip({
  children,
  onClick,
  disabled = false,
  tone = 'action',
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  tone?: 'action' | 'ghost' | 'blue';
}) {
  const style =
    tone === 'ghost'
      ? 'fg-btn fg-btn--ghost'
      : tone === 'blue'
        ? 'fg-btn !bg-[#147CAF] !shadow-[0_3px_0_#0F5E86]'
        : 'fg-btn';
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${style} !px-3.5 !py-2 text-sm disabled:opacity-60`}>
      {children}
    </button>
  );
}

export const PlayGlyph = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <path d="M5 3.5v9l7-4.5-7-4.5z" strokeLinejoin="round" />
  </svg>
);

export const BookGlyph = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
    <rect x="3" y="2.5" width="10" height="11" rx="1.2" />
    <path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" strokeLinecap="round" />
  </svg>
);

export const SparkGlyph = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>
    <path d="M8 1.5l1.6 4.1 4.4.4-3.4 2.9 1 4.3L8 10.9 4.4 13.2l1-4.3L2 6l4.4-.4L8 1.5z" />
  </svg>
);

export const TargetGlyph = () => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <circle cx="8" cy="8" r="5.5" />
    <circle cx="8" cy="8" r="2.5" />
  </svg>
);
