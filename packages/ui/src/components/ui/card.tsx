/**
 * Card component — spec: specs/uiux.md §2.3 Cards
 * Variants: content, stat, info, glass
 */
import * as React from 'react';
import { cn } from '../../lib/utils';

export type CardVariant = 'content' | 'stat' | 'info' | 'glass';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  className?: string;
  children?: React.ReactNode;
}

const variantClasses: Record<CardVariant, string> = {
  content: 'bg-[var(--color-surface)] shadow-[0_2px_8px_rgba(0,0,0,0.08)] p-4',
  stat:    'bg-[var(--color-surface)] p-3',
  info:    'bg-[var(--color-surface)] shadow-[0_1px_4px_rgba(0,0,0,0.06)] p-4',
  glass:   'bg-white/60 backdrop-blur-[12px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] p-4',
};

export function Card({ variant = 'content', className, children, ...props }: CardProps) {
  return (
    <div
      className={cn('rounded-[var(--radius-md)]', variantClasses[variant], className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('mb-3', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'text-[length:var(--font-size-h3)] font-semibold text-[var(--color-text-heading)]',
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn(
        'mt-1 text-[length:var(--font-size-caption)] text-[var(--color-text-body)]',
        className
      )}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('text-[length:var(--font-size-body)] text-[var(--color-text-body)]', className)} {...props}>
      {children}
    </div>
  );
}
