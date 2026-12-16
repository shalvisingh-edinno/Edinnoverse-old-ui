'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';

function usePortalReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

export function SaPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
      <div className="min-w-0 max-w-2xl">
        {eyebrow ? (
          <p className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[#D7E6F0] bg-[#F8FBFE] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#3D5A73]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F5A623]" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-[#1A4B7C]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-[#8AA4B8]">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export const saCardTitleClass = 'flex items-center gap-2 text-[15px] font-bold text-[#1A4B7C]';
export const saSectionTitleClass = 'text-[17px] font-bold text-[#1A4B7C]';
export const saMutedTextClass = 'text-[12.5px] leading-relaxed text-[#6B8299]';

export function SaPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn('sa-panel-surface p-5 sm:p-6', className)}
    >
      {children}
    </section>
  );
}

export function SaStatBox({
  label,
  value,
  footnote,
  onClick,
  accent = 'sea',
  className,
}: {
  label: string;
  value: React.ReactNode;
  footnote?: React.ReactNode;
  onClick?: () => void;
  accent?: 'sea' | 'ember' | 'ink';
  className?: string;
}) {
  const valueColor =
    accent === 'ember'
      ? 'text-[var(--sa-ember)]'
      : accent === 'ink'
        ? 'text-[var(--sa-ink)]'
        : 'text-[var(--sa-sea)]';
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'sa-stat-chip px-4 py-3.5 text-left',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      <p className="text-[11.5px] font-semibold text-[#6B8299]">{label}</p>
      <p className={cn('mt-1.5 font-display text-2xl', valueColor)}>{value}</p>
      {footnote ? <div className="mt-1 text-[11.5px] font-medium">{footnote}</div> : null}
    </Comp>
  );
}

export function SaMetricTile({
  label,
  value,
  hint,
  tone = 'sea',
  onClick,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'sea' | 'ember' | 'mint' | 'ink';
  onClick?: () => void;
}) {
  const tones = {
    sea: 'bg-[#1a2b8c]',
    ember: 'bg-[#f5a623]',
    mint: 'bg-cyan-500',
    ink: 'bg-blue-600',
  };

  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'relative overflow-hidden rounded-lg p-5 text-left text-white shadow-[0_18px_40px_-18px_rgba(19,32,106,0.35)]',
        tones[tone],
        onClick &&
          'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-[0_24px_44px_-16px_rgba(19,32,106,0.4)]',
      )}
    >
      <div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/10 blur-2xl" />
      <p className="relative text-[11.5px] font-semibold text-white/85">{label}</p>
      <p className="relative mt-2 font-display text-3xl text-white">{value}</p>
      {hint ? <p className="relative mt-1.5 text-[11.5px] font-medium text-white/80">{hint}</p> : null}
    </Comp>
  );
}

export function SaFilterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-3 rounded-lg border border-[#D7E6F0] bg-white p-3 shadow-[0_10px_28px_-24px_rgba(19,32,106,0.35)]">
      {children}
    </div>
  );
}

export function SaSelect({
  label,
  value,
  onChange,
  options,
  hideLabel = false,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  hideLabel?: boolean;
  compact?: boolean;
}) {
  const select = (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'rounded-lg border border-[#D7E6F0] bg-white font-medium text-[#3D5A73] outline-none transition hover:border-[#B9D0DE] focus:border-sky-400 focus:ring-2 focus:ring-sky-100',
        compact ? 'h-8 min-w-[118px] px-3 py-1 text-xs' : 'h-9 min-w-[132px] px-3 text-[13px]',
        !hideLabel && 'normal-case tracking-normal',
      )}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  if (hideLabel) {
    return (
      <label className="inline-flex">
        <span className="sr-only">{label}</span>
        {select}
      </label>
    );
  }

  return (
    <label className="flex min-w-[140px] flex-col gap-1 text-[11.5px] font-semibold text-[#6B8299]">
      {label}
      {select}
    </label>
  );
}

