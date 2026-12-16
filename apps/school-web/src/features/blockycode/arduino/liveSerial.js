/* Live USB Serial Monitor for Arduino Uno (Web Serial API).
   Opens when the user clicks Show — no Run button required. */
const UNO_PORT_FILTERS = [
  { usbVendorId: 0x2341 },
  { usbVendorId: 0x2a03 },
  { usbVendorId: 0x1a86 },
  { usbVendorId: 0x0403 },
  { usbVendorId: 0x10c4 },
];

const DEFAULT_BAUD = 9600;
const MAX_LINES = 500;

/** @type {{ connected: boolean, baud: number, lines: { text: string, done: boolean }[], error: string, connecting: boolean }} */
let state = {
  connected: false,
  connecting: false,
  baud: DEFAULT_BAUD,
  lines: [],
  error: '',
};

/** @type {Set<(s: typeof state) => void>} */
const listeners = new Set();

/** @type {SerialPort | null} */
let port = null;
/** @type {ReadableStreamDefaultReader<Uint8Array> | null} */
let reader = null;
/** @type {AbortController | null} */
let abort = null;
let lineBuf = '';

function emit() {
  const snap = {
    connected: state.connected,
    connecting: state.connecting,
    baud: state.baud,
    lines: state.lines.slice(),
    error: state.error,
  };
  listeners.forEach((fn) => {
    try { fn(snap); } catch { /* ignore */ }
  });
}

function pushChunk(text) {
  if (!text) return;
  lineBuf += text;
  const parts = lineBuf.split(/\r\n|\n|\r/);
  lineBuf = parts.pop() ?? '';
  parts.forEach((part) => {
    state.lines.push({ text: part, done: true });
  });
  if (state.lines.length > MAX_LINES) {
    state.lines = state.lines.slice(-MAX_LINES);
  }
  emit();
}

function flushPartial() {
  if (!lineBuf) return;
  state.lines.push({ text: lineBuf, done: false });
  lineBuf = '';
  if (state.lines.length > MAX_LINES) {
    state.lines = state.lines.slice(-MAX_LINES);
  }
  emit();
}

export function isLiveSerialSupported() {
  return typeof navigator !== 'undefined' && !!navigator.serial;
}

export function getLiveSerialState() {
  return {
    connected: state.connected,
    connecting: state.connecting,
    baud: state.baud,
    lines: state.lines.slice(),
    error: state.error,
  };
}

export function onLiveSerial(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function clearLiveSerialLines() {
  state.lines = [];
  lineBuf = '';
  emit();
}

async function pickPort() {
  const existing = await navigator.serial.getPorts();
  if (existing.length === 1) return existing[0];
  if (existing.length > 1) {
    // Prefer a previously authorized Uno-like port; fall back to picker.
    return navigator.serial.requestPort({ filters: UNO_PORT_FILTERS });
  }
  return navigator.serial.requestPort({ filters: UNO_PORT_FILTERS });
}

async function readLoop(signal) {
  if (!port?.readable) return;
  const decoder = new TextDecoder();
  reader = port.readable.getReader();
  try {
    while (!signal.aborted) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) pushChunk(decoder.decode(value, { stream: true }));
    }
  } catch (err) {
    if (!signal.aborted) {
      state.error = String(err?.message || err);
      emit();
    }
  } finally {
    try { reader.releaseLock(); } catch { /* ignore */ }
    reader = null;
    flushPartial();
  }
}

/**
 * Open the Arduino USB port and start streaming Serial.print / println.
 * Must be called from a user gesture (Show button).
 * @param {{ baud?: number }} [opts]
 */
export async function openLiveSerial(opts = {}) {
  if (!isLiveSerialSupported()) {
    state.error = 'Web Serial is not supported in this browser. Use Chrome or Edge on desktop.';
    emit();
    throw new Error(state.error);
  }
  if (state.connected) return getLiveSerialState();
  if (state.connecting) return getLiveSerialState();

  const baud = Number(opts.baud) || DEFAULT_BAUD;
  state.error = '';
  state.baud = baud;
  state.connecting = true;
  emit();

  try {
    // Ensure no stale handle.
    if (port) {
      try { await port.close(); } catch { /* ignore */ }
      port = null;
    }

    port = await pickPort();
    await port.open({ baudRate: baud });

    // Soft reset so setup() Serial output appears (same as Arduino IDE default).
    try {
      await port.setSignals({ dataTerminalReady: false });
      await new Promise((r) => setTimeout(r, 50));
      await port.setSignals({ dataTerminalReady: true });
      await new Promise((r) => setTimeout(r, 50));
    } catch { /* some adapters ignore DTR */ }

    abort = new AbortController();
    state.connected = true;
    state.connecting = false;
    state.error = '';
    emit();

    readLoop(abort.signal).then(() => {
      if (state.connected) {
        state.connected = false;
        emit();
      }
    });

    return getLiveSerialState();
  } catch (err) {
    state.connecting = false;
    state.connected = false;
    const msg = String(err?.message || err);
    const cancelled = /No port selected|NotFoundError|The user cancelled/i.test(msg);
    state.error = cancelled
      ? 'USB port picker cancelled. Click Show again and select your Arduino.'
      : msg;
    try { await port?.close(); } catch { /* ignore */ }
    port = null;
    emit();
    throw err;
  }
}

/** Stop streaming and release the USB port (needed before Upload). */
export async function closeLiveSerial() {
  const ctrl = abort;
  abort = null;
  try { ctrl?.abort(); } catch { /* ignore */ }

  if (reader) {
    try { await reader.cancel(); } catch { /* ignore */ }
    try { reader.releaseLock(); } catch { /* ignore */ }
    reader = null;
  }

  if (port) {
    try { await port.close(); } catch { /* ignore */ }
    port = null;
  }

  flushPartial();
  state.connected = false;
  state.connecting = false;
  emit();
}
