/**
 * Place components around the Uno and build orthogonal (Wokwi-style) wires.
 * Pin holes are calibrated to src/assets/boards/arduino-uno.png (640×453).
 * public/boards/arduino-uno.png is kept as a same-file mirror for static URLs.
 */
export const BOARD_IMG = '/boards/arduino-uno.png';
export const BOARD = { x: 250, y: 145, w: 400, h: 283 };

const PIN_FRAC = {
  SCL: [0.205, 0.072],
  SDA: [0.236, 0.072],
  AREF: [0.267, 0.072],
  GND_TOP: [0.298, 0.072],
  '13': [0.329, 0.072],
  '12': [0.360, 0.072],
  '11': [0.391, 0.072],
  '10': [0.422, 0.072],
  '9': [0.453, 0.072],
  '8': [0.484, 0.072],
  '7': [0.560, 0.072],
  '6': [0.591, 0.072],
  '5': [0.622, 0.072],
  '4': [0.653, 0.072],
  '3': [0.684, 0.072],
  '2': [0.715, 0.072],
  '1': [0.746, 0.072],
  '0': [0.777, 0.072],
  IOREF: [0.268, 0.905],
  RESET: [0.299, 0.905],
  '3V3': [0.330, 0.905],
  '5V': [0.361, 0.905],
  GND: [0.392, 0.905],
  GND2: [0.423, 0.905],
  VIN: [0.454, 0.905],
  A0: [0.560, 0.905],
  A1: [0.591, 0.905],
  A2: [0.622, 0.905],
  A3: [0.653, 0.905],
  A4: [0.684, 0.905],
  A5: [0.715, 0.905],
};

function fracToPin(label, key, fx, fy, side) {
  return {
    label,
    key,
    x: BOARD.x + fx * BOARD.w,
    y: BOARD.y + fy * BOARD.h,
    side,
  };
}

export const BOARD_PINS = [
  fracToPin('SCL', 'SCL', ...PIN_FRAC.SCL, 'top'),
  fracToPin('SDA', 'SDA', ...PIN_FRAC.SDA, 'top'),
  fracToPin('AREF', 'AREF', ...PIN_FRAC.AREF, 'top'),
  fracToPin('GND', 'GND', ...PIN_FRAC.GND_TOP, 'top'),
  ...['13', '12', '11', '10', '9', '8', '7', '6', '5', '4', '3', '2', '1', '0'].map((k) =>
    fracToPin(
      k === '11' || k === '10' || k === '9' || k === '6' || k === '5' || k === '3' ? `~${k}` : k,
      k,
      ...PIN_FRAC[k],
      'top',
    ),
  ),
  fracToPin('IOREF', 'IOREF', ...PIN_FRAC.IOREF, 'bottom'),
  fracToPin('RESET', 'RESET', ...PIN_FRAC.RESET, 'bottom'),
  fracToPin('3V3', '3V3', ...PIN_FRAC['3V3'], 'bottom'),
  fracToPin('5V', '5V', ...PIN_FRAC['5V'], 'bottom'),
  fracToPin('GND', 'GND', ...PIN_FRAC.GND, 'bottom'),
  fracToPin('GND', 'GND', ...PIN_FRAC.GND2, 'bottom'),
  fracToPin('VIN', 'VIN', ...PIN_FRAC.VIN, 'bottom'),
  ...['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map((k) =>
    fracToPin(k, k, ...PIN_FRAC[k], 'bottom'),
  ),
];

export function boardPinPoint(name) {
  const key = String(name || '').toUpperCase().replace(/^~/u, '');
  if (key === 'SDA') return BOARD_PINS.find((p) => p.label === 'SDA') || null;
  if (key === 'SCL') return BOARD_PINS.find((p) => p.label === 'SCL') || null;
  if (key === 'GND') {
    return BOARD_PINS.find((p) => p.key === 'GND' && p.side === 'bottom')
      || BOARD_PINS.find((p) => p.key === 'GND');
  }
  if (key === '5V' || key === '3V3' || key === 'VIN') {
    return BOARD_PINS.find((p) => p.key === key);
  }
  const digital = BOARD_PINS.find((p) => p.key === key && p.side === 'top');
  if (digital) return digital;
  return BOARD_PINS.find((p) => p.key === key) || null;
}

const WIRE_COLOURS = {
  VCC: '#ef4444',
  '5V': '#ef4444',
  '3V3': '#f97316',
  GND: '#111827',
  SIG: '#f59e0b',
  TRIG: '#22c55e',
  ECHO: '#a855f7',
  RS: '#3b82f6',
  E: '#8b5cf6',
  D4: '#06b6d4',
  D5: '#14b8a6',
  D6: '#84cc16',
  D7: '#eab308',
  SDA: '#38bdf8',
  SCL: '#c084fc',
  IN1: '#f472b6',
  IN2: '#fb7185',
  EN: '#fbbf24',
  DIN: '#60a5fa',
  CS: '#34d399',
  CLK: '#f87171',
};

