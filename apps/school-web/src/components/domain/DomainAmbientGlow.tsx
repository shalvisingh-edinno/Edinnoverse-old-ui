'use client';

import { useDomainTheme } from '@/context/DomainThemeContext';

export function DomainAmbientGlow() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="domain-aurora-drift absolute -left-40 top-0 h-[28rem] w-[28rem] rounded-full opacity-35 blur-3xl"
        style={{ background: `radial-gradient(circle, var(--mascot-glow-color), transparent 70%)` }}
      />
      <div
        className="domain-aurora-drift-reverse absolute -right-32 top-1/4 h-96 w-96 rounded-full opacity-30 blur-3xl"
        style={{ background: `radial-gradient(circle, var(--color-secondary), transparent 70%)` }}
      />
      <div
        className="domain-aurora-pulse absolute bottom-0 left-1/3 h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{ background: `radial-gradient(circle, var(--anim-accent-color), transparent 70%)` }}
      />
      <div className="domain-scanline absolute inset-0 opacity-[0.05]" />
    </div>
  );
}
