/* Hardware kit simulator — visual state driven by board block execution. */
const listeners = {};

export function onSim(event, cb) {
  (listeners[event] = listeners[event] || []).push(cb);
  return () => { listeners[event] = (listeners[event] || []).filter((f) => f !== cb); };
}

function emitSim(event, payload) {
  (listeners[event] || []).forEach((cb) => cb(payload));
}

function emptyMatrix() {
  // 6 rows × 8 cols RGB
  return Array.from({ length: 6 }, () =>
    Array.from({ length: 8 }, () => ({ r: 0, g: 0, b: 0, on: false })),
  );
}

function defaultState(boardId) {
  return {
    boardId: boardId || null,
    motors: {
      M1: { dir: 'stop', speed: 0 },
      M2: { dir: 'stop', speed: 0 },
      M3: { dir: 'stop', speed: 0 },
      M4: { dir: 'stop', speed: 0 },
    },
    ports: {
      S1: null, S2: null, S3: null, S4: null,
      S5: null, S6: null, S7: null, S8: null,
      S9: null, S10: null,
    },
    servos: {},
    matrix: emptyMatrix(),
    matrixBrightness: 80,
    buzzer: false,
    buttons: { left: false, right: false },
    leds: {}, // pin -> on/colour
    /* Arduino pin model: pin label ("13", "A0") -> live electrical state. */
    pins: {},
    ultrasonicCm: 30,
    serial: { open: false, baud: 9600, lines: [] },
    tone: null, // { pin, freq }
    displayText: '',
    log: [],
    modelUrl: null,
    modelName: null,
    modelKind: null, // glb | gltf | step | image
    modelError: null,
  };
}

let state = defaultState(null);
/** Kept outside JSON state — File/ArrayBuffer cannot be cloned. */
let modelFile = null;
let modelBuffer = null;

export function getSimState() {
  return JSON.parse(JSON.stringify(state));
}

export function getSimModelFile() {
  return modelFile;
}

export function getSimModelBuffer() {
  return modelBuffer;
}

export function setSimBoard(boardId) {
  const modelUrl = state.modelUrl;
  const modelName = state.modelName;
  const modelKind = state.modelKind;
  state = defaultState(boardId);
  state.modelUrl = modelUrl;
  state.modelName = modelName;
  state.modelKind = modelKind;
  emitSim('state', getSimState());
}

export function resetSim() {
  const boardId = state.boardId;
  const modelUrl = state.modelUrl;
  const modelName = state.modelName;
  const modelKind = state.modelKind;
  state = defaultState(boardId);
  state.modelUrl = modelUrl;
  state.modelName = modelName;
  state.modelKind = modelKind;
  emitSim('state', getSimState());
}

function pushLog(msg) {
  state.log = [{ t: Date.now(), msg }, ...state.log].slice(0, 40);
}

export function setSimModel({ url, name, kind, file, buffer }) {
  if (state.modelUrl && state.modelUrl.startsWith('blob:')) {
    try { URL.revokeObjectURL(state.modelUrl); } catch (_) { /* ignore */ }
  }
  modelFile = file || null;
  modelBuffer = buffer || null;
  state.modelUrl = url || null;
  state.modelName = name || null;
  state.modelKind = kind || null;
  state.modelError = null;
  pushLog(kind === 'step'
    ? `STEP uploaded (${name}). Convert to GLB for 3D preview — schematic still works.`
    : `Board model loaded: ${name}`);
  emitSim('state', getSimState());
}

export function setSimModelError(msg) {
  const next = msg || null;
  if (state.modelError === next) return;
  state.modelError = next;
  if (next) pushLog(`Model preview error: ${next}`);
  emitSim('state', getSimState());
}

export function clearSimModel() {
  if (state.modelUrl && state.modelUrl.startsWith('blob:')) {
    try { URL.revokeObjectURL(state.modelUrl); } catch (_) { /* ignore */ }
  }
  modelFile = null;
  modelBuffer = null;
  state.modelUrl = null;
  state.modelName = null;
  state.modelKind = null;
  state.modelError = null;
  emitSim('state', getSimState());
}

/* ---- Called from eval'd Blockly code (runtime scope) ---- */

export function simConnect(port, kind) {
  if (state.ports[port] !== undefined) state.ports[port] = kind;
  pushLog(`Connected ${kind} → ${port}`);
  emitSim('state', getSimState());
}

