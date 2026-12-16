'use client';

import type { ReactNode } from 'react';

interface ProfileFormFieldProps {
  label: string;
  error?: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

export function ProfileFormField({
  label,
  error,
  htmlFor,
  required = false,
  optional = false,
  className,
  children,
}: ProfileFormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="domain-panel-fg mb-1 block text-[11px] font-medium">
        {label}
        {required ? <span className="ml-0.5 text-red-600">*</span> : null}
        {optional ? <span className="domain-panel-fg-muted ml-1 text-[10px] font-normal">(Optional)</span> : null}
      </label>
      {children}
      {error ? <p className="mt-0.5 text-[10px] text-red-600">{error}</p> : null}
    </div>
  );
}
