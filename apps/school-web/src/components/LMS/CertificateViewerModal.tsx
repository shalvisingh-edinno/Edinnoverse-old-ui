'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from '../icons';

interface CertificateViewerModalProps {
  open: boolean;
  onClose: () => void;
  /** Blob URL or remote PDF/image URL from the download API. */
  pdfUrl?: string | null;
  title?: string;
}

export function CertificateViewerModal({
  open,
  onClose,
  pdfUrl,
  title = 'Certificate of Completion',
}: CertificateViewerModalProps) {
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const src = pdfUrl?.trim() || '';
  const isPdf =
    Boolean(src) &&
    (src.startsWith('blob:') ||
      /\.pdf($|\?)/i.test(src) ||
      src.toLowerCase().includes('application/pdf'));

  return createPortal(
    <div
      className="fixed inset-0 z-[210] flex flex-col bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex shrink-0 items-center justify-end gap-2 px-4 py-3 sm:px-6">
        {src ? (
          <a
            href={src}
            download="edinnoverse-grade-certificate.pdf"
            className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            Download
          </a>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="rounded-full border border-white/20 bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          aria-label="Close certificate"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4 pt-0 sm:p-6 sm:pt-0"
        onClick={onClose}
        role="presentation"
      >
        {!src ? (
          <div
            className="max-w-md rounded-lg bg-white px-6 py-8 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-base font-semibold text-slate-900">Certificate unavailable</p>
            <p className="mt-2 text-sm text-slate-600">
              The certificate PDF could not be loaded. Please try again.
            </p>
          </div>
        ) : isPdf ? (
          <iframe
            src={src}
            title={title}
            className="h-full min-h-[70vh] w-full max-w-5xl rounded-lg bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <img
            src={src}
            alt={title}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        )}
      </div>
    </div>,
    document.body,
  );
}
