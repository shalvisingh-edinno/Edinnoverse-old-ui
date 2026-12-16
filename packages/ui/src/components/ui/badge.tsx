/**
 * Badge component — spec: specs/uiux.md §2.6 Badges & Tags
 * Variants: xp (gold), domain, grade, achievement
 */
import * as React from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant = 'xp' | 'domain' | 'grade' | 'achievement' | 'default';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  className?: string;
  children?: React.ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  xp:          'bg-[var(--color-xp-gold)] text-white',
  domain:      'bg-[var(--color-brand-blue)] text-white',
  grade:       'bg-[var(--color-brand-blue)] text-white',
  achievement: 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white',
  default:     'bg-[var(--color-surface-muted)] text-[var(--color-text-body)]',
};

export function Badge({ variant = 'default', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[var(--radius-pill)]',
        'px-3 py-1 text-[length:var(--font-size-caption)] font-semibold',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
