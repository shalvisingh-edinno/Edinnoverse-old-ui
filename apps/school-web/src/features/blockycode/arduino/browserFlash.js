/* Browser USB flash for Arduino Uno via Web Serial + STK500.
   Runs entirely in the user's browser against the board plugged into their computer. */
import { STK500, WebSerialTransport, BOARDS } from 'webserial-flasher';

const UNO = {
  ...BOARDS['arduino-uno'],
  resetMethod: 'dtr',
  resetDelayMs: 100,
};

const UNO_PORT_FILTERS = [
  { usbVendorId: 0x2341 }, // Official Arduino
  { usbVendorId: 0x2a03 }, // Arduino.org / Genuino
  { usbVendorId: 0x1a86 }, // CH340 clones
  { usbVendorId: 0x0403 }, // FTDI
  { usbVendorId: 0x10c4 }, // CP210x
];

export function isWebSerialSupported() {
  try {
    return typeof navigator !== 'undefined' && WebSerialTransport.isSupported();
  } catch {
    return false;
  }
}

/**
 * webserial-flasher passes { dtr, rts }, but the Web Serial API requires
 * { dataTerminalReady, requestToSend }. Map keys so Chrome accepts the call.
 */
function patchSetSignals(transport) {
  const original = transport.setSignals?.bind(transport);
  if (!original) return;

  transport.setSignals = async (opts = {}) => {
    const mapped = {};
    if (Object.prototype.hasOwnProperty.call(opts, 'dataTerminalReady') || Object.prototype.hasOwnProperty.call(opts, 'dtr')) {
      mapped.dataTerminalReady = opts.dataTerminalReady ?? opts.dtr;
    }
    if (Object.prototype.hasOwnProperty.call(opts, 'requestToSend') || Object.prototype.hasOwnProperty.call(opts, 'rts')) {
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
 * Must be called directly from a user gesture (button click) — before any compile/fetch awaits.
 * @returns {Promise<import('webserial-flasher').WebSerialTransport>}
 */
export async function requestUnoSerialTransport() {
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
 * @param {string} hex Intel HEX text
 * @param {(status: string, pct: number) => void} [onProgress]
 * @param {import('webserial-flasher').WebSerialTransport} transport
 */
export async function flashHexViaWebSerial(hex, onProgress, transport) {
  if (!transport) {
    throw new Error('No serial port selected. Choose the Arduino Uno in the browser USB dialog first.');
  }
  if (!hex || !String(hex).includes(':')) {
    throw new Error('No compiled firmware (.hex) to upload.');
  }

  try {
    await transport.open(UNO.baudRate);

    // Pulse DTR so the Uno enters the bootloader (correct Web Serial signal names).
    try {
      await transport.setSignals({ dataTerminalReady: false });
      await new Promise((r) => setTimeout(r, 100));
      await transport.setSignals({ dataTerminalReady: true });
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
    try { await transport.close(); } catch { /* ignore */ }
  }
}