export function simMotor(port, dir, speed) {
  if (!state.motors[port]) return;
  state.motors[port] = {
    dir: dir || 'stop',
    speed: Math.max(0, Math.min(255, Number(speed) || 0)),
  };
  pushLog(`Motor ${port}: ${dir} @ ${state.motors[port].speed}`);
  emitSim('state', getSimState());
}

export function simMotorStop(port) {
  if (port === 'all') {
    Object.keys(state.motors).forEach((p) => {
      state.motors[p] = { dir: 'stop', speed: 0 };
    });
    pushLog('All motors stopped');
  } else if (state.motors[port]) {
    state.motors[port] = { dir: 'stop', speed: 0 };
    pushLog(`Motor ${port} stopped`);
  }
  emitSim('state', getSimState());
}

export function simDrive(dir, speed) {
  const sp = Number(speed) || 0;
  if (dir === 'stop') {
    simMotorStop('all');
    return;
  }
  if (dir === 'forward') {
    simMotor('M1', 'CW', sp); simMotor('M2', 'CW', sp);
  } else if (dir === 'backward') {
    simMotor('M1', 'CCW', sp); simMotor('M2', 'CCW', sp);
  } else if (dir === 'left') {
    simMotor('M1', 'CCW', sp); simMotor('M2', 'CW', sp);
  } else if (dir === 'right') {
    simMotor('M1', 'CW', sp); simMotor('M2', 'CCW', sp);
  }
}

export function simServo(port, angle) {
  state.servos[port] = Math.max(0, Math.min(180, Number(angle) || 0));
  if (state.ports[port] === undefined || state.ports[port] === null) {
    state.ports[port] = 'SERVO';
  }
  pushLog(`Servo ${port} → ${state.servos[port]}°`);
  emitSim('state', getSimState());
}

export function simServoDelta(port, delta) {
  const cur = state.servos[port] ?? 90;
  simServo(port, cur + (Number(delta) || 0));
}

export function simBuzzer(on) {
  state.buzzer = !!on;
  pushLog(on ? 'Buzzer ON' : 'Buzzer OFF');
  emitSim('state', getSimState());
}

export function simMatrixPixel(row, col, r, g, b) {
  const rr = Math.max(0, Math.min(5, Math.floor(Number(row) || 0)));
  const cc = Math.max(0, Math.min(7, Math.floor(Number(col) || 0)));
  state.matrix[rr][cc] = {
    r: Math.max(0, Math.min(255, Number(r) || 0)),
    g: Math.max(0, Math.min(255, Number(g) || 0)),
    b: Math.max(0, Math.min(255, Number(b) || 0)),
    on: true,
  };
  emitSim('state', getSimState());
}

export function simMatrixFill(r, g, b) {
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 8; col++) {
      state.matrix[row][col] = {
        r: Math.max(0, Math.min(255, Number(r) || 0)),
        g: Math.max(0, Math.min(255, Number(g) || 0)),
        b: Math.max(0, Math.min(255, Number(b) || 0)),
        on: true,
      };
    }
  }
  pushLog('Matrix filled');
  emitSim('state', getSimState());
}

export function simMatrixClear() {
  state.matrix = emptyMatrix();
  pushLog('Matrix cleared');
  emitSim('state', getSimState());
}

export function simMatrixBrightness(level) {
  state.matrixBrightness = Math.max(0, Math.min(100, Number(level) || 0));
  emitSim('state', getSimState());
}

export function simMatrixRow(row, r, g, b) {
  const rr = Math.max(0, Math.min(5, Math.floor(Number(row) || 0)));
  for (let col = 0; col < 8; col++) {
    state.matrix[rr][col] = {
      r: Math.max(0, Math.min(255, Number(r) || 0)),
      g: Math.max(0, Math.min(255, Number(g) || 0)),
      b: Math.max(0, Math.min(255, Number(b) || 0)),
      on: true,
    };
  }
  emitSim('state', getSimState());
}

export function simLed(pin, on, colour) {
  state.leds[String(pin)] = { on: !!on, colour: colour || '#22c55e' };
  pushLog(`LED pin ${pin} ${on ? 'ON' : 'OFF'}`);
  emitSim('state', getSimState());
}

export function simDisplay(text) {
  state.displayText = String(text ?? '');
  pushLog(`Display: ${state.displayText}`);
  emitSim('state', getSimState());
}

