import { flashHexViaWebSerial, isWebSerialSupported, requestUnoSerialTransport } from './browserFlash.js';
import { closeLiveSerial } from './liveSerial.js';

/**
 * Resolve Arduino Build Service API base.
 *
 * Priority:
 * 1) VITE_ARDUINO_API (set at frontend build time)
 * 2) /arduino-config.json → arduinoApiBase (runtime; editable after deploy)
 * 3) /api/arduino (local Vite plugin only)
 *
 * Example production:
 *   VITE_ARDUINO_API=https://arduino-build.example.com/api/arduino
 * or public/arduino-config.json:
 *   { "arduinoApiBase": "https://arduino-build.example.com/api/arduino" }
 */
let cachedApiBase = null;
let configLoadPromise = null;

function normalizeApiBase(raw) {
  const s = String(raw || '').trim().replace(/\/$/, '');
  return s || '';
}

function envApiBase() {
  return normalizeApiBase(process.env.NEXT_PUBLIC_ARDUINO_API || '');
}

async function loadRuntimeConfig() {
  if (configLoadPromise) return configLoadPromise;
  configLoadPromise = (async () => {
    try {
      const res = await fetch('/arduino-config.json', {
        cache: 'no-store',
      });
      if (!res.ok) return {};
      return await res.json();
    } catch {
      return {};
    }
  })();
  return configLoadPromise;
}

export async function resolveArduinoApiBase() {
  if (cachedApiBase) return cachedApiBase;

  const fromEnv = envApiBase();
  if (fromEnv) {
    cachedApiBase = fromEnv;
    return cachedApiBase;
  }

  const cfg = await loadRuntimeConfig();
  const fromFile = normalizeApiBase(cfg?.arduinoApiBase || cfg?.VITE_ARDUINO_API || '');
  if (fromFile) {
    cachedApiBase = fromFile;
    return cachedApiBase;
  }

  // Local prototype fallback (Vite middleware). On static hosts this will be unreachable.
  cachedApiBase = '/api/arduino';
  return cachedApiBase;
}

/** Sync getter after resolveArduinoApiBase() has run at least once. */
export function getArduinoApiBase() {
  return cachedApiBase || envApiBase() || '/api/arduino';
}

function isLocalDevHost() {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1';
}

function offlineHint(apiBase) {
  const usingLocalFallback = !apiBase || apiBase === '/api/arduino';
  if (isLocalDevHost() && usingLocalFallback) {
    return 'Arduino Build Service is offline on this machine. Keep npm run dev running (it serves /api/arduino), then click Recheck.';
  }
  if (usingLocalFallback) {
    return 'This hosted site has no compiler URL yet. Set public/arduino-config.json → arduinoApiBase to your deployed build service (https://YOUR-COMPILER-HOST/api/arduino), or set VITE_ARDUINO_API at build time, then redeploy.';
  }
  return `Cannot reach Arduino Build Service at ${apiBase}. Check that the service is running, ALLOWED_ORIGINS includes this site, and the URL is correct.`;
}

async function parse(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { ok: false, error: text || `HTTP ${res.status}`, log: text || `HTTP ${res.status}` };
  }
}

export function browserUsbSupported() {
  return isWebSerialSupported();
}

export async function fetchArduinoStatus() {
  const apiBase = await resolveArduinoApiBase();
  try {
    const res = await fetch(`${apiBase}/status`);
    const data = await parse(res);
    const looksLikeHtml = typeof data.log === 'string' && /<!DOCTYPE|<html/i.test(data.log);
    const hasStatusShape = data && typeof data === 'object' && ('ok' in data) && !looksLikeHtml;
    const apiReachable = res.ok && hasStatusShape;

    if (!apiReachable) {
      return {
        ok: false,
        apiReachable: false,
        browserUsb: isWebSerialSupported(),
        reason: 'api-offline',
        apiBase,
        hint: offlineHint(apiBase),
        log: data.log || `HTTP ${res.status}`,
      };
    }

    const cliInstalled = data.cli?.installed === true || (typeof data.cli === 'string' && Boolean(data.cli));
    const ready = Boolean(data.ok && cliInstalled);

    return {
      ...data,
      apiReachable: true,
      browserUsb: isWebSerialSupported(),
      ok: ready,
      apiBase,
      reason: ready ? 'ready' : (cliInstalled ? 'core-missing' : 'cli-missing'),
      hint: ready
        ? ''
        : (data.error || 'Arduino Build Service is not ready to compile yet.'),
      version: data.cli?.version || data.version || '',
    };
  } catch (err) {
    return {
      ok: false,
      apiReachable: false,
      browserUsb: isWebSerialSupported(),
      reason: 'api-offline',
      apiBase,
      hint: offlineHint(apiBase),
      log: String(err?.message || err),
    };
  }
}

