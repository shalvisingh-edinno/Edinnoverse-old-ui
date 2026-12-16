import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';
import {
  flashHexViaWebSerial,
  isWebSerialSupported,
  requestUnoSerialTransport,
} from './browserFlash';
import { closeLiveSerial } from './liveSerial';

/**
 * Arduino compile APIs on the Edinnoverse backend:
 *   GET  /api/v1/simulation/arduino/status
 *   POST /api/v1/simulation/arduino/compile
 *
 * Optional override (full base including `/simulation/arduino`):
 *   NEXT_PUBLIC_ARDUINO_API
 */

const ARDUINO_PATH = '/simulation/arduino';

function normalizeApiBase(raw: unknown): string {
  const s = String(raw || '')
    .trim()
    .replace(/\/$/, '');
  return s || '';
}

export function resolveArduinoApiBase(): string {
  const fromEnv = normalizeApiBase(process.env.NEXT_PUBLIC_ARDUINO_API || '');
  if (fromEnv) return fromEnv;
  return `${getApiBaseUrl()}${ARDUINO_PATH}`;
}

export function getArduinoApiBase(): string {
  return resolveArduinoApiBase();
}

function offlineHint(apiBase: string, detail?: string): string {
  if (detail) return detail;
  return `Cannot reach Arduino compiler at ${apiBase}. Sign in again, then click Recheck.`;
}

function unwrapPayload(raw: Record<string, unknown>): Record<string, unknown> {
  const data = raw.data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return data as Record<string, unknown>;
  }
  return raw;
}

async function parseResponse(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  try {
    return unwrapPayload(JSON.parse(text) as Record<string, unknown>);
  } catch {
    return { ok: false, error: text || `HTTP ${res.status}`, log: text || `HTTP ${res.status}` };
  }
}

export function browserUsbSupported(): boolean {
  return isWebSerialSupported();
}

export type ArduinoStatus = {
  ok: boolean;
  apiReachable: boolean;
  browserUsb: boolean;
  reason?: string;
  apiBase?: string;
  hint?: string;
  log?: string;
  version?: string;
  cli?: { installed?: boolean; version?: string } | string;
  error?: string;
};

/** GET /simulation/arduino/status — ready when `ok === true`. */
export async function fetchArduinoStatus(): Promise<ArduinoStatus> {
  const apiBase = resolveArduinoApiBase();
  try {
    const res = await fetchWithAuth(`${apiBase}/status`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    const data = await parseResponse(res);
    const log = typeof data.log === 'string' ? data.log : '';
    const looksLikeHtml = /<!DOCTYPE|<html/i.test(log);
    const hasStatusShape =
      data && typeof data === 'object' && 'ok' in data && !looksLikeHtml;
    const apiReachable = res.ok && hasStatusShape;

    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        apiReachable: false,
        browserUsb: isWebSerialSupported(),
        reason: 'auth',
        apiBase,
        hint: 'Login required to use the Arduino compiler. Sign in again, then click Recheck.',
        log: log || `HTTP ${res.status}`,
      };
    }

    if (!apiReachable) {
      return {
        ok: false,
        apiReachable: false,
        browserUsb: isWebSerialSupported(),
        reason: 'api-offline',
        apiBase,
        hint: offlineHint(
          apiBase,
          typeof data.error === 'string' ? data.error : undefined,
        ),
        log: log || `HTTP ${res.status}`,
        error: typeof data.error === 'string' ? data.error : undefined,
      };
    }

    // Product rule: ready iff ok === true (CLI + arduino:avr installed).
    const ready = data.ok === true;
    const cli = data.cli as ArduinoStatus['cli'];

    return {
      ...(data as ArduinoStatus),
      apiReachable: true,
      browserUsb: isWebSerialSupported(),
      ok: ready,
      apiBase,
      reason: ready ? 'ready' : 'not-ready',
      hint: ready
        ? ''
        : String(
            data.error ||
              data.hint ||
              'Compiler not ready. Arduino CLI or Uno core (arduino:avr) may be missing.',
          ),
      version:
        (typeof cli === 'object' ? cli?.version : undefined) ||
        (typeof data.version === 'string' ? data.version : '') ||
        '',
    };
  } catch (err) {
    const msg = String((err as Error)?.message || err);
    const authFail = /Authentication required|login again/i.test(msg);
    return {
      ok: false,
      apiReachable: false,
      browserUsb: isWebSerialSupported(),
      reason: authFail ? 'auth' : 'api-offline',
      apiBase,
      hint: authFail
        ? 'Login required to use the Arduino compiler. Sign in again, then click Recheck.'
        : offlineHint(apiBase, msg),
      log: msg,
    };
  }
}

