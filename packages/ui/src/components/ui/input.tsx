/**
 * Input component — spec: specs/uiux.md §2.2 Input Fields
 * Supports: default, focus, error states; password show/hide toggle
 * TODO: Replace placeholder tokens with UX design tokens in W2
 */
'use client';

import * as React from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  className?: string;
  id?: string;
  type?: React.HTMLInputTypeAttribute;
  placeholder?: string;
  value?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  autoComplete?: string;
  maxLength?: number;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}

export function Input({ label, error, hint, className, type, id, ...props }: InputProps) {
  const [showPassword, setShowPassword] = React.useState(false);
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-[var(--spacing-xs)]">
      {label && (
        <label
          htmlFor={inputId}
          className="text-[length:var(--font-size-caption)] font-medium text-[var(--color-text-body)]"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={type === 'password' ? (showPassword ? 'text' : 'password') : type}
          className={cn(
            'w-full rounded-[var(--radius-lg)] border bg-[var(--color-surface)] px-4 py-3',
            'text-[length:var(--font-size-body)] text-[var(--color-text-heading)]',
            'transition-colors outline-none',
            'border-[var(--color-border)]',
            'focus:border-[var(--color-border-focus)]',
            error && 'border-[var(--color-error)] focus:border-[var(--color-error)]',
            type === 'password' && 'pr-12',
            className
          )}
          {...props}
        />
        {type === 'password' && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--color-text-body)]"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? '🙈' : '👁'}
          </button>
        )}
      </div>
      {error && (
        <p className="text-[length:var(--font-size-caption)] text-[var(--color-error)]">{error}</p>
      )}
      {hint && !error && (
        <p className="text-[length:var(--font-size-caption)] text-[var(--color-text-body)]">{hint}</p>
      )}
    </div>
  );
}
