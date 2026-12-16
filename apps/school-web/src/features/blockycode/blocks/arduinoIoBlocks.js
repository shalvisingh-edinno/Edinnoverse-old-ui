/* Arduino Input/Sensors + Output blocks — Edukit-style setup/read pairs.
   Dual path: javascriptGenerator drives the live simulator; ARDUINO_IO_GEN
   emits sketch fragments that merge into generateArduinoSketch(). */
import * as Blockly from 'blockly';
import { javascriptGenerator } from 'blockly/javascript';

const SC = '#5CB1D6'; /* Sensors */
const AC = '#FF8C1A'; /* Actuators / Output */
const DC = '#9966FF'; /* Displays */

const DIGITAL_PINS = [
  ['D0', '0'], ['D1', '1'], ['D2', '2'], ['D3', '3'], ['D4', '4'], ['D5', '5'],
  ['D6', '6'], ['D7', '7'], ['D8', '8'], ['D9', '9'], ['D10', '10'], ['D11', '11'],
  ['D12', '12'], ['D13', '13'],
];
const ANALOG_PINS = [
  ['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5'],
];
const PWM_PINS = [
  ['D3', '3'], ['D5', '5'], ['D6', '6'], ['D9', '9'], ['D10', '10'], ['D11', '11'],
];
const ALL_PINS = [...DIGITAL_PINS, ...ANALOG_PINS];

let _registered = false;

function pin(b, name = 'PIN') {
  return b.getFieldValue(name) || '13';
}

function num(b, name, fallback = '0') {
  const target = b.getInputTargetBlock(name);
  if (!target) return fallback;
  if (target.type === 'math_number' || target.type === 'arduino_number') {
    return String(target.getFieldValue('NUM') ?? fallback);
  }
  /* Defer to ARDUINO_IO_GEN / shared gen via placeholder — callers that need
     nested values should use valueToArduino from arduinoBlocks; for local
     C++ templates we prefer field/shadow numbers. */
  return fallback;
}

const L298N_DEFAULT_PINS = { A: { en: '9', in1: '5', in2: '6' }, B: { en: '10', in1: '7', in2: '8' } };

/** Pins of the matching "attach L298N Motor A/B" block, falling back to the classic wiring. */
function l298nPins(b, motor) {
  const isB = motor === 'B';
  const setup = b.workspace
    ?.getAllBlocks(false)
    .find((blk) => blk.type === (isB ? 'arduino_setup_l298n_b' : 'arduino_setup_l298n_a') && blk.isEnabled());
  if (!setup) return L298N_DEFAULT_PINS[isB ? 'B' : 'A'];
  return isB
    ? { en: pin(setup, 'ENB'), in1: pin(setup, 'IN3'), in2: pin(setup, 'IN4') }
    : { en: pin(setup, 'ENA'), in1: pin(setup, 'IN1'), in2: pin(setup, 'IN2') };
}

function l298nStop({ en, in1, in2 }) {
  return `digitalWrite(${in1}, LOW);\ndigitalWrite(${in2}, LOW);\nanalogWrite(${en}, 0);\n`;
}

function valueJs(b, name, fallback = '0') {
  return javascriptGenerator.valueToCode(b, name, javascriptGenerator.ORDER_NONE) || fallback;
}

function logStmt(msg) {
  return 'logToConsole(' + JSON.stringify('Arduino → ' + msg) + ');\n';
}

function stmt(prevNext = true) {
  return prevNext
    ? { previousStatement: null, nextStatement: null }
    : {};
}