export function simButton(side, pressed) {
  if (side === 'left' || side === 'right') state.buttons[side] = !!pressed;
  emitSim('state', getSimState());
}

/* =========================================================================
   Arduino pin model — mirrors the Arduino core API one call per block.
   ========================================================================= */

function pinKey(pin) {
  return String(pin ?? '').trim().toUpperCase();
}

function pinSlot(pin) {
  const key = pinKey(pin);
  if (!state.pins[key]) {
    state.pins[key] = { mode: 'INPUT', digital: 0, analog: 0, pwm: false };
  }
  return state.pins[key];
}

export function simPinMode(pin, mode) {
  const slot = pinSlot(pin);
  slot.mode = mode === 'OUTPUT' ? 'OUTPUT' : mode === 'INPUT_PULLUP' ? 'INPUT_PULLUP' : 'INPUT';
  if (slot.mode === 'INPUT_PULLUP') slot.digital = 1;
  pushLog(`pinMode(${pinKey(pin)}, ${slot.mode})`);
  emitSim('state', getSimState());
}

export function simDigitalWrite(pin, value) {
  const slot = pinSlot(pin);
  /* Arduino lets you digitalWrite an un-configured pin; the sketch just does
     nothing visible. Mirror that rather than silently promoting to OUTPUT. */
  const high = value === 'HIGH' || value === true || Number(value) === 1;
  slot.digital = high ? 1 : 0;
  slot.analog = high ? 255 : 0;
  slot.pwm = false;
  pushLog(`digitalWrite(${pinKey(pin)}, ${high ? 'HIGH' : 'LOW'})`);
  emitSim('state', getSimState());
}

export function simAnalogWrite(pin, value) {
  const slot = pinSlot(pin);
  const duty = Math.max(0, Math.min(255, Math.round(Number(value) || 0)));
  slot.analog = duty;
  slot.digital = duty > 127 ? 1 : 0;
  slot.pwm = true;
  pushLog(`analogWrite(${pinKey(pin)}, ${duty})`);
  emitSim('state', getSimState());
}

/** Reads back what the sketch last drove; input pins float at their last state. */
export function simDigitalRead(pin) {
  return pinSlot(pin).digital ? 1 : 0;
}

export function simAnalogRead(pin) {
  const slot = pinSlot(pin);
  return slot.pwm || slot.mode === 'OUTPUT'
    ? Math.round((slot.analog / 255) * 1023)
    : Math.round(slot.analog * 4);
}

/** Interactive inputs from the live circuit UI (buttons, sensors, sliders). */
export function simSetPinInput(pin, values = {}) {
  const slot = pinSlot(pin);
  if (typeof values.digital === 'number') {
    slot.digital = values.digital ? 1 : 0;
    if (!slot.pwm) slot.analog = slot.digital ? 255 : 0;
  }
  if (typeof values.analog === 'number') {
    const a = Math.max(0, Math.min(1023, Number(values.analog) || 0));
    slot.analog = a / 4; // store 0–255 scale used by write path
    slot.digital = a > 511 ? 1 : 0;
    slot.pwm = false;
  }
  emitSim('state', getSimState());
}

export function simSetUltrasonicCm(cm) {
  state.ultrasonicCm = Math.max(1, Math.min(400, Number(cm) || 30));
  emitSim('state', getSimState());
}

export function simUltrasonicCm() {
  return state.ultrasonicCm ?? 30;
}

export function simSerialBegin(baud) {
  state.serial = { open: true, baud: Number(baud) || 9600, lines: state.serial.lines };
  pushLog(`Serial.begin(${state.serial.baud})`);
  emitSim('state', getSimState());
}

export function simSerialPrint(text, newline) {
  const value = String(text ?? '');
  const lines = state.serial.lines.slice();
  if (!lines.length || lines[lines.length - 1].done) {
    lines.push({ text: value, done: !!newline });
  } else {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] = { text: last.text + value, done: !!newline };
  }
  state.serial = { ...state.serial, lines: lines.slice(-200) };
  emitSim('state', getSimState());
}

export function simTone(pin, freq) {
  state.tone = { pin: pinKey(pin), freq: Math.max(0, Math.round(Number(freq) || 0)) };
  state.buzzer = true;
  emitSim('state', getSimState());
}

export function simNoTone() {
  state.tone = null;
  state.buzzer = false;
  emitSim('state', getSimState());
}
