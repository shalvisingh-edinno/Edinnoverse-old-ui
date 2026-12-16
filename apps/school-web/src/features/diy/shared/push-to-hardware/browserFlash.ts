/**
 * Browser USB flash for Arduino Uno via Web Serial + STK500.
 * Runs entirely in the student's browser against the board on their USB port.
 */
import { BOARDS, STK500, WebSerialTransport } from 'webserial-flasher';

const UNO = {
  ...BOARDS['arduino-uno'],
  resetMethod: 'dtr' as const,
  resetDelayMs: 100,
};

const UNO_PORT_FILTERS = [
  { usbVendorId: 0x2341 },
  { usbVendorId: 0x2a03 },
  { usbVendorId: 0x1a86 },
  { usbVendorId: 0x0403 },
  { usbVendorId: 0x10c4 },
];

export function isWebSerialSupported(): boolean {
  try {
    return typeof navigator !== 'undefined' && WebSerialTransport.isSupported();
  } catch {
    return false;
  }
}

function patchSetSignals(transport: WebSerialTransport) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const anyTransport = transport as any;
  const original = anyTransport.setSignals?.bind(transport) as
    | ((opts: Record<string, unknown>) => Promise<void>)
    | undefined;
  if (!original) return;

  anyTransport.setSignals = async (opts: Record<string, unknown> = {}) => {
    const mapped: Record<string, unknown> = {};
    if (
      Object.prototype.hasOwnProperty.call(opts, 'dataTerminalReady') ||
      Object.prototype.hasOwnProperty.call(opts, 'dtr')
    ) {
      mapped.dataTerminalReady = opts.dataTerminalReady ?? opts.dtr;
    }
    if (
      Object.prototype.hasOwnProperty.call(opts, 'requestToSend') ||
      Object.prototype.hasOwnProperty.call(opts, 'rts')
    ) {
      mapped.requestToSend = opts.requestToSend ?? opts.rts;
    }
    if (Object.prototype.hasOwnProperty.call(opts, 'break')) {
      mapped.break = opts.break;
    }
    if (Object.keys(mapped).length === 0) return;
    await original(mapped);
  };
}

/**
 * Must be called directly from a user gesture (button click) — before any
 * compile/fetch awaits.
 */
export async function requestUnoSerialTransport(): Promise<WebSerialTransport> {
  if (!isWebSerialSupported()) {
    throw new Error(
      'This browser cannot talk to USB serial devices. Use Chrome, Edge, Brave, or Opera on a desktop computer.',
    );
  }
  const transport = await WebSerialTransport.requestPort(UNO_PORT_FILTERS);
  patchSetSignals(transport);
  return transport;
}

/**
 * Flash Intel HEX to an Uno using an already-selected Web Serial transport.
 * Does NOT call requestPort() — pass the transport from requestUnoSerialTransport().
 */
export async function flashHexViaWebSerial(
  hex: string,
  onProgress: ((status: string, pct: number) => void) | undefined,
  transport: WebSerialTransport,
): Promise<{ ok: true }> {
  if (!transport) {
    throw new Error(
      'No serial port selected. Choose the Arduino Uno in the browser USB dialog first.',
    );
  }
  if (!hex || !String(hex).includes(':')) {
    throw new Error('No compiled firmware (.hex) to upload.');
  }

  try {
    await transport.open(UNO.baudRate);

    try {
      await transport.setSignals({ dtr: false } as never);
      await new Promise((r) => setTimeout(r, 100));
      await transport.setSignals({ dtr: true } as never);
      await new Promise((r) => setTimeout(r, 100));
    } catch {
      // Some adapters ignore DTR; STK500 sync may still succeed after open().
    }

    const stk = new STK500(transport, UNO);
    await stk.bootload(hex, (status, pct) => {
      onProgress?.(String(status || 'flashing'), Number(pct) || 0);
    });
    return { ok: true };
  } finally {
    try {
      await transport.close();
    } catch {
      /* ignore */
    }
  }
}
