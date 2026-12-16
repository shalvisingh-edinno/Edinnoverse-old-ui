'use client';

type PitchAlertVariant = 'unsafe' | 'dry';

const STYLES: Record<
  PitchAlertVariant,
  { icon: string; border: string; bg: string; title: string; subtitle: string }
> = {
  unsafe: {
    icon: '⚠️',
    border: 'rgba(239,68,68,0.45)',
    bg: 'linear-gradient(135deg, rgba(69,10,10,0.94), rgba(127,29,29,0.9))',
    title: 'text-red-200',
    subtitle: 'text-red-100/90',
  },
  dry: {
    icon: '💧',
    border: 'rgba(251,191,36,0.45)',
    bg: 'linear-gradient(135deg, rgba(69,45,10,0.94), rgba(120,53,15,0.9))',
    title: 'text-amber-200',
    subtitle: 'text-amber-100/90',
  },
};

export function PitchAlertBanner({
  variant,
  title,
  message,
  offsetTop = '3.5rem',
}: {
  variant: PitchAlertVariant;
  title: string;
  message: string;
  /** Push below the tool-hint banner when both are visible */
  offsetTop?: string;
}) {
  const style = STYLES[variant];

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-30 flex justify-center px-3"
      style={{ top: offsetTop }}
    >
      <div
        className="flex max-w-md items-center gap-3 rounded-2xl border px-4 py-2.5 shadow-2xl backdrop-blur-md"
        style={{
          background: style.bg,
          borderColor: style.border,
          boxShadow: '0 10px 40px rgba(0,0,0,0.5)',
        }}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl">
          {style.icon}
        </span>
        <div className="min-w-0 text-left">
          <p className={`m-0 text-sm font-black leading-tight ${style.title}`}>{title}</p>
          <p className={`m-0 mt-0.5 text-xs leading-snug ${style.subtitle}`}>{message}</p>
        </div>
      </div>
    </div>
  );
}
