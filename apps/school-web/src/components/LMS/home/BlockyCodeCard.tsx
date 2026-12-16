'use client';

interface BlockyCodeCardProps {
  onOpen: () => void;
  onPrefetch?: () => void;
  animateIn: boolean;
  className?: string;
  /** Figma home "Block coding" card (row under the summary tiles). */
  compact?: boolean;
}

function PuzzleGlyph() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
      <path
        d="M6 9.5A2.5 2.5 0 0 1 8.5 7H13a3 3 0 1 1 6 0h4.5A2.5 2.5 0 0 1 26 9.5V14a3 3 0 1 1 0 6v4.5a2.5 2.5 0 0 1-2.5 2.5H19a3 3 0 1 0-6 0H8.5A2.5 2.5 0 0 1 6 24.5V20a3 3 0 1 0 0-6V9.5z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * BlockyCode ("Googly block"). `compact` is the Figma home "Block coding · Try
 * Google Blockly" card; both variants open the existing BlockyCode route.
 */
export function BlockyCodeCard({ onOpen, onPrefetch, animateIn, className = '', compact = false }: BlockyCodeCardProps) {
  if (compact) {
    // Figma home "Block coding" card (sits beside Recent activity under the tiles).
    return (
      <article
        className={`fg-home-action fg-surface-warm relative flex min-h-[109px] items-center gap-4 overflow-hidden px-[21px] py-5 transition-all duration-500 ${
          animateIn ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        } ${className}`}
        onMouseEnter={onPrefetch}
        onFocus={onPrefetch}
      >
        <span className="fg-home-action-icon" aria-hidden>
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M7 6 3 10l4 4M13 6l4 4-4 4M11.2 4.5 8.8 15.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-extrabold uppercase leading-none tracking-[0.81px] text-[#71809A]">
            Block coding
          </p>
          <h2 className="mt-[7px] truncate text-[14px] font-bold leading-[18.2px] text-[#101C56]">Try Google Blockly</h2>
          <p className="mt-[5px] truncate text-[10.5px] leading-[14px] text-[#6F7B8E]">
            Explore visual programming with interactive puzzles.
          </p>
        </div>
        <button type="button" className="fg-home-action-btn" onClick={onOpen}>
          Open Blockly <span aria-hidden>↗</span>
        </button>
      </article>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      className={`fg-surface-warm group relative flex h-full w-full items-center gap-4 overflow-hidden px-5 py-5 text-left transition-all duration-500 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(16,28,86,0.12)] ${
        animateIn ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      } ${className}`}
    >
      <span
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-[#F1E7FF] opacity-50 transition-transform duration-500 group-hover:scale-110"
        aria-hidden
      />
      <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F1E7FF] text-[#9E57FF] shadow-[inset_0_-3px_0_rgba(158,87,255,0.18)]">
        <PuzzleGlyph />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="fg-eyebrow block" style={{ color: '#7B4BE0' }}>
          Advanced coding
        </span>
        <span className="mt-1 block text-lg font-bold leading-snug text-[var(--fg-navy)]">BlockyCode Studio</span>
        <span className="mt-0.5 block text-sm leading-snug text-[var(--fg-body)]">
          Scratch-style blocks for sprites, games, physics &amp; more
        </span>
      </span>
      <span className="fg-btn fg-btn--ghost relative shrink-0 !px-3.5 !py-2 text-sm">
        Open <span aria-hidden>→</span>
      </span>
    </button>
  );
}
