'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import {
  browserUsbSupported,
  downloadInoFile,
  fetchArduinoStatus,
  uploadSketchToUno,
  type ArduinoStatus,
} from './usbUpload';
import { setUploadPanelOpen } from './uploadPanelStore';
import { UploadSerialMonitor } from './UploadSerialMonitor';

type PushToHardwarePanelProps = {
  open: boolean;
  onClose: () => void;
  sketch: string;
  boardName?: string;
};

/** Hide R3F drei <Html> overlays (default z-index ~16M) while this modal is open. */
function hideSimHtmlOverlays(hidden: boolean) {
  if (typeof document === 'undefined') return;
  const roots = document.querySelectorAll('.diy-lab-root, .diy-lab-screen, [data-diy-lab="true"]');
  roots.forEach((root) => {
    root.querySelectorAll('div').forEach((node) => {
      const el = node as HTMLElement;
      const z = Number.parseInt(window.getComputedStyle(el).zIndex, 10);
      if (!Number.isFinite(z) || z < 1000) return;
      if (hidden) {
        if (!el.dataset.diyHtmlHidden) {
          el.dataset.diyHtmlHidden = el.style.visibility || '';
          el.style.visibility = 'hidden';
        }
      } else if (el.dataset.diyHtmlHidden !== undefined) {
        el.style.visibility = el.dataset.diyHtmlHidden;
        delete el.dataset.diyHtmlHidden;
      }
    });
  });
  document.querySelectorAll('.diy-r3f-html').forEach((node) => {
    const el = node as HTMLElement;
    if (hidden) {
      el.style.visibility = 'hidden';
    } else {
      el.style.visibility = '';
    }
  });
}