export function wireColour(netName, boardPin) {
  if (WIRE_COLOURS[netName]) return WIRE_COLOURS[netName];
  if (boardPin === '5V' || boardPin === 'VCC') return '#ef4444';
  if (boardPin === 'GND') return '#111827';
  const palette = ['#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#06b6d4', '#ec4899', '#84cc16'];
  let h = 0;
  const s = String(boardPin || netName);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

const FOOTPRINT = {
  led: { w: 70, h: 56 },
  buzzer: { w: 78, h: 64 },
  servo: { w: 100, h: 88 },
  lcd: { w: 168, h: 92 },
  oled: { w: 120, h: 78 },
  ultrasonic: { w: 110, h: 72 },
  ir: { w: 86, h: 58 },
  ldr: { w: 86, h: 58 },
  dht: { w: 86, h: 64 },
  pir: { w: 90, h: 64 },
  touch: { w: 110, h: 64 },
  sound: { w: 86, h: 58 },
  soil: { w: 86, h: 58 },
  mq2: { w: 90, h: 64 },
  flame: { w: 86, h: 58 },
  rain: { w: 86, h: 58 },
  motor: { w: 100, h: 72 },
  matrix: { w: 100, h: 100 },
  sevenseg: { w: 96, h: 70 },
};

const SLOT_PREFS = {
  lcd: 'tl', oled: 'tl', servo: 'tr', motor: 'tr', matrix: 'tr', sevenseg: 'tr',
  ultrasonic: 'bl', ir: 'bl', ldr: 'bl', dht: 'bl', pir: 'bl', touch: 'bl', sound: 'bl',
  soil: 'bl', mq2: 'bl', flame: 'bl', rain: 'bl', led: 'br', buzzer: 'br',
};

const SLOT_REGIONS = {
  tl: { x: 24, y: 28, dx: 0, dy: 108 },
  tr: { x: 680, y: 28, dx: 0, dy: 108 },
  bl: { x: 24, y: 450, dx: 130, dy: 0 },
  br: { x: 680, y: 450, dx: 0, dy: -100 },
};

export function layoutCircuit(components) {
  const counters = { tl: 0, tr: 0, bl: 0, br: 0 };
  const placed = [];
  const ordered = [...components].sort((a, b) => {
    const rank = (k) => ({ lcd: 0, oled: 1, servo: 2, motor: 3, led: 8, buzzer: 9 }[k] ?? 5);
    return rank(a.kind) - rank(b.kind) || a.id.localeCompare(b.id);
  });

  for (const comp of ordered) {
    const slot = SLOT_PREFS[comp.kind] || 'br';
    const region = SLOT_REGIONS[slot];
    const fp = FOOTPRINT[comp.kind] || { w: 90, h: 64 };
    const i = counters[slot]++;
    placed.push({
      ...comp,
      x: region.x + region.dx * i,
      y: region.y + region.dy * i,
      w: fp.w,
      h: fp.h,
      pads: buildComponentPads(comp, fp),
    });
  }
  return placed;
}

function buildComponentPads(comp, fp) {
  const names = Object.keys(comp.pins || {});
  const n = Math.max(names.length, 1);
  const gap = Math.min(18, (fp.w - 16) / n);
  const start = (fp.w - gap * (n - 1)) / 2;
  return names.map((name, i) => ({
    name,
    boardPin: comp.pins[name],
    lx: start + i * gap,
    ly: fp.h - 4,
  }));
}

export function routeWire(from, to, lane = 0) {
  if (!from || !to) return '';
  const exit = from.side === 'top' ? -18 - lane * 6 : 18 + lane * 6;
  const midY = from.y + exit;
  const approachY = to.y - 10 - (lane % 3) * 5;
  const pts = [
    [from.x, from.y],
    [from.x, midY],
    [to.x, midY],
    [to.x, approachY],
    [to.x, to.y],
  ];
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
}

export function buildWires(placed) {
  const wires = [];
  let lane = 0;
  for (const comp of placed) {
    for (const pad of comp.pads) {
      const board = boardPinPoint(pad.boardPin);
      if (!board) continue;
      wires.push({
        id: `${comp.id}:${pad.name}`,
        d: routeWire(board, { x: comp.x + pad.lx, y: comp.y + pad.ly }, lane % 8),
        colour: wireColour(pad.name, pad.boardPin),
        from: board.key,
        to: pad.name,
      });
      lane += 1;
    }
  }
  return wires;
}
