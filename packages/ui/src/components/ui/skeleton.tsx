/**
 * Skeleton loading component — spec: specs/uiux.md §2.8 Skeleton Loading States
 * No spinners — all loading states use skeletons.
 */
import * as React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'rect' | 'circle';
  className?: string;
}

export function Skeleton({ variant = 'rect', className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse bg-[#E5E7EB]',
        variant === 'circle' && 'rounded-full',
        variant === 'text'   && 'rounded h-4 w-full',
        variant === 'rect'   && 'rounded-[var(--radius-md)] w-full',
        className
      )}
      aria-hidden="true"
      {...props}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-[var(--radius-md)] bg-[var(--color-surface)] p-4 shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
      <Skeleton variant="rect" className="h-36 mb-3" />
      <Skeleton variant="text" className="w-3/4 mb-2" />
      <Skeleton variant="text" className="w-1/2" />
    </div>
  );
}
