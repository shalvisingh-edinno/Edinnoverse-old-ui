'use client';

import type { ReactNode } from 'react';

interface DomainPanelProps {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  /** Comfortable internal padding without oversized card height */
  balanced?: boolean;
}

export function DomainPanel({ children, className = '', glow = false, balanced = false }: DomainPanelProps) {
  return (
    <div
      className={`domain-panel-tokens domain-panel-enter backdrop-blur-md ${balanced ? 'domain-panel-balanced' : ''} ${glow ? 'domain-panel-glow' : ''} ${className}`}
    >
      {children}
    </div>
  );
}
