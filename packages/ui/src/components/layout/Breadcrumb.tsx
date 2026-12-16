/**
 * Breadcrumb — page breadcrumb trail
 * Source: specs/uiux.md §4 Key UI Patterns
 * Every item with `href` is clickable (including the current page).
 */
import * as React from 'react';
import Link from 'next/link';
import { cn } from '../../lib/utils';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex min-w-0 items-center gap-1', className)}>
      <ol className="m-0 flex min-w-0 list-none flex-wrap items-center gap-1 p-0">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const key = `${item.label}-${item.href ?? index}`;
          return (
            <li key={key} className="flex min-w-0 items-center gap-1">
              {index > 0 && (
                <span
                  className="shrink-0 text-[length:var(--font-size-caption)] text-[var(--color-text-body)] opacity-60"
                  aria-hidden="true"
                >
                  /
                </span>
              )}
              {item.href ? (
                <Link
                  href={item.href}
                  aria-current={isLast ? 'page' : undefined}
                  className={cn(
                    'max-w-[10rem] truncate text-[length:var(--font-size-caption)] transition-colors sm:max-w-[14rem]',
                    isLast
                      ? 'font-semibold text-[var(--color-text-primary)]'
                      : 'text-[var(--color-brand-blue,var(--color-primary,#2563eb))] hover:underline',
                  )}
                  title={item.label}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className="max-w-[10rem] truncate text-[length:var(--font-size-caption)] text-[var(--color-text-body)] sm:max-w-[14rem]"
                  aria-current={isLast ? 'page' : undefined}
                  title={item.label}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