/** C++ fragments keyed by block type — merged into ARDUINO_GEN. */
export const ARDUINO_IO_GEN = {
  /* ---- Basic I/O (labels match Edukit wording; same as core digital/analog) ---- */
  arduino_set_digital(b) {
    return `digitalWrite(${pin(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_set_pwm(b) {
    return `analogWrite(${pin(b)}, ${num(b, 'VALUE', '128')});\n`;
  },

  /* ---- Sensors: read (setup is auto-injected in collectIoPreamble) ---- */
  arduino_setup_ir(b) {
    return `pinMode(${pin(b)}, INPUT);\n`;
  },
  arduino_read_ir(b) {
    const level = b.getFieldValue('STATE') || 'LOW';
    return [`(digitalRead(${pin(b)}) == ${level})`, 0];
  },
  arduino_setup_ldr(b) {
    return `/* LDR on ${pin(b)} */\n`;
  },
  arduino_read_ldr(b) {
    return [`analogRead(${pin(b)})`, 0];
  },
  arduino_setup_ultrasonic(b) {
    return `pinMode(${pin(b, 'TRIG')}, OUTPUT);\npinMode(${pin(b, 'ECHO')}, INPUT);\n`;
  },
  arduino_read_ultrasonic(b) {
    const trig = pin(b, 'TRIG');
    const echo = pin(b, 'ECHO');
    const unit = b.getFieldValue('UNIT') || 'CM';
    const scale = unit === 'INCH' ? '0.0133' : '0.034';
    return [
      `({\n  digitalWrite(${trig}, LOW); delayMicroseconds(2);\n` +
      `  digitalWrite(${trig}, HIGH); delayMicroseconds(10);\n` +
      `  digitalWrite(${trig}, LOW);\n` +
      `  pulseIn(${echo}, HIGH) * ${scale} / 2;\n})`,
      0,
    ];
  },
  arduino_setup_soil(b) {
    return `/* Soil moisture on ${pin(b)} */\n`;
  },
  arduino_read_soil(b) {
    return [`analogRead(${pin(b)})`, 0];
  },
  arduino_setup_dht11(b) {
    return `_dht.begin();\n`;
  },
  arduino_read_dht_temp(b) {
    return ['_dht.readTemperature()', 0];
  },
  arduino_read_dht_humidity(b) {
    return ['_dht.readHumidity()', 0];
  },
  arduino_setup_sound(b) {
    return `/* Sound sensor on ${pin(b)} */\n`;
  },
  arduino_read_sound(b) {
    return [`analogRead(${pin(b)})`, 0];
  },
  arduino_setup_pir(b) {
    return `pinMode(${pin(b)}, INPUT);\n`;
  },
  arduino_read_pir(b) {
    const level = b.getFieldValue('STATE') || 'HIGH';
    return [`(digitalRead(${pin(b)}) == ${level})`, 0];
  },
  arduino_setup_touch(b) {
    return `pinMode(${pin(b)}, INPUT);\n`;
  },
  arduino_read_touch(b) {
    const level = b.getFieldValue('STATE') || 'HIGH';
    return [`(digitalRead(${pin(b)}) == ${level})`, 0];
  },
  arduino_setup_mq2(b) {
    return `/* MQ-2 on ${pin(b)} */\n`;
  },
  arduino_read_mq2(b) {
    return [`analogRead(${pin(b)})`, 0];
  },
  arduino_setup_flame(b) {
    return `/* Flame sensor on ${pin(b)} */\n`;
  },
  arduino_read_flame(b) {
    return [`analogRead(${pin(b)})`, 0];
  },
  arduino_setup_rain(b) {
    return `/* Rain sensor on ${pin(b)} */\n`;
  },
  arduino_read_rain(b) {
    return [`analogRead(${pin(b)})`, 0];
  },

  /* Digital “is HIGH/LOW” helpers for flame/rain/sound modules with DO pin */
  arduino_digital_sensor_is(b) {
    const level = b.getFieldValue('STATE') || 'HIGH';
    return [`(digitalRead(${pin(b)}) == ${level})`, 0];
  },

  /* ---- LED ---- */
  arduino_setup_led(b) {
    return `pinMode(${pin(b)}, OUTPUT);\n`;
  },
  arduino_set_led(b) {
    return `digitalWrite(${pin(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_toggle_led(b) {
    const p = pin(b);
    return `digitalWrite(${p}, !digitalRead(${p}));\n`;
  },

  /* ---- Buzzer ---- */
  arduino_setup_buzzer(b) {
    return `pinMode(${pin(b)}, OUTPUT);\n`;
  },
  arduino_buzzer_state(b) {
    return `digitalWrite(${pin(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_buzzer_tone(b) {
    return `tone(${pin(b)}, ${num(b, 'FREQ', '440')}, ${num(b, 'MS', '200')});\n`;
  },

  /* ---- L293D ---- */
  arduino_setup_l293d(b) {
    const en = pin(b, 'EN');
    const in1 = pin(b, 'IN1');
    const in2 = pin(b, 'IN2');
    return `pinMode(${en}, OUTPUT);\npinMode(${in1}, OUTPUT);\npinMode(${in2}, OUTPUT);\n`;
  },
  arduino_l293d_dir(b) {
    const in1 = pin(b, 'IN1');
    const in2 = pin(b, 'IN2');
    const dir = b.getFieldValue('DIR');
    if (dir === 'FORWARD') return `digitalWrite(${in1}, HIGH);\ndigitalWrite(${in2}, LOW);\n`;
    if (dir === 'REVERSE') return `digitalWrite(${in1}, LOW);\ndigitalWrite(${in2}, HIGH);\n`;
    return `digitalWrite(${in1}, LOW);\ndigitalWrite(${in2}, LOW);\n`;
  },
  arduino_l293d_speed(b) {
    return `analogWrite(${pin(b, 'EN')}, ${num(b, 'SPEED', '150')});\n`;
  },
  arduino_l293d_stop(b) {
    return `digitalWrite(${pin(b, 'IN1')}, LOW);\ndigitalWrite(${pin(b, 'IN2')}, LOW);\nanalogWrite(${pin(b, 'EN')}, 0);\n`;
  },

  /* ---- L298N ---- */
  arduino_setup_l298n_a(b) {
    return `pinMode(${pin(b, 'ENA')}, OUTPUT);\npinMode(${pin(b, 'IN1')}, OUTPUT);\npinMode(${pin(b, 'IN2')}, OUTPUT);\n`;
  },
  arduino_setup_l298n_b(b) {
    return `pinMode(${pin(b, 'ENB')}, OUTPUT);\npinMode(${pin(b, 'IN3')}, OUTPUT);\npinMode(${pin(b, 'IN4')}, OUTPUT);\n`;
  },
  arduino_l298n_dir(b) {
    const { in1, in2 } = l298nPins(b, b.getFieldValue('MOTOR'));
    const dir = b.getFieldValue('DIR');
    if (dir === 'FORWARD') return `digitalWrite(${in1}, HIGH);\ndigitalWrite(${in2}, LOW);\n`;
    if (dir === 'REVERSE') return `digitalWrite(${in1}, LOW);\ndigitalWrite(${in2}, HIGH);\n`;
    return `digitalWrite(${in1}, LOW);\ndigitalWrite(${in2}, LOW);\n`;
  },
  arduino_l298n_speed(b) {
    const { en } = l298nPins(b, b.getFieldValue('MOTOR'));
    return `analogWrite(${en}, ${num(b, 'SPEED', '150')});\n`;
  },
  arduino_l298n_stop(b) {
    const motor = b.getFieldValue('MOTOR');
    if (motor === 'ALL') return l298nStop(l298nPins(b, 'A')) + l298nStop(l298nPins(b, 'B'));
    return l298nStop(l298nPins(b, motor));
  },

  /* ---- Servo ---- */
  arduino_setup_servo(b) {
    const p = pin(b);
    const model = b.getFieldValue('MODEL') || 'SG90';
    return `/* ${model} */\n_servo${p}.attach(${p});\n`;
  },
  arduino_servo_move(b) {
    const p = pin(b);
    const angle = num(b, 'ANGLE', '90');
    const speed = num(b, 'SPEED', '0');
    // SPEED 0 = direct write; >0 = stepped move (ms delay per degree)
    if (Number(speed) > 0) {
      return `{\n  int _t=${angle}; int _c=_servo${p}.read();\n` +
        `  int _s=_c<_t?1:-1;\n` +
        `  for(int _a=_c;_a!=_t;_a+=_s){ _servo${p}.write(_a); delay(${speed}); }\n` +
        `  _servo${p}.write(_t);\n}\n`;
    }
    return `_servo${p}.write(${angle});\n`;
  },
  arduino_servo_increase(b) {
    const p = pin(b);
    return `_servo${p}.write(constrain(_servo${p}.read() + (${num(b, 'DELTA', '10')}), 0, 180));\n`;
  },
  arduino_servo_decrease(b) {
    const p = pin(b);
    return `_servo${p}.write(constrain(_servo${p}.read() - (${num(b, 'DELTA', '10')}), 0, 180));\n`;
  },

  /* ---- LCD ---- */
  arduino_setup_lcd(b) {
    const mode = b.getFieldValue('MODE') || 'I2C';
    if (mode === 'I2C') {
      return `/* LCD I2C SDA=${pin(b, 'SDA')} SCL=${pin(b, 'SCL')} */\n_lcd.init();\n_lcd.backlight();\n`;
    }
    return `/* LCD parallel RS=${pin(b, 'RS')} E=${pin(b, 'E')} D4=${pin(b, 'D4')} D5=${pin(b, 'D5')} D6=${pin(b, 'D6')} D7=${pin(b, 'D7')} */\n_lcd.begin(16, 2);\n`;
  },
  arduino_lcd_clear_io() {
    return `_lcd.clear();\n`;
  },
  arduino_lcd_cursor(b) {
    return `_lcd.setCursor(${num(b, 'COL', '0')}, ${num(b, 'ROW', '0')});\n`;
  },
  arduino_lcd_print_io(b) {
    return `_lcd.print(/* TEXT */); /* attach a text/number block */\n`;
  },
  arduino_lcd_print_at(b) {
    return `_lcd.setCursor(${num(b, 'COL', '0')}, ${num(b, 'ROW', '0')});\n_lcd.print(/* TEXT */);\n`;
  },

  /* ---- OLED ---- */
  arduino_setup_oled(b) {
    const addr = b.getFieldValue('ADDR') || '0x3C';
    return `/* OLED SDA=${pin(b, 'SDA')} SCL=${pin(b, 'SCL')} */\nif(!_oled.begin(SSD1306_SWITCHCAPVCC, ${addr})) { /* OLED fail */ }\n_oled.clearDisplay();\n_oled.setTextSize(1);\n_oled.setTextColor(SSD1306_WHITE);\n`;
  },
  arduino_oled_clear_io() {
    return `_oled.clearDisplay();\n`;
  },
  arduino_oled_cursor(b) {
    return `_oled.setCursor(${num(b, 'X', '0')}, ${num(b, 'Y', '0')});\n`;
  },
  arduino_oled_print_io() {
    return `_oled.print(/* TEXT */);\n`;
  },
  arduino_oled_show() {
    return `_oled.display();\n`;
  },

  /* ---- 8×8 Matrix ---- */
  arduino_setup_matrix(b) {
    return `/* Matrix DIN=${pin(b, 'DIN')} CLK=${pin(b, 'CLK')} CS=${pin(b, 'CS')} */\n_matrix.shutdown(0, false);\n_matrix.setIntensity(0, 8);\n_matrix.clearDisplay(0);\n`;
  },
  arduino_matrix_clear() {
    return `_matrix.clearDisplay(0);\n`;
  },
  arduino_matrix_set_led(b) {
    return `_matrix.setLed(0, ${num(b, 'ROW', '0')}, ${num(b, 'COL', '0')}, ${b.getFieldValue('STATE') === 'ON'});\n`;
  },
  arduino_matrix_pattern() {
    return `/* Display 8×8 pattern — set LEDs in a loop */\n`;
  },
  arduino_matrix_char(b) {
    const ch = (b.getFieldValue('CHAR') || 'A').charAt(0);
    return `_matrix.setChar(0, '${ch}');\n`;
  },

  /* ---- 7-segment single ---- */
  arduino_setup_7seg(b) {
    return `/* 7-segment ${b.getFieldValue('TYPE') || 'CC'} — configure segment pins in sketch */\n`;
  },
  arduino_7seg_digit(b) {
    return `/* display digit ${num(b, 'DIGIT', '0')} */\n`;
  },
  arduino_7seg_dp(b) {
    return `/* decimal point ${b.getFieldValue('STATE')} */\n`;
  },
  arduino_7seg_clear() {
    return `/* clear 7-segment */\n`;
  },

  /* ---- 4-digit 7-segment ---- */
  arduino_setup_4digit(b) {
    return `/* 4-digit 7-segment ${b.getFieldValue('TYPE') || 'CC'} */\n`;
  },
  arduino_4digit_number(b) {
    return `/* display number ${num(b, 'VALUE', '0')} */\n`;
  },
  arduino_4digit_digit(b) {
    return `/* digit ${num(b, 'DIGIT', '0')} at position ${num(b, 'POS', '1')} */\n`;
  },
  arduino_4digit_dp(b) {
    return `/* DP at ${num(b, 'POS', '1')} ${b.getFieldValue('STATE')} */\n`;
  },
  arduino_4digit_clear() {
    return `/* clear 4-digit display */\n`;
  },
};

/** Fix LCD/OLED print generators to use real value inputs via runtime merge. */
export function patchArduinoIoValueGens(valueToArduino) {
  ARDUINO_IO_GEN.arduino_set_pwm = (b) => `analogWrite(${pin(b)}, ${valueToArduino(b, 'VALUE')});\n`;
  ARDUINO_IO_GEN.arduino_buzzer_tone = (b) =>
    `tone(${pin(b)}, ${valueToArduino(b, 'FREQ')}, ${valueToArduino(b, 'MS')});\n`;
  ARDUINO_IO_GEN.arduino_l293d_speed = (b) =>
    `analogWrite(${pin(b, 'EN')}, ${valueToArduino(b, 'SPEED')});\n`;
  ARDUINO_IO_GEN.arduino_l298n_speed = (b) => {
    const { en } = l298nPins(b, b.getFieldValue('MOTOR'));
    return `analogWrite(${en}, ${valueToArduino(b, 'SPEED')});\n`;
  };
  ARDUINO_IO_GEN.arduino_servo_move = (b) => {
    const p = pin(b);
    const angle = valueToArduino(b, 'ANGLE');
    const speedRaw = valueToArduino(b, 'SPEED');
    return (
      `{\n  int _spd = ${speedRaw};\n  int _t = ${angle}; int _c = _servo${p}.read();\n` +
      `  if (_spd <= 0) { _servo${p}.write(_t); }\n` +
      `  else {\n    int _s = _c < _t ? 1 : -1;\n` +
      `    for (int _a = _c; _a != _t; _a += _s) { _servo${p}.write(_a); delay(_spd); }\n` +
      `    _servo${p}.write(_t);\n  }\n}\n`
    );
  };
  ARDUINO_IO_GEN.arduino_servo_increase = (b) => {
    const p = pin(b);
    return `_servo${p}.write(constrain(_servo${p}.read() + (${valueToArduino(b, 'DELTA')}), 0, 180));\n`;
  };
  ARDUINO_IO_GEN.arduino_servo_decrease = (b) => {
    const p = pin(b);
    return `_servo${p}.write(constrain(_servo${p}.read() - (${valueToArduino(b, 'DELTA')}), 0, 180));\n`;
  };
  ARDUINO_IO_GEN.arduino_lcd_cursor = (b) =>
    `_lcd.setCursor(${valueToArduino(b, 'COL')}, ${valueToArduino(b, 'ROW')});\n`;
  ARDUINO_IO_GEN.arduino_lcd_print_io = (b) =>
    `_lcd.print(${valueToArduino(b, 'TEXT')});\n`;
  ARDUINO_IO_GEN.arduino_lcd_print_at = (b) =>
    `_lcd.setCursor(${valueToArduino(b, 'COL')}, ${valueToArduino(b, 'ROW')});\n_lcd.print(${valueToArduino(b, 'TEXT')});\n`;
  ARDUINO_IO_GEN.arduino_oled_cursor = (b) =>
    `_oled.setCursor(${valueToArduino(b, 'X')}, ${valueToArduino(b, 'Y')});\n`;
  ARDUINO_IO_GEN.arduino_oled_print_io = (b) =>
    `_oled.print(${valueToArduino(b, 'TEXT')});\n`;
  ARDUINO_IO_GEN.arduino_matrix_set_led = (b) =>
    `_matrix.setLed(0, ${valueToArduino(b, 'ROW')}, ${valueToArduino(b, 'COL')}, ${b.getFieldValue('STATE') === 'ON'});\n`;
  ARDUINO_IO_GEN.arduino_7seg_digit = (b) =>
    `/* display digit ${valueToArduino(b, 'DIGIT')} */\n`;
  ARDUINO_IO_GEN.arduino_4digit_number = (b) =>
    `/* display number ${valueToArduino(b, 'VALUE')} */\n`;
  ARDUINO_IO_GEN.arduino_4digit_digit = (b) =>
    `/* digit ${valueToArduino(b, 'DIGIT')} at ${valueToArduino(b, 'POS')} */\n`;
  ARDUINO_IO_GEN.arduino_4digit_dp = (b) =>
    `/* DP at ${valueToArduino(b, 'POS')} ${b.getFieldValue('STATE')} */\n`;
}

/** Collect #includes / globals needed by setup blocks present in the workspace. */
export function collectIoPreamble(workspace) {
  if (!workspace) return { includes: '', globals: '', setupExtra: '' };
  const types = new Set(workspace.getAllBlocks(false).map((b) => b.type));
  let includes = '';
  let globals = '';
  let setupExtra = '';

  const inputPins = new Set();
  const outputPins = new Set();
  const ultrasonicPairs = [];

  workspace.getAllBlocks(false).forEach((b) => {
    const t = b.type;
    if (
      t === 'arduino_read_ir'
      ||       t === 'arduino_read_pir'
      || t === 'arduino_read_touch'
      || t === 'arduino_digital_read_pin'
      || t === 'arduino_digital_sensor_is'
      || t === 'arduino_setup_ir'
      || t === 'arduino_setup_pir'
      || t === 'arduino_setup_touch'
    ) {
      inputPins.add(pin(b));
    }
    if (
      t === 'arduino_set_led'
      || t === 'arduino_toggle_led'
      || t === 'arduino_set_digital'
      || t === 'arduino_buzzer_state'
      || t === 'arduino_buzzer_tone'
      || t === 'arduino_setup_led'
      || t === 'arduino_setup_buzzer'
    ) {
      outputPins.add(pin(b));
    }
    if (t === 'arduino_read_ultrasonic' || t === 'arduino_setup_ultrasonic' || t === 'arduino_ultrasonic_is') {
      ultrasonicPairs.push([pin(b, 'TRIG'), pin(b, 'ECHO')]);
    }
    if (
      t === 'arduino_temp_is'
      || t === 'arduino_humidity_is'
      || t === 'arduino_read_dht_temp'
      || t === 'arduino_read_dht_humidity'
    ) {
      const p = b.getFieldValue?.('PIN');
      if (p) inputPins.add(p);
    }
  });

  inputPins.forEach((p) => { setupExtra += `  pinMode(${p}, INPUT);\n`; });
  outputPins.forEach((p) => { setupExtra += `  pinMode(${p}, OUTPUT);\n`; });
  ultrasonicPairs.forEach(([trig, echo]) => {
    setupExtra += `  pinMode(${trig}, OUTPUT);\n  pinMode(${echo}, INPUT);\n`;
  });

  const dhtPins = [];
  workspace.getAllBlocks(false).forEach((b) => {
    if (
      b.type === 'arduino_setup_dht11'
      || b.type === 'arduino_read_dht_temp'
      || b.type === 'arduino_read_dht_humidity'
      || b.type === 'arduino_temp_is'
      || b.type === 'arduino_humidity_is'
    ) {
      const p = b.getFieldValue?.('PIN');
      if (p) dhtPins.push(p);
    }
  });
  if (dhtPins.length || types.has('arduino_read_dht_temp') || types.has('arduino_read_dht_humidity') || types.has('arduino_setup_dht11') || types.has('arduino_temp_is') || types.has('arduino_humidity_is')) {
    const p = dhtPins[0] || '2';
    includes += '#include <DHT.h>\n';
    globals += `#define DHTPIN ${p}\n#define DHTTYPE DHT11\nDHT _dht(DHTPIN, DHTTYPE);\n`;
    setupExtra += '  _dht.begin();\n';
  }

  const servoPins = new Set();
  workspace.getAllBlocks(false).forEach((b) => {
    if (
      b.type === 'arduino_setup_servo'
      || b.type === 'arduino_servo_move'
      || b.type === 'arduino_servo_increase'
      || b.type === 'arduino_servo_decrease'
    ) {
      servoPins.add(pin(b));
    }
  });
  if (servoPins.size) {
    if (!includes.includes('Servo.h')) includes += '#include <Servo.h>\n';
    servoPins.forEach((p) => { globals += `Servo _servo${p};\n`; });
  }

  if (types.has('arduino_setup_lcd') || types.has('arduino_lcd_print_io') || types.has('arduino_lcd_print_at') || types.has('arduino_lcd_clear_io') || types.has('arduino_lcd_cursor')) {
    includes += '#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\n';
    globals += 'LiquidCrystal_I2C _lcd(0x27, 16, 2);\n';
  }

  if (types.has('arduino_setup_oled') || types.has('arduino_oled_print_io') || types.has('arduino_oled_clear_io') || types.has('arduino_oled_cursor') || types.has('arduino_oled_show')) {
    includes += '#include <Wire.h>\n#include <Adafruit_GFX.h>\n#include <Adafruit_SSD1306.h>\n';
    globals += '#define OLED_WIDTH 128\n#define OLED_HEIGHT 64\nAdafruit_SSD1306 _oled(OLED_WIDTH, OLED_HEIGHT, &Wire, -1);\n';
  }

  if (types.has('arduino_setup_matrix') || types.has('arduino_matrix_clear') || types.has('arduino_matrix_set_led') || types.has('arduino_matrix_char')) {
    let din = '12';
    let clk = '11';
    let cs = '10';
    workspace.getAllBlocks(false).forEach((b) => {
      if (b.type === 'arduino_setup_matrix') {
        din = pin(b, 'DIN') || din;
        clk = pin(b, 'CLK') || clk;
        cs = pin(b, 'CS') || cs;
      }
    });
    includes += '#include <LedControl.h>\n';
    globals += `LedControl _matrix = LedControl(${din}, ${clk}, ${cs}, 1); // DIN, CLK, CS, devices\n`;
  }

  return { includes, globals, setupExtra };
}

export function registerArduinoIoBlocks() {
  if (_registered) return;
  _registered = true;

  const JS = javascriptGenerator;
  const def = (json) => Blockly.defineBlocksWithJsonArray([json]);
  const gen = (type, fn) => { JS.forBlock[type] = fn; };

  const wave = (amp = 400, base = 300) =>
    [`(Math.floor((Math.sin(performance.now()/900)+1)*${amp / 2}+${base}))`, JS.ORDER_ATOMIC];
  const flip = () => [`(Math.floor(performance.now()/800)%2===0)`, JS.ORDER_ATOMIC];

  /* ========== BASIC DIGITAL / PWM OUTPUT ========== */
  def({
    type: 'arduino_set_digital',
    message0: 'set digital pin %1 to %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'digitalWrite() — drive a digital pin HIGH or LOW.',
  });
  gen('arduino_set_digital', (b) =>
    'simDigitalWrite(' + JSON.stringify(pin(b)) + ', ' + JSON.stringify(b.getFieldValue('STATE')) + ');\n' +
    'simLed(' + JSON.stringify(pin(b)) + ', ' + (b.getFieldValue('STATE') === 'HIGH' ? 'true' : 'false') + ');\n');

  def({
    type: 'arduino_set_pwm',
    message0: 'set PWM pin %1 to %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PWM_PINS },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'analogWrite() — PWM duty 0–255.',
  });
  gen('arduino_set_pwm', (b) =>
    'simAnalogWrite(' + JSON.stringify(pin(b)) + ', ' + valueJs(b, 'VALUE', '128') + ');\n');

  /* Relabel existing digital/analog read flyout labels via dedicated types that
     keep the same generators — or reuse arduino_digital_read / analog_read.
     Spec asks for "Digital Read Pin [D2]" wording: redefine messages in place
     by adding thin wrappers. */
  def({
    type: 'arduino_digital_read_pin',
    message0: 'digital read pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    output: 'Number',
    colour: SC,
    tooltip: 'digitalRead() — 0 or 1 from a digital pin.',
  });
  gen('arduino_digital_read_pin', (b) => [
    'simDigitalRead(' + JSON.stringify(pin(b)) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);
  ARDUINO_IO_GEN.arduino_digital_read_pin = (b) => [`digitalRead(${pin(b)})`, 0];

  def({
    type: 'arduino_analog_read_pin',
    message0: 'analog read pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    output: 'Number',
    colour: SC,
    tooltip: 'analogRead() — 0–1023 from an analog pin.',
  });
  gen('arduino_analog_read_pin', (b) => [
    'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);
  ARDUINO_IO_GEN.arduino_analog_read_pin = (b) => [`analogRead(${pin(b)})`, 0];

  const COMPARE_OPS = [
    ['>', 'GT'],
    ['<', 'LT'],
    ['=', 'EQ'],
    ['≥', 'GTE'],
    ['≤', 'LTE'],
  ];

  function compareOpJs(op) {
    switch (op) {
      case 'LT': return '<';
      case 'EQ': return '===';
      case 'GTE': return '>=';
      case 'LTE': return '<=';
      default: return '>';
    }
  }

  function compareOpCpp(op) {
    switch (op) {
      case 'LT': return '<';
      case 'EQ': return '==';
      case 'GTE': return '>=';
      case 'LTE': return '<=';
      default: return '>';
    }
  }

  /** Boolean “sensor at pin OP value” — snaps into if diamonds. */
  function defAnalogIs(type, label, pinOptions, jsExpr, cppExpr) {
    def({
      type,
      message0: `${label} at pin %1 %2 %3`,
      args0: [
        { type: 'field_dropdown', name: 'PIN', options: pinOptions },
        { type: 'field_dropdown', name: 'OP', options: COMPARE_OPS },
        { type: 'field_number', name: 'VALUE', value: 500 },
      ],
      output: 'Boolean',
      inputsInline: true,
      colour: SC,
      tooltip: `True when ${label} reading matches the comparison. Drop into an if block.`,
    });
    gen(type, (b) => {
      const op = compareOpJs(b.getFieldValue('OP'));
      const thr = Number(b.getFieldValue('VALUE'));
      const expr = jsExpr(b);
      return [`(${expr} ${op} ${thr})`, JS.ORDER_RELATIONAL];
    });
    ARDUINO_IO_GEN[type] = (b) => {
      const op = compareOpCpp(b.getFieldValue('OP'));
      const thr = Number(b.getFieldValue('VALUE'));
      return [`(${cppExpr(b)} ${op} ${thr})`, 0];
    };
  }

  /* ========== IR — kid-friendly: snaps into if/then ========== */
  def({
    type: 'arduino_setup_ir',
    message0: 'attach IR sensor at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup. Configures the IR sensor pin as INPUT.',
  });
  gen('arduino_setup_ir', (b) =>
    'simPinMode(' + JSON.stringify(pin(b)) + ', "INPUT");\n' + logStmt(`IR attached pin ${pin(b)}`));

  def({
    type: 'arduino_read_ir',
    message0: 'IR sensor at pin %1 is %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    output: 'Boolean',
    inputsInline: true,
    colour: SC,
    tooltip: 'True when the IR sensor pin reads HIGH or LOW. Drop into an if block.',
  });
  gen('arduino_read_ir', (b) => {
    const wantHigh = b.getFieldValue('STATE') === 'HIGH';
    return [
      '(simDigitalRead(' + JSON.stringify(pin(b)) + ') === ' + (wantHigh ? '1' : '0') + ')',
      JS.ORDER_RELATIONAL,
    ];
  });

  /* ========== LDR ========== */
  def({
    type: 'arduino_setup_ldr',
    message0: 'attach LDR at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup. Remembers which analog pin the light sensor uses.',
  });
  gen('arduino_setup_ldr', (b) => logStmt(`LDR attached ${pin(b)}`));

  def({
    type: 'arduino_read_ldr',
    message0: 'read LDR at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    output: 'Number',
    colour: SC,
    tooltip: 'Light level 0–1023. Compare with Operators (e.g. > 500).',
  });
  gen('arduino_read_ldr', (b) => [
    'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);
  defAnalogIs(
    'arduino_ldr_is',
    'LDR',
    ANALOG_PINS,
    (b) => 'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    (b) => `analogRead(${pin(b)})`,
  );

  /* ========== Ultrasonic ========== */
  def({
    type: 'arduino_setup_ultrasonic',
    message0: 'attach ultrasonic sensor Trig %1 Echo %2',
    args0: [
      { type: 'field_dropdown', name: 'TRIG', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'ECHO', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup. Sets Trig as OUTPUT and Echo as INPUT.',
  });
  gen('arduino_setup_ultrasonic', (b) =>
    'simPinMode(' + JSON.stringify(pin(b, 'TRIG')) + ', "OUTPUT");\n' +
    'simPinMode(' + JSON.stringify(pin(b, 'ECHO')) + ', "INPUT");\n' +
    logStmt(`Ultrasonic attached Trig ${pin(b, 'TRIG')} Echo ${pin(b, 'ECHO')}`));

  def({
    type: 'arduino_read_ultrasonic',
    message0: 'read distance %1 Trig %2 Echo %3',
    args0: [
      { type: 'field_dropdown', name: 'UNIT', options: [['cm', 'CM'], ['inch', 'INCH']] },
      { type: 'field_dropdown', name: 'TRIG', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'ECHO', options: DIGITAL_PINS },
    ],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_read_ultrasonic', (b) => {
    const unit = b.getFieldValue('UNIT') === 'INCH' ? '/2.54' : '';
    return ['(distanceToCenter()' + unit + ')', JS.ORDER_FUNCTION_CALL];
  });
  def({
    type: 'arduino_ultrasonic_is',
    message0: 'distance %1 Trig %2 Echo %3 %4 %5',
    args0: [
      { type: 'field_dropdown', name: 'UNIT', options: [['cm', 'CM'], ['inch', 'INCH']] },
      { type: 'field_dropdown', name: 'TRIG', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'ECHO', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'OP', options: COMPARE_OPS },
      { type: 'field_number', name: 'VALUE', value: 20 },
    ],
    output: 'Boolean',
    inputsInline: true,
    colour: SC,
    tooltip: 'True when distance matches the comparison. Drop into an if block.',
  });
  gen('arduino_ultrasonic_is', (b) => {
    const unit = b.getFieldValue('UNIT') === 'INCH' ? '/2.54' : '';
    const op = compareOpJs(b.getFieldValue('OP'));
    const thr = Number(b.getFieldValue('VALUE'));
    return [`((distanceToCenter()${unit}) ${op} ${thr})`, JS.ORDER_RELATIONAL];
  });
  ARDUINO_IO_GEN.arduino_ultrasonic_is = (b) => {
    const trig = pin(b, 'TRIG');
    const echo = pin(b, 'ECHO');
    const unit = b.getFieldValue('UNIT') || 'CM';
    const scale = unit === 'INCH' ? '0.0133' : '0.034';
    const op = compareOpCpp(b.getFieldValue('OP'));
    const thr = Number(b.getFieldValue('VALUE'));
    return [
      `(({\n  digitalWrite(${trig}, LOW); delayMicroseconds(2);\n` +
      `  digitalWrite(${trig}, HIGH); delayMicroseconds(10);\n` +
      `  digitalWrite(${trig}, LOW);\n` +
      `  pulseIn(${echo}, HIGH) * ${scale} / 2;\n}) ${op} ${thr})`,
      0,
    ];
  };

  /* ========== Soil ========== */
  def({
    type: 'arduino_setup_soil',
    message0: 'attach soil moisture sensor at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup.',
  });
  gen('arduino_setup_soil', (b) => logStmt(`Soil moisture attached ${pin(b)}`));

  def({
    type: 'arduino_read_soil',
    message0: 'read soil moisture at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_read_soil', (b) => [
    'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);
  defAnalogIs(
    'arduino_soil_is',
    'soil moisture',
    ANALOG_PINS,
    (b) => 'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    (b) => `analogRead(${pin(b)})`,
  );

  /* ========== DHT11 ========== */
  def({
    type: 'arduino_setup_dht11',
    message0: 'attach DHT11 (temp/humidity) at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup. Starts the DHT11 library on this pin.',
  });
  gen('arduino_setup_dht11', (b) => logStmt(`DHT11 attached pin ${pin(b)}`));

  def({
    type: 'arduino_read_dht_temp',
    message0: 'read temperature °C at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_read_dht_temp', () => ['25', JS.ORDER_ATOMIC]);

  def({
    type: 'arduino_read_dht_humidity',
    message0: 'read humidity % at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_read_dht_humidity', () => ['50', JS.ORDER_ATOMIC]);
  defAnalogIs(
    'arduino_temp_is',
    'temperature °C',
    DIGITAL_PINS,
    () => '25',
    () => '_dht.readTemperature()',
  );
  defAnalogIs(
    'arduino_humidity_is',
    'humidity %',
    DIGITAL_PINS,
    () => '50',
    () => '_dht.readHumidity()',
  );

  /* ========== Sound (analog value) ========== */
  def({
    type: 'arduino_setup_sound',
    message0: 'attach sound sensor at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup.',
  });
  gen('arduino_setup_sound', (b) => logStmt(`Sound sensor attached ${pin(b)}`));

  def({
    type: 'arduino_read_sound',
    message0: 'read sound level at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_read_sound', (b) => [
    'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);
  defAnalogIs(
    'arduino_sound_is',
    'sound level',
    ANALOG_PINS,
    (b) => 'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
    (b) => `analogRead(${pin(b)})`,
  );

  /* ========== PIR ========== */
  def({
    type: 'arduino_setup_pir',
    message0: 'attach PIR motion sensor at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup. Configures the PIR pin as INPUT.',
  });
  gen('arduino_setup_pir', (b) =>
    'simPinMode(' + JSON.stringify(pin(b)) + ', "INPUT");\n' + logStmt(`PIR attached ${pin(b)}`));

  def({
    type: 'arduino_read_pir',
    message0: 'PIR sensor at pin %1 is %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    output: 'Boolean',
    inputsInline: true,
    colour: SC,
    tooltip: 'True when the PIR pin reads HIGH or LOW. Drop into an if block.',
  });
  gen('arduino_read_pir', (b) => {
    const wantHigh = b.getFieldValue('STATE') === 'HIGH';
    return [
      '(simDigitalRead(' + JSON.stringify(pin(b)) + ') === ' + (wantHigh ? '1' : '0') + ')',
      JS.ORDER_RELATIONAL,
    ];
  });

  /* ========== Capacitive touch (TTP223-style digital HIGH/LOW) ========== */
  def({
    type: 'arduino_setup_touch',
    message0: 'attach capacitive touch sensor at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: SC,
    tooltip: 'Put in Setup. Configures the touch module signal pin as INPUT.',
  });
  gen('arduino_setup_touch', (b) =>
    'simPinMode(' + JSON.stringify(pin(b)) + ', "INPUT");\n' + logStmt(`Capacitive touch attached ${pin(b)}`));

  def({
    type: 'arduino_read_touch',
    message0: 'capacitive touch at pin %1 is %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    output: 'Boolean',
    inputsInline: true,
    colour: SC,
    tooltip: 'True when the touch module reads HIGH or LOW. Most modules go HIGH when touched. Drop into an if block.',
  });
  gen('arduino_read_touch', (b) => {
    const wantHigh = b.getFieldValue('STATE') === 'HIGH';
    return [
      '(simDigitalRead(' + JSON.stringify(pin(b)) + ') === ' + (wantHigh ? '1' : '0') + ')',
      JS.ORDER_RELATIONAL,
    ];
  });

  /* Generic digital sensor condition (flame / rain / button modules with DO pin) */
  def({
    type: 'arduino_digital_sensor_is',
    message0: 'digital sensor at pin %1 is %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    output: 'Boolean',
    inputsInline: true,
    colour: SC,
    tooltip: 'For any digital sensor module. Use inside if/then.',
  });
  gen('arduino_digital_sensor_is', (b) => {
    const wantHigh = b.getFieldValue('STATE') === 'HIGH';
    return [
      '(simDigitalRead(' + JSON.stringify(pin(b)) + ') === ' + (wantHigh ? '1' : '0') + ')',
      JS.ORDER_RELATIONAL,
    ];
  });

  /* ========== MQ-2 / Flame / Rain (analog values for compare) ========== */
  [
    ['mq2', 'MQ-2 gas/smoke', 'gas/smoke'],
    ['flame', 'flame sensor', 'flame'],
    ['rain', 'rain sensor', 'rain'],
  ].forEach(([id, label, short]) => {
    def({
      type: `arduino_setup_${id}`,
      message0: `attach ${label} at pin %1`,
      args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
      ...stmt(),
      colour: SC,
      tooltip: 'Put in Setup.',
    });
    gen(`arduino_setup_${id}`, (b) => logStmt(`${label} attached ${pin(b)}`));

    def({
      type: `arduino_read_${id}`,
      message0: `read ${short} at pin %1`,
      args0: [{ type: 'field_dropdown', name: 'PIN', options: ANALOG_PINS }],
      output: 'Number',
      colour: SC,
    });
    gen(`arduino_read_${id}`, (b) => [
      'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
      JS.ORDER_FUNCTION_CALL,
    ]);
    defAnalogIs(
      `arduino_${id}_is`,
      short,
      ANALOG_PINS,
      (b) => 'simAnalogRead(' + JSON.stringify(pin(b)) + ')',
      (b) => `analogRead(${pin(b)})`,
    );
  });

  /* ========== LED ========== */
  def({
    type: 'arduino_setup_led',
    message0: 'attach LED at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: AC,
    tooltip: 'Put in Setup. Sets the LED pin as OUTPUT.',
  });
  gen('arduino_setup_led', (b) =>
    'simPinMode(' + JSON.stringify(pin(b)) + ', "OUTPUT");\n' + logStmt(`LED attached ${pin(b)}`));

  def({
    type: 'arduino_set_led',
    message0: 'set LED at pin %1 to %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'Turns an LED on (HIGH) or off (LOW). Pin mode is set automatically.',
  });
  gen('arduino_set_led', (b) =>
    'simDigitalWrite(' + JSON.stringify(pin(b)) + ', ' + JSON.stringify(b.getFieldValue('STATE')) + ');\n' +
    'simLed(' + JSON.stringify(pin(b)) + ', ' + (b.getFieldValue('STATE') === 'HIGH' ? 'true' : 'false') + ');\n');

  def({
    type: 'arduino_toggle_led',
    message0: 'toggle LED %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_toggle_led', (b) => {
    const p = JSON.stringify(pin(b));
    return '(function(){var __n=simDigitalRead(' + p + ')? "LOW":"HIGH";simDigitalWrite(' + p + ',__n);simLed(' + p + ',__n==="HIGH");})();\n';
  });

  /* ========== Buzzer ========== */
  def({
    type: 'arduino_setup_buzzer',
    message0: 'attach buzzer at pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS }],
    ...stmt(),
    colour: AC,
    tooltip: 'Put in Setup. Sets the buzzer pin as OUTPUT.',
  });
  gen('arduino_setup_buzzer', (b) =>
    'simPinMode(' + JSON.stringify(pin(b)) + ', "OUTPUT");\n' + logStmt(`Buzzer attached ${pin(b)}`));

  def({
    type: 'arduino_buzzer_state',
    message0: 'buzzer %1 %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'STATE', options: [['ON', 'HIGH'], ['OFF', 'LOW']] },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_buzzer_state', (b) => {
    const on = b.getFieldValue('STATE') === 'HIGH';
    return 'simDigitalWrite(' + JSON.stringify(pin(b)) + ', ' + JSON.stringify(b.getFieldValue('STATE')) + ');\n' +
      (on ? 'simTone(' + JSON.stringify(pin(b)) + ', 440);\n' : 'simNoTone();\n');
  });

  def({
    type: 'arduino_buzzer_tone',
    message0: 'play tone on %1 %2 Hz for %3 ms',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'input_value', name: 'FREQ', check: 'Number' },
      { type: 'input_value', name: 'MS', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_buzzer_tone', (b) => {
    const freq = valueJs(b, 'FREQ', '440');
    const ms = valueJs(b, 'MS', '200');
    return 'simTone(' + JSON.stringify(pin(b)) + ', ' + freq + ');\n' +
      'await sleep(' + ms + ');\nsimNoTone();\n';
  });

  /* ========== L293D ========== */
  def({
    type: 'arduino_setup_l293d',
    message0: 'attach L293D motor — EN %1 IN1 %2 IN2 %3',
    args0: [
      { type: 'field_dropdown', name: 'EN', options: PWM_PINS },
      { type: 'field_dropdown', name: 'IN1', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'IN2', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'Put in Setup. Sets EN/IN1/IN2 as OUTPUT.',
  });
  gen('arduino_setup_l293d', (b) =>
    'simPinMode(' + JSON.stringify(pin(b, 'EN')) + ', "OUTPUT");\n' +
    'simPinMode(' + JSON.stringify(pin(b, 'IN1')) + ', "OUTPUT");\n' +
    'simPinMode(' + JSON.stringify(pin(b, 'IN2')) + ', "OUTPUT");\n' +
    logStmt('L293D setup'));

  def({
    type: 'arduino_l293d_dir',
    message0: 'set L293D direction %1 IN1 %2 IN2 %3',
    args0: [
      { type: 'field_dropdown', name: 'DIR', options: [['Forward', 'FORWARD'], ['Reverse', 'REVERSE'], ['Stop', 'STOP']] },
      { type: 'field_dropdown', name: 'IN1', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'IN2', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_l293d_dir', (b) => {
    const dir = b.getFieldValue('DIR');
    const map = { FORWARD: 'CW', REVERSE: 'CCW', STOP: 'stop' };
    return 'simMotor("M1", ' + JSON.stringify(map[dir] || 'stop') + ', 150);\n';
  });

  def({
    type: 'arduino_l293d_speed',
    message0: 'set L293D speed EN %1 to %2',
    args0: [
      { type: 'field_dropdown', name: 'EN', options: PWM_PINS },
      { type: 'input_value', name: 'SPEED', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_l293d_speed', (b) =>
    'simAnalogWrite(' + JSON.stringify(pin(b, 'EN')) + ', ' + valueJs(b, 'SPEED', '150') + ');\n' +
    'simMotor("M1", "CW", ' + valueJs(b, 'SPEED', '150') + ');\n');

  def({
    type: 'arduino_l293d_stop',
    message0: 'stop L293D motor EN %1 IN1 %2 IN2 %3',
    args0: [
      { type: 'field_dropdown', name: 'EN', options: PWM_PINS },
      { type: 'field_dropdown', name: 'IN1', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'IN2', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_l293d_stop', () => 'simMotorStop("M1");\n');

  /* ========== L298N ========== */
  def({
    type: 'arduino_setup_l298n_a',
    message0: 'attach L298N Motor A — ENA %1 IN1 %2 IN2 %3',
    args0: [
      { type: 'field_dropdown', name: 'ENA', options: PWM_PINS },
      { type: 'field_dropdown', name: 'IN1', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'IN2', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_setup_l298n_a', () => logStmt('L298N Motor A attached'));

  def({
    type: 'arduino_setup_l298n_b',
    message0: 'attach L298N Motor B — ENB %1 IN3 %2 IN4 %3',
    args0: [
      { type: 'field_dropdown', name: 'ENB', options: PWM_PINS },
      { type: 'field_dropdown', name: 'IN3', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'IN4', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_setup_l298n_b', () => logStmt('L298N Motor B attached'));

  def({
    type: 'arduino_l298n_dir',
    message0: 'set L298N %1 direction %2',
    args0: [
      { type: 'field_dropdown', name: 'MOTOR', options: [['Motor A', 'A'], ['Motor B', 'B']] },
      { type: 'field_dropdown', name: 'DIR', options: [['Forward', 'FORWARD'], ['Reverse', 'REVERSE'], ['Stop', 'STOP']] },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'Uses pins from the matching Motor A / Motor B setup blocks.',
  });
  gen('arduino_l298n_dir', (b) => {
    const motor = b.getFieldValue('MOTOR') === 'B' ? 'M2' : 'M1';
    const dir = b.getFieldValue('DIR');
    const map = { FORWARD: 'CW', REVERSE: 'CCW', STOP: 'stop' };
    return 'simMotor(' + JSON.stringify(motor) + ', ' + JSON.stringify(map[dir] || 'stop') + ', 150);\n';
  });

  def({
    type: 'arduino_l298n_speed',
    message0: 'set L298N %1 speed %2',
    args0: [
      { type: 'field_dropdown', name: 'MOTOR', options: [['Motor A', 'A'], ['Motor B', 'B']] },
      { type: 'input_value', name: 'SPEED', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_l298n_speed', (b) => {
    const motor = b.getFieldValue('MOTOR') === 'B' ? 'M2' : 'M1';
    const sp = valueJs(b, 'SPEED', '150');
    return 'simMotor(' + JSON.stringify(motor) + ', "CW", ' + sp + ');\n';
  });

  def({
    type: 'arduino_l298n_stop',
    message0: 'stop L298N %1',
    args0: [
      { type: 'field_dropdown', name: 'MOTOR', options: [['Motor A', 'A'], ['Motor B', 'B'], ['Both', 'ALL']] },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_l298n_stop', (b) => {
    const m = b.getFieldValue('MOTOR');
    if (m === 'ALL') return 'simMotorStop("all");\n';
    return 'simMotorStop(' + JSON.stringify(m === 'B' ? 'M2' : 'M1') + ');\n';
  });
  /* ========== Servo ========== */
  def({
    type: 'arduino_setup_servo',
    message0: 'attach servo %1 at pin %2',
    args0: [
      {
        type: 'field_dropdown',
        name: 'MODEL',
        options: [
          ['SG90 (180°)', 'SG90'],
          ['MG90S (180° metal)', 'MG90S'],
          ['MG995 (180°)', 'MG995'],
          ['MG996R (180°)', 'MG996R'],
          ['Continuous 360°', 'CONTINUOUS'],
        ],
      },
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'Put in Setup. Attaches the servo library to this pin. SG90/MG90S/MG995 move 0–180°.',
  });
  gen('arduino_setup_servo', (b) =>
    'simServo("S' + pin(b) + '", 90);\n' + logStmt(`Servo ${b.getFieldValue('MODEL')} attached on ${pin(b)}`));

  def({
    type: 'arduino_servo_move',
    message0: 'move servo at pin %1 to %2 ° speed %3 ms/°',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'input_value', name: 'ANGLE', check: 'Number' },
      { type: 'input_value', name: 'SPEED', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
    tooltip: 'Angle 0–180 for SG90/MG90S/MG995. Speed 0 = instant; higher = slower smooth move (ms per degree). Continuous servos: 0=stop, 90=stop, <90 / >90 = spin.',
  });
  gen('arduino_servo_move', (b) =>
    'simServo("S' + pin(b) + '", ' + valueJs(b, 'ANGLE', '90') + ');\n');

  def({
    type: 'arduino_servo_increase',
    message0: 'increase servo at pin %1 by %2 °',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'input_value', name: 'DELTA', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_servo_increase', (b) =>
    'simServoDelta("S' + pin(b) + '", Number(' + valueJs(b, 'DELTA', '10') + '));\n');

  def({
    type: 'arduino_servo_decrease',
    message0: 'decrease servo at pin %1 by %2 °',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: DIGITAL_PINS },
      { type: 'input_value', name: 'DELTA', check: 'Number' },
    ],
    ...stmt(),
    colour: AC,
  });
  gen('arduino_servo_decrease', (b) =>
    'simServoDelta("S' + pin(b) + '", -Number(' + valueJs(b, 'DELTA', '10') + '));\n');

  /* ========== LCD ========== */
  def({
    type: 'arduino_setup_lcd',
    message0: 'attach 16×2 LCD %1 SDA %2 SCL %3 RS %4 E %5 D4 %6 D5 %7 D6 %8 D7 %9',
    args0: [
      { type: 'field_dropdown', name: 'MODE', options: [['I2C', 'I2C'], ['Parallel', 'PARALLEL']] },
      { type: 'field_dropdown', name: 'SDA', options: ANALOG_PINS },
      { type: 'field_dropdown', name: 'SCL', options: ANALOG_PINS },
      { type: 'field_dropdown', name: 'RS', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'E', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'D4', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'D5', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'D6', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'D7', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: DC,
    tooltip: 'Put in Setup. For I2C use SDA/SCL (Uno: A4/A5). For Parallel use RS, E, D4–D7.',
  });
  gen('arduino_setup_lcd', (b) =>
    'simDisplay("");\n' + logStmt(`LCD 16x2 ${b.getFieldValue('MODE')} attached`));

  def({
    type: 'arduino_lcd_clear_io',
    message0: 'clear LCD',
    ...stmt(),
    colour: DC,
  });
  gen('arduino_lcd_clear_io', () => 'simDisplay("");\n');

  def({
    type: 'arduino_lcd_cursor',
    message0: 'set LCD cursor row %1 column %2',
    args0: [
      { type: 'input_value', name: 'ROW', check: 'Number' },
      { type: 'input_value', name: 'COL', check: 'Number' },
    ],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_lcd_cursor', (b) =>
    logStmt('LCD cursor ' + valueJs(b, 'ROW', '0') + ',' + valueJs(b, 'COL', '0')));

  def({
    type: 'arduino_lcd_print_io',
    message0: 'print to LCD %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_lcd_print_io', (b) =>
    'simDisplay(String(' + valueJs(b, 'TEXT', '""') + '));\n');

  def({
    type: 'arduino_lcd_print_at',
    message0: 'print at row %1 col %2 %3',
    args0: [
      { type: 'input_value', name: 'ROW', check: 'Number' },
      { type: 'input_value', name: 'COL', check: 'Number' },
      { type: 'input_value', name: 'TEXT' },
    ],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_lcd_print_at', (b) =>
    'simDisplay(String(' + valueJs(b, 'TEXT', '""') + '));\n');

  /* ========== OLED ========== */
  def({
    type: 'arduino_setup_oled',
    message0: 'attach OLED SDA %1 SCL %2 address %3',
    args0: [
      { type: 'field_dropdown', name: 'SDA', options: ANALOG_PINS },
      { type: 'field_dropdown', name: 'SCL', options: ANALOG_PINS },
      {
        type: 'field_dropdown',
        name: 'ADDR',
        options: [['0x3C', '0x3C'], ['0x3D', '0x3D']],
      },
    ],
    ...stmt(),
    colour: DC,
    tooltip: 'Put in Setup. Uno I2C: SDA=A4, SCL=A5.',
  });
  gen('arduino_setup_oled', (b) =>
    logStmt(`OLED attached SDA ${pin(b, 'SDA')} SCL ${pin(b, 'SCL')} ${b.getFieldValue('ADDR')}`));

  def({
    type: 'arduino_oled_clear_io',
    message0: 'clear OLED',
    ...stmt(),
    colour: DC,
  });
  gen('arduino_oled_clear_io', () => 'simDisplay("");\n');

  def({
    type: 'arduino_oled_cursor',
    message0: 'set OLED text position X %1 Y %2',
    args0: [
      { type: 'input_value', name: 'X', check: 'Number' },
      { type: 'input_value', name: 'Y', check: 'Number' },
    ],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_oled_cursor', () => '');

  def({
    type: 'arduino_oled_print_io',
    message0: 'print to OLED %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_oled_print_io', (b) =>
    'simDisplay(String(' + valueJs(b, 'TEXT', '""') + '));\n');

  def({
    type: 'arduino_oled_show',
    message0: 'show / refresh OLED',
    ...stmt(),
    colour: DC,
  });
  gen('arduino_oled_show', () => logStmt('OLED display()'));

  /* ========== 8×8 Matrix ========== */
  def({
    type: 'arduino_setup_matrix',
    message0: 'attach 8×8 LED matrix DIN %1 CLK %2 CS %3',
    args0: [
      { type: 'field_dropdown', name: 'DIN', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'CLK', options: DIGITAL_PINS },
      { type: 'field_dropdown', name: 'CS', options: DIGITAL_PINS },
    ],
    ...stmt(),
    colour: DC,
    tooltip: 'Put in Setup. MAX7219: DIN, CLK, CS pins.',
  });
  gen('arduino_setup_matrix', (b) =>
    'simMatrixClear();\n' + logStmt(`8x8 matrix attached DIN ${pin(b, 'DIN')} CLK ${pin(b, 'CLK')} CS ${pin(b, 'CS')}`));

  def({
    type: 'arduino_matrix_clear',
    message0: 'clear matrix',
    ...stmt(),
    colour: DC,
  });
  gen('arduino_matrix_clear', () => 'simMatrixClear();\n');

  def({
    type: 'arduino_matrix_set_led',
    message0: 'set matrix LED row %1 col %2 %3',
    args0: [
      { type: 'input_value', name: 'ROW', check: 'Number' },
      { type: 'input_value', name: 'COL', check: 'Number' },
      { type: 'field_dropdown', name: 'STATE', options: [['ON', 'ON'], ['OFF', 'OFF']] },
    ],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_matrix_set_led', (b) => {
    const on = b.getFieldValue('STATE') === 'ON';
    return 'simMatrixPixel(' + valueJs(b, 'ROW', '0') + ', ' + valueJs(b, 'COL', '0') + ', ' +
      (on ? '255, 40, 40' : '0, 0, 0') + ');\n';
  });

  def({
    type: 'arduino_matrix_pattern',
    message0: 'display matrix pattern %1',
    args0: [{ type: 'field_dropdown', name: 'PATTERN', options: [['All on', 'ALL'], ['Cross', 'CROSS'], ['Border', 'BORDER']] }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_matrix_pattern', (b) => {
    const p = b.getFieldValue('PATTERN');
    if (p === 'ALL') return 'simMatrixFill(255, 40, 40);\n';
    return 'simMatrixClear();\n' + logStmt('matrix pattern ' + p);
  });

  def({
    type: 'arduino_matrix_char',
    message0: 'show character %1',
    args0: [{ type: 'field_input', name: 'CHAR', text: 'A' }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_matrix_char', (b) =>
    'simDisplay(' + JSON.stringify(b.getFieldValue('CHAR') || 'A') + ');\n');

  /* ========== Single 7-segment ========== */
  def({
    type: 'arduino_setup_7seg',
    message0: 'attach 7-segment %1',
    args0: [{
      type: 'field_dropdown',
      name: 'TYPE',
      options: [['Common Cathode', 'CC'], ['Common Anode', 'CA']],
    }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_setup_7seg', (b) => logStmt(`7-seg ${b.getFieldValue('TYPE')}`));

  def({
    type: 'arduino_7seg_digit',
    message0: 'display digit %1',
    args0: [{ type: 'input_value', name: 'DIGIT', check: 'Number' }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_7seg_digit', (b) =>
    'simDisplay(String(' + valueJs(b, 'DIGIT', '0') + '));\n');

  def({
    type: 'arduino_7seg_dp',
    message0: 'set decimal point %1',
    args0: [{ type: 'field_dropdown', name: 'STATE', options: [['ON', 'ON'], ['OFF', 'OFF']] }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_7seg_dp', (b) => logStmt('7-seg DP ' + b.getFieldValue('STATE')));

  def({
    type: 'arduino_7seg_clear',
    message0: 'clear 7-segment display',
    ...stmt(),
    colour: DC,
  });
  gen('arduino_7seg_clear', () => 'simDisplay("");\n');

  /* ========== 4-digit 7-segment ========== */
  def({
    type: 'arduino_setup_4digit',
    message0: 'attach 4-digit 7-segment %1',
    args0: [{
      type: 'field_dropdown',
      name: 'TYPE',
      options: [['Common Cathode', 'CC'], ['Common Anode', 'CA']],
    }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_setup_4digit', (b) => logStmt(`4-digit 7-seg ${b.getFieldValue('TYPE')}`));

  def({
    type: 'arduino_4digit_number',
    message0: 'display number %1',
    args0: [{ type: 'input_value', name: 'VALUE', check: 'Number' }],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_4digit_number', (b) =>
    'simDisplay(String(' + valueJs(b, 'VALUE', '0') + '));\n');

  def({
    type: 'arduino_4digit_digit',
    message0: 'display digit %1 at position %2',
    args0: [
      { type: 'input_value', name: 'DIGIT', check: 'Number' },
      { type: 'input_value', name: 'POS', check: 'Number' },
    ],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_4digit_digit', (b) =>
    'simDisplay(String(' + valueJs(b, 'DIGIT', '0') + '));\n');

  def({
    type: 'arduino_4digit_dp',
    message0: 'set decimal point at %1 %2',
    args0: [
      { type: 'input_value', name: 'POS', check: 'Number' },
      { type: 'field_dropdown', name: 'STATE', options: [['ON', 'ON'], ['OFF', 'OFF']] },
    ],
    ...stmt(),
    colour: DC,
  });
  gen('arduino_4digit_dp', (b) => logStmt('4-digit DP ' + b.getFieldValue('STATE')));

  def({
    type: 'arduino_4digit_clear',
    message0: 'clear 4-digit display',
    ...stmt(),
    colour: DC,
  });
  gen('arduino_4digit_clear', () => 'simDisplay("");\n');

  /* Silence unused helper warning in some bundlers */
  void wave;
  void flip;
  void ALL_PINS;
}