/** POST /simulation/arduino/compile — returns Intel HEX for browser flash. */
export async function compileSketch({
  sketch,
  fqbn,
}: {
  sketch: string;
  fqbn: string;
}): Promise<{ ok: boolean; hex?: string; log?: string; error?: string; hint?: string }> {
  const apiBase = resolveArduinoApiBase();
  const res = await fetchWithAuth(`${apiBase}/compile`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sketch, fqbn }),
  });
  const data = await parseResponse(res);

  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      log: typeof data.log === 'string' ? data.log : undefined,
      error: 'Authentication required',
      hint: 'Login required to compile. Sign in again, then try Upload again.',
    };
  }

  if (!data.ok) {
    return {
      ok: false,
      log: typeof data.log === 'string' ? data.log : undefined,
      error: typeof data.error === 'string' ? data.error : undefined,
      hint: String(data.error || data.hint || 'Compilation failed.'),
    };
  }

  return {
    ok: true,
    hex: typeof data.hex === 'string' ? data.hex : undefined,
    log: typeof data.log === 'string' ? data.log : undefined,
  };
}

export type UploadResult = {
  ok: boolean;
  step: string;
  log: string;
  hint: string;
};

/**
 * Browser upload for Arduino Uno:
 * 1) requestPort() immediately (must stay in the user-gesture chain)
 * 2) compile sketch via backend → Intel HEX
 * 3) flash HEX on the already-selected port (Web Serial — browser only)
 */
export async function uploadSketchToUno({
  sketch,
  fqbn = 'arduino:avr:uno',
  onProgress,
}: {
  sketch: string;
  fqbn?: string;
  onProgress?: (msg: string) => void;
}): Promise<UploadResult> {
  if (!isWebSerialSupported()) {
    return {
      ok: false,
      step: 'browser',
      log: 'This browser cannot open a USB serial connection to the Arduino Uno.',
      hint: 'Use Chrome, Edge, Brave, or Opera on a desktop computer with the Uno plugged in. You can also Download .ino.',
    };
  }

  try {
    await closeLiveSerial();
  } catch {
    /* ignore */
  }

  onProgress?.('Pick your Arduino Uno in the browser USB dialog…');
  let transport;
  try {
    transport = await requestUnoSerialTransport();
  } catch (err) {
    const msg = String((err as Error)?.message || err);
    const cancelled =
      /No port selected|NotFoundError|user cancelled|The user cancelled|Must be handling a user gesture/i.test(
        msg,
      );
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
    try {
      await transport.close?.();
    } catch {
      /* ignore */
    }
    const apiBase = resolveArduinoApiBase();
    return {
      ok: false,
      step: 'compile',
      log: String((err as Error)?.message || err),
      hint: offlineHint(apiBase, String((err as Error)?.message || err)),
    };
  }

  if (!compiled.ok || !compiled.hex) {
    try {
      await transport.close?.();
    } catch {
      /* ignore */
    }
    return {
      ok: false,
      step: 'compile',
      log: compiled.log || compiled.error || 'Compile failed.',
      hint: compiled.error || compiled.hint || 'Compilation failed.',
    };
  }

  onProgress?.('Flashing Arduino Uno…');
  try {
    await flashHexViaWebSerial(
      compiled.hex,
      (status, pct) => {
        onProgress?.(`${status || 'Flashing'}… ${Math.round(pct || 0)}%`);
      },
      transport,
    );
    return {
      ok: true,
      step: 'done',
      log: `${compiled.log || 'Compile OK.'}\n\nUploaded to Arduino Uno from this browser.`,
      hint: 'Sketch is running on the Uno. Click Show on Serial Monitor to see live Serial.print output.',
    };
  } catch (err) {
    const msg = String((err as Error)?.message || err);
    return {
      ok: false,
      step: 'flash',
      log: msg,
      hint: 'Flash failed. Close other Serial Monitors, use a data USB cable, then upload again.',
    };
  }
}

export function downloadInoFile(sketch: string, filename = 'EdinnoverseSketch.ino') {
  const blob = new Blob([sketch], { type: 'text/x-arduino' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}
