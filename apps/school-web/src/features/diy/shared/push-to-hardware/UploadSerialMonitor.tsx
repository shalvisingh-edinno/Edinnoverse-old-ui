'use client';

import { useEffect, useRef, useState } from 'react';
import {
  clearLiveSerialLines,
  closeLiveSerial,
  getLiveSerialState,
  isLiveSerialSupported,
  onLiveSerial,
  openLiveSerial,
} from './liveSerial';

/** USB Serial Monitor for the Push to Hardware panel. */
export function UploadSerialMonitor({ disabled }: { disabled?: boolean }) {
  const [live, setLive] = useState(() => getLiveSerialState());
  const [open, setOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const supported = isLiveSerialSupported();

  useEffect(() => onLiveSerial(setLive), []);
  useEffect(() => () => {
    void closeLiveSerial();
  }, []);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [live.lines, open]);

  let status = 'Click Show to read live Serial from your Arduino';
  if (!supported) status = 'Use Chrome or Edge on a desktop computer';
  else if (live.connecting) status = 'Connecting to Arduino…';
  else if (live.connected) status = `Live · ${live.baud || 9600} baud`;
  else if (live.error) status = live.error;

  async function handleToggle() {
    if (disabled) return;
    if (open) {
      setOpen(false);
      await closeLiveSerial();
      return;
    }
    setOpen(true);
    if (!supported) return;
    try {
      clearLiveSerialLines();
      await openLiveSerial({ baud: 9600 });
    } catch {
      /* Error is already on live state. */
    }
  }

  const lines = live.lines || [];
  const liveOn = live.connected || live.connecting;

  return (
    <section
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-700 bg-[#0f1419]"
      aria-label="Serial Monitor"
    >
      <div className="flex shrink-0 items-center gap-2 bg-[#1a222c] px-3 py-2 text-xs text-slate-300">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${
            live.connected ? 'bg-emerald-500 shadow-[0_0_6px_#22c55e]' : 'bg-slate-600'
          }`}
          aria-hidden
        />
        <strong className="whitespace-nowrap text-[13px] text-slate-200">Serial Monitor</strong>
        <em className="min-w-0 flex-1 truncate text-[11px] font-semibold not-italic opacity-70" title={status}>
          {status}
        </em>
        <button
          type="button"
          className="ml-2 shrink-0 rounded-md border border-slate-600 bg-[#243040] px-3 py-1 text-[11px] font-bold text-slate-100 hover:bg-[#2d3c50] disabled:cursor-not-allowed disabled:opacity-45"
          onClick={() => void handleToggle()}
          disabled={disabled || live.connecting}
          aria-expanded={open}
        >
          {open || liveOn ? 'Hide' : 'Show'}
        </button>
      </div>
      <div
        ref={bodyRef}
        className="min-h-0 flex-1 overflow-auto px-3 py-2.5 font-mono text-xs leading-relaxed text-emerald-300"
      >
        {!open && !liveOn && lines.length === 0 ? (
          <div className="italic text-slate-500">
            After upload, click Show to open this terminal and read Serial.print from the Uno.
          </div>
        ) : lines.length === 0 ? (
          <div className="italic text-slate-500">
            {live.connecting
              ? 'Connecting… pick your Arduino in the browser dialog if asked.'
              : live.error
                ? live.error
                : supported
                  ? 'Waiting for Serial.print / Serial.println from the Arduino…'
                  : 'This browser cannot open USB Serial. Use Chrome or Edge on desktop.'}
          </div>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap break-words">
              {line.text}
              {line.done ? '' : '▍'}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