export function SaButton({
  children,
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost';
}) {
  return (
    <button
      {...props}
      type={type}
      className={cn(
        'inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-[13px] transition disabled:pointer-events-none disabled:opacity-50',
        variant === 'primary' &&
          'sa-btn-primary bg-[#F5A623] text-white shadow-[0_10px_22px_-14px_rgba(245,166,35,0.9)] hover:bg-[#E2941A]',
        variant === 'secondary' &&
          'border border-[#D7E6F0] bg-white font-semibold text-[#3D5A73] hover:border-[#B9D0DE] hover:text-[#1A4B7C]',
        variant === 'ghost' &&
          'font-semibold text-[#6B8299] hover:bg-[#F8FBFE] hover:text-[#1A4B7C]',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SaTable({
  headers,
  rows,
  headerClassName,
  headerCellClassName,
  cellClassName,
  variant = 'card',
  compact = false,
  stickyLastColumn = false,
}: {
  headers: Array<React.ReactNode>;
  rows: Array<Array<React.ReactNode>>;
  headerClassName?: string;
  headerCellClassName?: string;
  cellClassName?: string;
  variant?: 'card' | 'flush';
  compact?: boolean;
  stickyLastColumn?: boolean;
}) {
  const lastIndex = headers.length - 1;
  const pinShadow = 'shadow-[-10px_0_10px_-10px_rgba(19,32,106,0.22)]';

  const table = (
    <table
      className={cn('w-full text-left', compact ? 'text-[12px] leading-snug' : 'min-w-full text-[12.5px]')}
    >
      <thead
        className={cn(
          'bg-[#EAF4FB] text-[11.5px] font-semibold normal-case tracking-normal text-[#1A4B7C]',
          headerClassName,
        )}
      >
        <tr>
          {headers.map((h, i) => (
            <th
              key={i}
              className={cn(
                compact
                  ? 'px-1.5 py-2 align-bottom font-semibold leading-tight'
                  : 'whitespace-nowrap px-3.5 py-2.5',
                headerCellClassName,
                stickyLastColumn && i === lastIndex && ['sticky right-0 z-20 bg-[#EAF4FB]', pinShadow],
              )}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr
            key={i}
            className="group border-t border-[var(--sa-line)] bg-white/80 transition hover:bg-[var(--sa-wash)]/50"
          >
            {row.map((cell, j) => (
              <td
                key={j}
                className={cn(
                  compact ? 'px-1.5 py-2.5 text-[#1A4B7C]' : 'whitespace-nowrap px-3.5 py-2.5 text-[#1A4B7C]',
                  cellClassName,
                  stickyLastColumn &&
                    j === row.length - 1 && [
                      'sticky right-0 z-10 bg-white group-hover:bg-[#F3F8FC]',
                      pinShadow,
                    ],
                )}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  if (variant === 'flush') {
    return table;
  }

  return (
    <div className="sa-no-scrollbar overflow-x-auto rounded-lg border border-[var(--sa-line)] bg-white/60 shadow-[0_10px_28px_-22px_rgba(19,32,106,0.3)] backdrop-blur-sm">
      {table}
    </div>
  );
}

function visiblePages(current: number, pageCount: number): Array<number | 'gap'> {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const pages: Array<number | 'gap'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(pageCount - 1, current + 1);
  if (start > 2) pages.push('gap');
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < pageCount - 1) pages.push('gap');
  pages.push(pageCount);
  return pages;
}

export function SaPagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions,
  pageSizeControl,
  label = 'rows',
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  pageSizeControl?: React.ReactNode;
  label?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize + 1;
  const end = Math.min(total, current * pageSize);
  const pages = visiblePages(current, pageCount);

  const arrowClass =
    'inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#D7E6F0] bg-white text-[#3D5A73] transition hover:border-[#B9D0DE] disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sa-line)] pt-3">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[11.5px] font-medium text-[#6B8299]">
          Showing {start}–{end} of {total} {label}
        </p>
        {pageSizeControl ? (
          pageSizeControl
        ) : pageSizeOptions && onPageSizeChange ? (
          <label className="inline-flex items-center gap-2 text-[11.5px] font-medium text-[#6B8299]">
            Rows per page
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="h-7 rounded-md border border-[#D7E6F0] bg-white px-2 text-[12px] font-semibold text-[#3D5A73] outline-none"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={arrowClass}
          onClick={() => onPageChange(current - 1)}
          disabled={current <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {pages.map((n, index) =>
          n === 'gap' ? (
            <span key={`gap-${index}`} className="px-1 text-[12px] text-[#8AA4B8]">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onPageChange(n)}
              aria-current={n === current ? 'page' : undefined}
              className={cn(
                'inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-2 text-[11.5px] font-semibold transition',
                n === current
                  ? 'border-[#1A4B7C] bg-[#1A4B7C] text-white'
                  : 'border-[#D7E6F0] bg-white text-[#3D5A73] hover:border-[#B9D0DE]',
              )}
            >
              {n}
            </button>
          ),
        )}
        <button
          type="button"
          className={arrowClass}
          onClick={() => onPageChange(current + 1)}
          disabled={current >= pageCount}
          aria-label="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function SaDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const portalReady = usePortalReady();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || !portalReady) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex justify-end" role="dialog" aria-modal="true">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--sa-ink)]/45 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close"
      />
      <div className="relative flex h-full w-full max-w-xl flex-col border-l border-[var(--sa-line)] bg-white shadow-2xl">
        <div className="relative flex items-start justify-between gap-4 border-b border-[var(--sa-line)] px-5 py-4 pt-5">
          <div
            className="absolute inset-x-0 top-0 h-1"
            style={{ backgroundImage: 'var(--sa-accent-bar)', backgroundSize: '200% 100%' }}
          />
          <div>
            <h2 className="text-[18px] font-extrabold tracking-tight text-[#1A4B7C]">{title}</h2>
            {subtitle ? <p className="mt-1 text-[12.5px] leading-relaxed text-[#8AA4B8]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--sa-muted)] hover:bg-[var(--sa-wash)]"
            aria-label="Close drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function SaBadge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'success' | 'warn' | 'danger' | 'info';
}) {
  const map = {
    neutral: 'bg-[var(--sa-wash)] text-[var(--sa-muted)]',
    success: 'bg-emerald-100 text-emerald-800',
    warn: 'bg-amber-100 text-amber-900',
    danger: 'bg-rose-100 text-rose-800',
    info: 'bg-sky-100 text-sky-900',
  };
  return (
    <span className={cn('inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold', map[tone])}>
      {children}
    </span>
  );
}

export function SaModal({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'md' | 'lg';
}) {
  const portalReady = usePortalReady();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || !portalReady) return null;

  return createPortal(
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--sa-ink)]/45 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close dialog"
      />
      <div
        className={cn(
          'sa-panel-surface relative w-full rounded-lg shadow-2xl',
          size === 'lg' ? 'max-w-2xl' : 'max-w-lg',
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--sa-line)] px-5 py-4">
          <div>
            <h2 className="text-[18px] font-extrabold tracking-tight text-[#1A4B7C]">{title}</h2>
            {subtitle ? <p className="mt-1 text-[12.5px] leading-relaxed text-[#8AA4B8]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[var(--sa-muted)] hover:bg-[var(--sa-wash)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto px-5 py-5">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--sa-line)] px-5 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

export function SaField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[#6B8299]">
      {label}
      {children}
    </label>
  );
}

export const saInputClass =
  'h-9 rounded-lg border border-[#D7E6F0] bg-white px-3 text-[13px] font-medium normal-case tracking-normal text-[#3D5A73] outline-none transition hover:border-[#B9D0DE] focus:border-sky-400 focus:ring-2 focus:ring-sky-100';

export function SaToastHost({
  message,
  onDismiss,
}: {
  message: string | null;
  onDismiss: () => void;
}) {
  const portalReady = usePortalReady();

  useEffect(() => {
    if (!message) return undefined;
    const t = window.setTimeout(onDismiss, 4000);
    return () => window.clearTimeout(t);
  }, [message, onDismiss]);

  if (!message || !portalReady) return null;

  return createPortal(
    <div className="fixed bottom-6 right-6 z-[120] max-w-sm rounded-lg border border-orange-200 bg-[#f5a623] px-4 py-3.5 text-sm font-semibold text-white shadow-lg">
      {message}
    </div>,
    document.body,
  );
}

export function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
