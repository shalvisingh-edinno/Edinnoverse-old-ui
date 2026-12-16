import { useEffect, useRef, useState } from 'react';
import { getSimState, onSim } from '../simulator/hardwareSim.js';
import {
  clearLiveSerialLines,
  closeLiveSerial,
  getLiveSerialState,
  isLiveSerialSupported,
  onLiveSerial,
  openLiveSerial,
} from '../arduino/liveSerial.js';

/** Collapsible Serial Monitor — live USB data from Arduino when Show is clicked. */
export default function WorkspaceSerialMonitor() {
  const [simSerial, setSimSerial] = useState(() => getSimState().serial);
  const [live, setLive] = useState(() => getLiveSerialState());
  const [expanded, setExpanded] = useState(false);
  const bodyRef = useRef(null);

  useEffect(() => onSim('state', (s) => setSimSerial(s.serial)), []);
  useEffect(() => onLiveSerial(setLive), []);

  // Release the USB port when this monitor unmounts (leave hardware studio).
  useEffect(() => () => { closeLiveSerial(); }, []);

  useEffect(() => {
    if (!expanded) return;
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [live.lines, simSerial?.lines, expanded]);

  const liveMode = live.connected || live.connecting;
  const lines = liveMode || live.lines.length
    ? live.lines
    : (simSerial?.lines || []);

  let status = 'Click Show to read live Serial from your Arduino';
  if (live.connecting) status = 'Connecting to Arduino…';
  else if (live.connected) status = `Live · ${live.baud || 9600} baud`;
  else if (live.error) status = live.error;
  else if (simSerial?.open) status = `Board · ${simSerial.baud || 9600} baud`;

  const dotOn = live.connected || (!!simSerial?.open && !liveMode);

  async function handleToggle() {
    if (expanded) {
      setExpanded(false);
      await closeLiveSerial();
      return;
    }

    setExpanded(true);
    if (!isLiveSerialSupported()) return;

    try {
      // Fresh buffer each time Show opens a live session.
      clearLiveSerialLines();
      await openLiveSerial({ baud: 9600 });
    } catch {
      // Error text is already in live state for the status line.
    }
  }

  return (
    <div
      className={'ws-serial' + (expanded ? ' is-open' : ' is-collapsed')}
      aria-label="Serial Monitor"
    >
      <div className="ws-serial-head">
        <span className={'ws-serial-dot' + (dotOn ? ' is-open' : '')} aria-hidden="true" />
        <span className="ws-serial-title">Serial Monitor</span>
        <span className="ws-serial-baud" title={status}>{status}</span>
        <button
          type="button"
          className="ws-serial-toggle"
          onClick={handleToggle}
          aria-expanded={expanded}
          aria-label={expanded ? 'Hide serial monitor' : 'Show serial monitor'}
        >
          {expanded ? (
            <>Hide <span aria-hidden="true">↓</span></>
          ) : (
            <>Show <span aria-hidden="true">↑</span></>
          )}
        </button>
      </div>
      {expanded && (
        <div className="ws-serial-body" ref={bodyRef}>
          {lines.length === 0 ? (
            <div className="ws-serial-empty">
              {live.connecting
                ? 'Connecting… pick your Arduino in the browser dialog if asked.'
                : live.error
                  ? live.error
                  : isLiveSerialSupported()
                    ? 'Waiting for Serial.print / Serial.println from the Arduino. Upload a sketch that uses Serial, then keep this panel open.'
                    : 'This browser cannot open USB Serial. Use Chrome or Edge on a desktop computer.'}
            </div>
          ) : (
            lines.map((line, i) => (
              <div key={i} className="ws-serial-line">
                {line.text}{line.done ? '' : '▍'}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
