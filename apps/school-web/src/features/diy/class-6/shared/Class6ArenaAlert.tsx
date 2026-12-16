'use client';

import { PitchAlertBanner } from '@/features/diy/shared/virtual-deployment-arena/components/PitchAlertBanner';
import type { ArenaAlertPhase } from './useArenaAlertPhase';

export type Class6ArenaAlertVariant = 'dry' | 'unsafe' | 'alarm';

const SIDEBAR_STYLES: Record<
  Class6ArenaAlertVariant,
  { border: string; bg: string; title: string; body: string; icon: string }
> = {
  dry: {
    icon: '💧',
    border: 'rgba(251,191,36,0.35)',
    bg: 'rgba(69,45,10,0.85)',
    title: 'text-amber-200',
    body: 'text-amber-100/90',
  },
  unsafe: {
    icon: '⚠️',
    border: 'rgba(239,68,68,0.35)',
    bg: 'rgba(69,10,10,0.88)',
    title: 'text-red-200',
    body: 'text-red-100/90',
  },
  alarm: {
    icon: '🚨',
    border: 'rgba(239,68,68,0.35)',
    bg: 'rgba(69,10,10,0.88)',
    title: 'text-red-200',
    body: 'text-red-100/90',
  },
};

interface Class6ArenaAlertProps {
  phase: ArenaAlertPhase;
  variant: Class6ArenaAlertVariant;
  title: string;
  message: string;
  offsetTop?: string;
}

export function Class6ArenaAlertToast({
  phase,
  variant,
  title,
  message,
  offsetTop = '0.75rem',
}: Class6ArenaAlertProps) {
  if (phase !== 'toast') return null;

  const pitchVariant = variant === 'dry' ? 'dry' : 'unsafe';

  return (
    <PitchAlertBanner
      variant={pitchVariant}
      title={title}
      message={message}
      offsetTop={offsetTop}
    />
  );
}

export function Class6ArenaAlertSidebar({
  phase,
  variant,
  title,
  message,
}: Omit<Class6ArenaAlertProps, 'offsetTop'>) {
  if (phase !== 'sidebar') return null;

  const style = SIDEBAR_STYLES[variant];

  return (
    <div
      className="mt-auto shrink-0 rounded-lg border px-2.5 py-2"
      style={{ background: style.bg, borderColor: style.border }}
    >
      <p className={`m-0 text-[11px] font-black leading-tight ${style.title}`}>
        {style.icon} {title}
      </p>
      <p className={`m-0 mt-1 text-[10px] leading-snug ${style.body}`}>{message}</p>
    </div>
  );
}