export function PushToHardwarePanel({
  open,
  onClose,
  sketch,
  boardName = 'Arduino Uno',
}: PushToHardwarePanelProps) {
  const [status, setStatus] = useState<ArduinoStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const [resultHint, setResultHint] = useState('');
  const [ok, setOk] = useState<boolean | null>(null);
  const [mounted, setMounted] = useState(false);

  const usbOk = browserUsbSupported();

  useEffect(() => {
    setMounted(true);
  }, []);

  async function refresh(silent: boolean) {
    if (!silent) setBusy(true);
    const data = await fetchArduinoStatus();
    setStatus(data);
    if (!silent) setBusy(false);
    return data;
  }

  useEffect(() => {
    if (!open) return;
    setLog('');
    setOk(null);
    setResultHint('');
    void refresh(false);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  useEffect(() => {
    setUploadPanelOpen(open);
    if (!open) {
      document.body.classList.remove('diy-upload-modal-open');
      hideSimHtmlOverlays(false);
      return undefined;
    }

    document.body.classList.add('diy-upload-modal-open');
    hideSimHtmlOverlays(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = window.setInterval(() => hideSimHtmlOverlays(true), 400);

    return () => {
      window.clearInterval(timer);
      document.body.classList.remove('diy-upload-modal-open');
      document.body.style.overflow = prevOverflow;
      hideSimHtmlOverlays(false);
      setUploadPanelOpen(false);
    };
  }, [open]);

  if (!open || !mounted) return null;

  const hasSketch = Boolean(sketch && sketch.includes('void setup'));
  const compilerOk = Boolean(status?.apiReachable && status?.ok);
  const canUpload = hasSketch && !busy && usbOk && compilerOk;

  async function handleUpload() {
    if (!hasSketch) {
      setOk(false);
      setResultHint('Finish Block Programming first so a valid Arduino sketch is ready.');
      return;
    }
    if (!usbOk) {
      setOk(false);
      setResultHint(
        'This browser cannot talk to USB. Use Chrome, Edge, Brave, or Opera on a desktop computer.',
      );
      return;
    }
    if (!compilerOk) {
      setOk(false);
      setResultHint(status?.hint || 'Compiler not ready. Click Recheck after the service is available.');
      return;
    }

    setBusy(true);
    setOk(null);
    setLog('Preparing upload…');
    setResultHint('');
    try {
      const result = await uploadSketchToUno({
        sketch,
        fqbn: 'arduino:avr:uno',
        onProgress: (msg) => setLog((prev) => `${prev}\n${msg}`.trim()),
      });
      setLog((prev) => [prev, result.log].filter(Boolean).join('\n\n'));
      setResultHint(result.hint || (result.ok ? 'Uploaded to Arduino Uno.' : 'Upload failed.'));
      setOk(Boolean(result.ok));
    } catch (err) {
      setOk(false);
      setLog(String((err as Error)?.message || err));
      setResultHint('Upload failed. Check the log below.');
    }
    setBusy(false);
  }

  const compilerLabel = (() => {
    if (!status) return 'Checking Arduino compiler…';
    if (compilerOk) {
      const ver = status.version || '';
      return `Build Service ready${ver ? ` — ${ver}` : ''}`;
    }
    return status.hint || 'Compiler not ready';
  })();

  return createPortal(
    <div
      className="fixed inset-0 z-[2147483000] flex items-center justify-center overflow-hidden bg-slate-950/80 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Upload to Uno"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="relative z-[2147483001] flex h-[min(760px,92vh)] w-[min(680px,94vw)] max-h-[92vh] flex-col overflow-hidden rounded-2xl bg-white p-4 text-slate-900 shadow-2xl sm:p-5">
        <div className="shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Upload to Uno</h2>
              <p className="mt-1 text-[13px] text-slate-500">
                Cloud compiles your sketch; this browser flashes the Uno over USB.
                {boardName ? ` Board: ${boardName}.` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <ol className="mt-3 list-decimal space-y-1 pl-5 text-[13px] leading-snug text-slate-600">
            <li>
              Plug the Uno into <strong>this computer</strong> with a data USB cable (not
              charge-only).
            </li>
            <li>Close any other app using the same USB serial port.</li>
            <li>
              Press <strong>Upload to Uno</strong>, then choose the board in the browser USB
              dialog.
            </li>
          </ol>

          <div className="mt-3 text-[13px] font-bold">
            {usbOk ? (
              <span className="text-emerald-700">Browser USB ready</span>
            ) : (
              <span className="text-amber-700">
                USB upload needs a desktop Chromium browser (Chrome, Edge, Brave, or Opera).
              </span>
            )}
            <span
              className={`mt-1.5 block ${compilerOk ? 'text-emerald-700' : 'text-amber-700'}`}
            >
              {compilerLabel}
            </span>
            {status?.apiBase && !compilerOk ? (
              <span className="mt-1 block text-[11px] font-medium opacity-75">
                Compiler API: {status.apiBase}
              </span>
            ) : null}
          </div>

          {!hasSketch ? (
            <p className="mt-2 text-[13px] font-bold text-amber-700">
              No Arduino sketch yet. Complete Block Programming, then open Upload to Uno again.
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleUpload()}
              disabled={!canUpload}
              className="rounded-xl bg-[#1A4B7C] px-4 py-2 text-[13px] font-extrabold text-white transition hover:bg-[#163d66] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy ? 'Uploading…' : 'Upload to Uno'}
            </button>
            <button
              type="button"
              onClick={() => void refresh(false)}
              disabled={busy}
              className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-[13px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-45"
            >
              Recheck
            </button>
            <button
              type="button"
              onClick={() => hasSketch && downloadInoFile(sketch)}
              disabled={!hasSketch || busy}
              className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-[13px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-45"
            >
              Download .ino
            </button>
          </div>

          {resultHint ? (
            <p className={`mt-2 text-[13px] font-bold ${ok ? 'text-emerald-700' : 'text-amber-700'}`}>
              {resultHint}
            </p>
          ) : null}
        </div>

        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2.5">
          {log ? (
            <pre className="max-h-[30%] min-h-[64px] overflow-auto whitespace-pre-wrap rounded-[10px] bg-slate-900 px-3 py-2.5 text-[11.5px] leading-snug text-emerald-100">
              {log}
            </pre>
          ) : null}
          <UploadSerialMonitor disabled={busy} />
        </div>
      </div>
    </div>,
    document.body,
  );
}
