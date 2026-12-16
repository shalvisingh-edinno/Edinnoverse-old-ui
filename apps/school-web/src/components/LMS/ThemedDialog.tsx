'use client';

import React, { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDomainTheme } from '@/context/DomainThemeContext';
import { getDomainDesignTokens, tokensToCssProperties } from '@/lib/domain-design-tokens';

interface ThemedDialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'xl';
  /** Changing this scrolls the dialog back to the top (e.g. when switching views). */
  contentKey?: string;
}

/**
 * Portaled dialog that keeps the active domain's CSS tokens — a plain portal to <body>
 * would drop them because they live on the shell's root element.
 */
export function ThemedDialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'sm',
  contentKey,
}: ThemedDialogProps) {
  const { domainId } = useDomainTheme();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      returnFocus?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open && dialogRef.current) dialogRef.current.scrollTop = 0;
  }, [open, contentKey]);

  if (!open || typeof document === 'undefined') return null;

  const tokens = getDomainDesignTokens(domainId);

  return createPortal(
    <div data-domain={domainId} style={tokensToCssProperties(tokens)}>
      <div
        className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
        onClick={onClose}
        role="presentation"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(event) => event.stopPropagation()}
          className={`relative w-full overflow-y-auto rounded-2xl border p-5 shadow-2xl outline-none sm:p-7 ${
            size === 'xl' ? 'max-h-[calc(100vh-1.5rem)] max-w-[1180px] sm:max-h-[calc(100vh-3rem)]' : 'max-h-[85vh] max-w-md'
          }`}
          style={{
            background: 'linear-gradient(var(--color-bg-card), var(--color-bg-card)), var(--color-bg-page)',
            borderColor: 'var(--color-border)',
            borderTop: '4px solid var(--color-accent)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="domain-panel-fg sticky top-0 float-right z-10 -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full border text-xl leading-none transition-colors hover:text-[var(--color-accent)]"
            style={{ borderColor: 'var(--color-border)', background: 'var(--input-bg)' }}
          >
            ×
          </button>
          <div className="pr-10">
            <h2 id={titleId} className="domain-heading text-lg font-bold sm:text-2xl">
              {title}
            </h2>
            {description ? <div className="domain-text-muted mt-1 text-sm">{description}</div> : null}
          </div>
          {children ? <div className="mt-4">{children}</div> : null}
          {footer ? <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
