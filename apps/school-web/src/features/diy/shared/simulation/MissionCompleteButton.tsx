'use client';

interface MissionCompleteButtonProps {
  onClick: () => void;
  label?: string;
  className?: string;
}

/** Canonical green Mission Complete CTA — bottom-right of the 3D viewport. */
export function MissionCompleteButton({
  onClick,
  label = 'Mission Complete',
  className = '',
}: MissionCompleteButtonProps) {
  return (
    <div className={`pointer-events-none absolute inset-0 z-20 ${className}`.trim()}>
      <div className="pointer-events-auto absolute bottom-3 right-3">
        <button
          type="button"
          onClick={onClick}
          className="rounded-xl px-4 py-2 text-xs font-black text-white shadow-lg transition hover:brightness-110 sm:px-4 sm:py-2.5 sm:text-sm"
          style={{ background: 'linear-gradient(135deg,#43a047,#2e7d32)' }}
        >
          {label}
        </button>
      </div>
    </div>
  );
}
