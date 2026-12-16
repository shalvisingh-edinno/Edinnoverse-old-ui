import { useEffect, useState } from 'react';
import {
  browserUsbSupported,
  downloadInoFile,
  fetchArduinoStatus,
  uploadSketchToUno,
} from '@/features/diy/shared/push-to-hardware/usbUpload';

export default function ArduinoUploadPanel({
  open, onClose, sketch, boardName,
}) {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState('');
  const [resultHint, setResultHint] = useState('');
  const [ok, setOk] = useState(null);

  const usbOk = browserUsbSupported();

  async function refresh(silent) {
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
    refresh(false);
  }, [open]);

  if (!open) return null;

  const hasSketch = Boolean(sketch && sketch.includes('void setup'));
  const compilerOk = Boolean(status?.apiReachable && status?.ok);
  const canUpload = hasSketch && !busy && usbOk && compilerOk;

  async function handleUpload() {
    if (!hasSketch) {
      setOk(false);
      setResultHint('Add Arduino setup / loop blocks, then try again.');
      return;
    }
    if (!usbOk) {
      setOk(false);
      setResultHint('This browser cannot talk to USB. Use Chrome, Edge, Brave, or Opera on a desktop computer.');
      return;
    }
    if (!compilerOk) {
      setOk(false);
      setResultHint(status?.hint || 'Arduino Build Service is not ready.');
      return;
    }
    // Keep this handler lean so requestPort() inside uploadSketchToUno
    // still runs within the user-gesture chain (before compile awaits).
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
      setLog(String(err?.message || err));
      setResultHint('Upload failed. Check the log below.');
    }
    setBusy(false);
  }

  const compilerLabel = (() => {
    if (!status) return 'Checking Arduino Build Service…';
    if (compilerOk) {
      const ver = status.version || status.cli?.version || '';
      return `Arduino Build Service ready${ver ? ` — ${ver}` : ''}`;
    }
    return status.hint || 'Arduino Build Service is not connected.';
  })();

  return (
    <div
      id="arduino-upload-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Upload to Arduino Uno"
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}
    >
      <div id="arduino-upload-panel">
        <div className="arduino-upload-head">
          <div>
            <h2>⬆ Upload to Arduino Uno</h2>
            <p>
              Cloud compiles your sketch; this browser flashes the Uno over USB.
              {boardName ? ` Selected board: ${boardName}.` : ''}
            </p>
          </div>
          <button type="button" className="board-picker-close" onClick={onClose} disabled={busy} aria-label="Close">×</button>
        </div>

        <ol className="arduino-upload-steps">
          <li>Plug the Uno into <strong>this computer</strong> with a data USB cable (not charge-only).</li>
          <li>Close any other app using the same USB serial port.</li>
          <li>Press <strong>Upload to Uno</strong>, then choose the board in the browser USB dialog.</li>
        </ol>

        <div className="arduino-upload-status">
          {usbOk ? (
            <span className="arduino-ok">Browser USB ready</span>
          ) : (
            <span className="arduino-warn">
              USB upload needs a desktop Chromium browser (Chrome, Edge, Brave, or Opera).
            </span>
          )}
          <span
            className={compilerOk ? 'arduino-ok' : 'arduino-warn'}
            style={{ display: 'block', marginTop: 6 }}
          >
            {compilerLabel}
          </span>
          {status?.apiBase && !compilerOk && (
            <span style={{ display: 'block', marginTop: 4, fontSize: 11, opacity: 0.75 }}>
              Compiler API: {status.apiBase}
            </span>
          )}
        </div>

        {!hasSketch && (
          <p className="arduino-warn">
            No Arduino sketch yet. Add <strong>Arduino setup</strong> and loop blocks, then open this panel again.
          </p>
        )}

        <div className="arduino-upload-actions">
          <button
            type="button"
            className="hdr-btn run"
            onClick={handleUpload}
            disabled={!canUpload}
          >
            {busy ? 'Uploading…' : 'Upload to Uno'}
          </button>
          <button
            type="button"
            className="hdr-btn grey"
            onClick={() => refresh(false)}
            disabled={busy}
          >
            Recheck
          </button>
          <button
            type="button"
            className="hdr-btn grey"
            onClick={() => hasSketch && downloadInoFile(sketch)}
            disabled={!hasSketch || busy}
          >
            Download .ino
          </button>
        </div>

        {resultHint && (
          <p className={ok ? 'arduino-ok' : 'arduino-warn'}>{resultHint}</p>
        )}

        {log && (
          <pre className="arduino-upload-log" aria-live="polite">{log}</pre>
        )}
      </div>
    </div>
  );
}
