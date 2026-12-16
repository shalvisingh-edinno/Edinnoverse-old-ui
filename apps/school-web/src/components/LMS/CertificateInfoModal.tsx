'use client';

import { createPortal } from 'react-dom';
import { BookOpen, Clipboard, Lock, TrendingUp, Unlock, X } from '../icons';
import {
  isCertificateEarned,
  isCertificateLocked,
  isCertificateUnlocked,
  type UserGradeCertificate,
} from '@/lib/lms-certificates-api';

interface CertificateInfoModalProps {
  open: boolean;
  onClose: () => void;
  certificate?: UserGradeCertificate | null;
  loading?: boolean;
}

function statusLabel(certificate?: UserGradeCertificate | null): string {
  if (!certificate) return 'Unavailable';
  if (isCertificateEarned(certificate.status)) return 'Earned';
  if (isCertificateUnlocked(certificate.status)) return 'Unlocked — take Master Assessment';
  if (isCertificateLocked(certificate.status)) return 'Locked';
  return certificate.status;
}

export function CertificateInfoModal({
  open,
  onClose,
  certificate,
  loading,
}: CertificateInfoModalProps) {
  if (!open || typeof document === 'undefined') return null;

  const title =
    certificate?.certificate.certificateTitle || 'Edinnoverse Grade Completion Certificate';
  const locked = !certificate || isCertificateLocked(certificate.status);
  const unlocked = certificate ? isCertificateUnlocked(certificate.status) : false;
  const earned = certificate ? isCertificateEarned(certificate.status) : false;

  return createPortal(
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="certificate-info-title"
      >
        <div className="relative px-6 pb-2 pt-6">
          <h2
            id="certificate-info-title"
            className="pr-10 text-center text-lg font-bold leading-snug text-[#1A237E] sm:text-xl"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            aria-label="Close certificate info"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 px-5 pb-6 pt-4 sm:px-6">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                earned ? 'bg-green-50' : unlocked ? 'bg-blue-50' : 'bg-orange-50'
              }`}
            >
              {earned || unlocked ? (
                <Unlock
                  className={`h-5 w-5 ${earned ? 'text-green-600' : 'text-indigo-600'}`}
                />
              ) : (
                <Lock className="h-5 w-5 text-orange-500" />
              )}
            </div>
            <div className="min-w-0 pt-0.5">
              <p
                className={`text-sm font-bold ${
                  earned ? 'text-green-600' : unlocked ? 'text-indigo-600' : 'text-orange-500'
                }`}
              >
                Status
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {loading ? '…' : statusLabel(certificate)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50">
              <BookOpen className="h-5 w-5 text-indigo-600" />
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-bold text-indigo-600">Meaning</p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-800">
                {certificate?.certificate.grade != null
                  ? `Grade ${certificate.certificate.grade} completion certificate for finishing the grade learning journey.`
                  : 'This certificate is awarded when the student completes the grade learning journey.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50">
              <Clipboard className="h-5 w-5 text-green-600" />
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-sm font-bold text-green-600">Rules</p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-800">
                {locked
                  ? 'Complete all chapters of this grade to unlock the certificate path.'
                  : unlocked
                    ? 'Certificate path is unlocked. Complete the Master Assessment to earn and download your certificate.'
                    : earned
                      ? 'You have earned this certificate. Open My Certificate to view or download it.'
                      : 'Complete every required chapter of the grade, then pass the Master Assessment to earn the certificate.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200 px-4 py-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-50">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-sm font-bold text-purple-600">Next step</p>
              <p className="mt-0.5 text-sm leading-relaxed text-slate-800">
                {locked
                  ? 'Keep completing chapters. The certificate stays locked until the full grade is finished.'
                  : unlocked
                    ? 'Take the Master Assessment to earn your unlocked certificate.'
                    : earned
                      ? certificate?.issuedAt
                        ? `Issued on ${new Date(certificate.issuedAt).toLocaleDateString()}.`
                        : 'Certificate is ready to view.'
                      : 'Check back after finishing chapters and the Master Assessment.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