export async function compileSketch({ sketch, fqbn }) {
  const apiBase = await resolveArduinoApiBase();
  const res = await fetch(`${apiBase}/compile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sketch, fqbn }),
  });
  const data = await parse(res);
  if (!data.ok) {
    return {
      ...data,
      hint: data.error || data.hint || 'Compilation failed.',
    };
  }
  return data;
}

/**
 * Browser upload for Arduino Uno:
 * 1) requestPort() immediately (must stay in the user-gesture chain)
 * 2) compile sketch via Arduino Build Service → Intel HEX
 * 3) flash HEX on the already-selected port (no second requestPort)
 */
export async function uploadSketchToUno({ sketch, fqbn = 'arduino:avr:uno', onProgress }) {
  if (!isWebSerialSupported()) {
    return {
      ok: false,
      step: 'browser',
      log: 'This browser cannot open a USB serial connection to the Arduino Uno.',
      hint: 'Use Chrome, Edge, Brave, or Opera on a desktop computer with the Uno plugged in. You can also Download .ino.',
    };
  }

  // Serial Monitor holds the port while Show is open — release it before upload.
  try { await closeLiveSerial(); } catch { /* ignore */ }

  // FIRST await: keep requestPort inside the click gesture (before compile/fetch).
  onProgress?.('Pick your Arduino Uno in the browser USB dialog…');
  let transport;
  try {
    transport = await requestUnoSerialTransport();
  } catch (err) {
    const msg = String(err?.message || err);
    const cancelled = /No port selected|NotFoundError|user cancelled|The user cancelled|Must be handling a user gesture/i.test(msg);
    return {
      ok: false,
      step: 'port',
      log: msg,
      hint: cancelled
        ? 'USB port picker was cancelled or blocked. Click Upload to Uno again and select the board in the dialog.'
        : 'Could not open a USB serial port. Use Chrome/Edge and a data USB cable.',
    };
  }

  onProgress?.('Compiling sketch for Arduino Uno…');
  let compiled;
  try {
    compiled = await compileSketch({ sketch, fqbn });
  } catch (err) {
    try { await transport.close?.(); } catch { /* ignore */ }
    const apiBase = await resolveArduinoApiBase();
    return {
      ok: false,
      step: 'compile',
      log: String(err?.message || err),
      hint: offlineHint(apiBase),
    };
  }

  if (!compiled.ok || !compiled.hex) {
    try { await transport.close?.(); } catch { /* ignore */ }
    return {
      ok: false,
      step: 'compile',
      log: compiled.log || compiled.error || 'Compile failed.',
      hint: compiled.error || compiled.hint || 'Compilation failed.',
    };
  }

  onProgress?.('Flashing Arduino Uno…');
  try {
    await flashHexViaWebSerial(compiled.hex, (status, pct) => {
      onProgress?.(`${status || 'Flashing'}… ${Math.round(pct || 0)}%`);
    }, transport);
    return {
      ok: true,
      step: 'done',
      log: `${compiled.log || 'Compile OK.'}\n\nUploaded to Arduino Uno from this browser.`,
      hint: 'Sketch is running on the Uno. Click Show on Serial Monitor to see live Serial.print output.',
    };
  } catch (err) {
    const msg = String(err?.message || err);
    return {
      ok: false,
      step: 'flash',
      log: msg,
      hint: 'Flash failed. Close other Serial Monitors, use a data USB cable, then upload again.',
    };
  }
}

export function downloadInoFile(sketch, filename = 'BlockyCodeSketch.ino') {
  const blob = new Blob([sketch], { type: 'text/x-arduino' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
