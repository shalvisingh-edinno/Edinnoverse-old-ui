/**
 * Grid — 12-column responsive grid utility
 * Source: specs/uiux.md §5 Responsive & Platform Matrix
 */
import * as React from 'react';
import { cn } from '../../lib/utils';

interface GridProps {
  children: React.ReactNode;
  cols?: 1 | 2 | 3 | 4 | 6 | 12;
  gap?: 'sm' | 'md' | 'lg';
  className?: string;
}

const colClasses: Record<number, string> = {
  1:  'grid-cols-1',
  2:  'grid-cols-1 sm:grid-cols-2',
  3:  'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4:  'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  6:  'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6',
  12: 'grid-cols-12',
};

const gapClasses: Record<string, string> = {
  sm: 'gap-[var(--spacing-sm)]',
  md: 'gap-[var(--spacing-md)]',
  lg: 'gap-[var(--spacing-lg)]',
};

export function Grid({ children, cols = 3, gap = 'md', className }: GridProps) {
  return (
    <div className={cn('grid', colClasses[cols], gapClasses[gap], className)}>
      {children}
    </div>
  );
}

interface ColProps {
  children: React.ReactNode;
  span?: 1 | 2 | 3 | 4 | 6 | 8 | 12;
  className?: string;
}

const spanClasses: Record<number, string> = {
  1:  'col-span-1',
  2:  'col-span-2',
  3:  'col-span-3',
  4:  'col-span-4',
  6:  'col-span-6',
  8:  'col-span-8',
  12: 'col-span-12',
};

export function Col({ children, span = 1, className }: ColProps) {
  return (
    <div className={cn(spanClasses[span], className)}>
      {children}
    </div>
  );
}
