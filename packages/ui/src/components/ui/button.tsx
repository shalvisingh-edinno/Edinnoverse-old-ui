/**
 * Button component — spec: specs/uiux.md §2.1 Buttons
 * Variants: primary (orange/pill), secondary (outlined), destructive, ghost, icon
 * TODO: Replace placeholder tokens with UX design tokens in W2
 */
'use client';

import * as React from 'react';
import { cn } from '../../lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'ghost' | 'icon';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  className?: string;
  children?: React.ReactNode;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:     'bg-[var(--color-cta-orange)] text-white font-bold rounded-[var(--radius-pill)] hover:opacity-90',
  secondary:   'bg-transparent border-2 border-[var(--color-brand-blue)] text-[var(--color-brand-blue)] font-bold rounded-[var(--radius-pill)] hover:bg-blue-50',
  destructive: 'bg-[var(--color-error)] text-white font-bold rounded-[var(--radius-pill)] hover:opacity-90',
  ghost:       'bg-transparent text-[var(--color-brand-blue)] rounded-[var(--radius-md)] hover:bg-blue-50',
  icon:        'bg-transparent text-[var(--color-brand-blue)] rounded-full p-2 hover:bg-blue-50',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-3 text-base',
  lg: 'px-8 py-4 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-all active:scale-[0.97]',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled ?? isLoading}
      {...props}
    >
      {isLoading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
      )}
      {children}
    </button>
  );
}
