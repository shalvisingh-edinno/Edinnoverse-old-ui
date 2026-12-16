/* Arduino block definitions + dual generators.
   - javascriptGenerator: safe stage no-ops / console hints (Arduino C++ cannot run in the browser).
   - generateArduinoSketch(): builds a copy-pasteable .ino sketch from setup/loop stacks. */
import * as Blockly from 'blockly';
import { javascriptGenerator } from 'blockly/javascript';
import {
  ARDUINO_IO_GEN, patchArduinoIoValueGens, collectIoPreamble, registerArduinoIoBlocks,
} from './arduinoIoBlocks.js';
import { ARDUINO_VAR_GEN, patchArduinoVarGens } from './arduinoVariables.js';

/* Re-export so callers that only import arduinoBlocks still get I/O registration. */
export { registerArduinoIoBlocks };

const COLOUR = '#00979D';
const PIN_OPTIONS = [
  ['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'],
  ['6', '6'], ['7', '7'], ['8', '8'], ['9', '9'], ['10', '10'], ['11', '11'],
  ['12', '12'], ['13 (LED)', '13'],
  ['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5'],
];

let _registered = false;

function indent(code, spaces = 2) {
  const pad = ' '.repeat(spaces);
  return String(code || '')
    .split('\n')
    .map((line) => (line ? pad + line : line))
    .join('\n');
}

/** Map Blockly value/statement blocks → Arduino C++ fragments. */
const ARDUINO_GEN = {
  math_number(b) {
    return [String(b.getFieldValue('NUM') ?? '0'), 0];
  },
  arduino_number(b) {
    return [String(b.getFieldValue('NUM') ?? '0'), 0];
  },
  math_arithmetic(b) {
    const ops = { ADD: '+', MINUS: '-', MULTIPLY: '*', DIVIDE: '/' };
    const op = ops[b.getFieldValue('OP')] || '+';
    const a = valueToArduino(b, 'A');
    const c = valueToArduino(b, 'B');
    return [`(${a} ${op} ${c})`, 0];
  },
  math_modulo(b) {
    return [`(${valueToArduino(b, 'DIVIDEND')} % ${valueToArduino(b, 'DIVISOR')})`, 0];
  },
  math_constrain(b) {
    return [
      `constrain(${valueToArduino(b, 'VALUE')}, ${valueToArduino(b, 'LOW')}, ${valueToArduino(b, 'HIGH')})`,
      0,
    ];
  },
  math_random_int(b) {
    const from = valueToArduino(b, 'FROM');
    const to = valueToArduino(b, 'TO');
    return [`random(${from}, (${to}) + 1)`, 0];
  },
  math_number_property(b) {
    const n = valueToArduino(b, 'NUMBER_TO_CHECK');
    const prop = b.getFieldValue('PROPERTY');
    switch (prop) {
      case 'EVEN': return [`((int)(${n}) % 2 == 0)`, 0];
      case 'ODD': return [`((int)(${n}) % 2 != 0)`, 0];
      case 'WHOLE': return [`((${n}) == (int)(${n}))`, 0];
      case 'POSITIVE': return [`((${n}) > 0)`, 0];
      case 'NEGATIVE': return [`((${n}) < 0)`, 0];
      case 'DIVISIBLE_BY': return [`((int)(${n}) % (int)(${valueToArduino(b, 'DIVISOR')}) == 0)`, 0];
      case 'PRIME': return [`/* isPrime */ (${n})`, 0];
      default: return [`((int)(${n}) % 2 == 0)`, 0];
    }
  },
  logic_boolean(b) {
    return [b.getFieldValue('BOOL') === 'TRUE' ? 'true' : 'false', 0];
  },
  logic_negate(b) {
    return [`!(${valueToArduino(b, 'BOOL')})`, 0];
  },
  logic_compare(b) {
    const ops = { EQ: '==', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' };
    const op = ops[b.getFieldValue('OP')] || '==';
    return [`(${valueToArduino(b, 'A')} ${op} ${valueToArduino(b, 'B')})`, 0];
  },
  logic_operation(b) {
    const op = b.getFieldValue('OP') === 'OR' ? '||' : '&&';
    return [`(${valueToArduino(b, 'A')} ${op} ${valueToArduino(b, 'B')})`, 0];
  },
  text(b) {
    return [JSON.stringify(b.getFieldValue('TEXT') || ''), 0];
  },
  variables_get(b) {
    const name = b.getField('VAR')?.getText?.() || 'var';
    return [sanitizeIdent(name), 0];
  },
  variables_set(b) {
    const name = sanitizeIdent(b.getField('VAR')?.getText?.() || 'var');
    return `${name} = ${valueToArduino(b, 'VALUE')};\n`;
  },
  math_change(b) {
    const name = sanitizeIdent(b.getField('VAR')?.getText?.() || 'var');
    return `${name} += ${valueToArduino(b, 'DELTA')};\n`;
  },
  controls_repeat_ext(b) {
    const times = valueToArduino(b, 'TIMES');
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `for (int _i = 0; _i < ${times}; _i++) {\n${indent(body)}}\n`;
  },
  controls_whileUntil(b) {
    const until = b.getFieldValue('MODE') === 'UNTIL';
    let cond = valueToArduino(b, 'BOOL');
    if (until) cond = `!(${cond})`;
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `while (${cond}) {\n${indent(body)}}\n`;
  },
  controls_if(b) {
    let code = '';
    let n = 0;
    do {
      const cond = valueToArduino(b, 'IF' + n) || 'false';
      const branch = statementsToArduino(b.getInputTargetBlock('DO' + n));
      code += (n === 0 ? 'if' : ' else if') + ` (${cond}) {\n${indent(branch)}}`;
      n += 1;
    } while (b.getInput('IF' + n));
    if (b.getInput('ELSE')) {
      const branch = statementsToArduino(b.getInputTargetBlock('ELSE'));
      code += ` else {\n${indent(branch)}}`;
    }
    return code + '\n';
  },
  controls_flow_statements(b) {
    return (b.getFieldValue('FLOW') === 'BREAK' ? 'break;\n' : 'continue;\n');
  },
  controls_for(b) {
    const name = sanitizeIdent(b.getField('VAR')?.getText?.() || 'i');
    const from = valueToArduino(b, 'FROM');
    const to = valueToArduino(b, 'TO');
    const by = valueToArduino(b, 'BY');
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `for (int ${name} = ${from}; ${name} <= ${to}; ${name} += ${by}) {\n${indent(body)}}\n`;
  },
  controls_repeat(b) {
    const times = b.getFieldValue('TIMES') || '10';
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `for (int _i = 0; _i < ${times}; _i++) {\n${indent(body)}}\n`;
  },
  math_single(b) {
    const fns = {
      ROOT: 'sqrt', ABS: 'abs', NEG: '-', LN: 'log', LOG10: 'log10', EXP: 'exp', POW10: 'pow10',
    };
    const op = b.getFieldValue('OP');
    const arg = valueToArduino(b, 'NUM');
    if (op === 'NEG') return [`(-${arg})`, 0];
    if (op === 'POW10') return [`pow(10, ${arg})`, 0];
    return [`${fns[op] || 'abs'}(${arg})`, 0];
  },
  arduino_hilo(b) {
    return [b.getFieldValue('LEVEL') || 'HIGH', 0];
  },
  arduino_millis() {
    return ['millis()', 0];
  },

  /* Scratch opcodes used by the shared Games-style Control / Operators palette. */
  control_repeat(b) {
    const times = valueToArduino(b, 'TIMES');
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `for (int _i = 0; _i < ${times}; _i++) {\n${indent(body)}}\n`;
  },
  control_forever(b) {
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `while (true) {\n${indent(body)}}\n`;
  },
  control_if(b) {
    const cond = valueToArduino(b, 'CONDITION') || 'false';
    const body = statementsToArduino(b.getInputTargetBlock('SUBSTACK'));
    return `if (${cond}) {\n${indent(body)}}\n`;
  },
  control_if_else(b) {
    const cond = valueToArduino(b, 'CONDITION') || 'false';
    const yes = statementsToArduino(b.getInputTargetBlock('SUBSTACK'));
    const no = statementsToArduino(b.getInputTargetBlock('SUBSTACK2'));
    return `if (${cond}) {\n${indent(yes)}} else {\n${indent(no)}}\n`;
  },
  control_repeat_until(b) {
    const cond = valueToArduino(b, 'CONDITION') || 'false';
    const body = statementsToArduino(b.getInputTargetBlock('DO'));
    return `while (!(${cond})) {\n${indent(body)}}\n`;
  },
  control_wait(b) {
    return `delay((int)((${valueToArduino(b, 'SECS')}) * 1000));\n`;
  },
  control_wait_until(b) {
    const cond = valueToArduino(b, 'CONDITION') || 'false';
    return `while (!(${cond})) { /* wait */ }\n`;
  },
  control_stop() {
    return 'return;\n';
  },
  operator_add(b) {
    return [`(${valueToArduino(b, 'NUM1')} + ${valueToArduino(b, 'NUM2')})`, 0];
  },
  operator_subtract(b) {
    return [`(${valueToArduino(b, 'NUM1')} - ${valueToArduino(b, 'NUM2')})`, 0];
  },
  operator_multiply(b) {
    return [`(${valueToArduino(b, 'NUM1')} * ${valueToArduino(b, 'NUM2')})`, 0];
  },
  operator_divide(b) {
    return [`(${valueToArduino(b, 'NUM1')} / ${valueToArduino(b, 'NUM2')})`, 0];
  },
  operator_random(b) {
    return [`random(${valueToArduino(b, 'FROM')}, (${valueToArduino(b, 'TO')}) + 1)`, 0];
  },
  operator_gt(b) {
    return [`(${valueToArduino(b, 'OPERAND1')} > ${valueToArduino(b, 'OPERAND2')})`, 0];
  },
  operator_lt(b) {
    return [`(${valueToArduino(b, 'OPERAND1')} < ${valueToArduino(b, 'OPERAND2')})`, 0];
  },
  operator_equals(b) {
    return [`(${valueToArduino(b, 'OPERAND1')} == ${valueToArduino(b, 'OPERAND2')})`, 0];
  },
  operator_and(b) {
    return [`(${valueToArduino(b, 'OPERAND1')} && ${valueToArduino(b, 'OPERAND2')})`, 0];
  },
  operator_or(b) {
    return [`(${valueToArduino(b, 'OPERAND1')} || ${valueToArduino(b, 'OPERAND2')})`, 0];
  },
  operator_not(b) {
    return [`!(${valueToArduino(b, 'OPERAND')})`, 0];
  },
  operator_mod(b) {
    return [`((int)(${valueToArduino(b, 'NUM1')}) % (int)(${valueToArduino(b, 'NUM2')}))`, 0];
  },
  operator_round(b) {
    return [`round(${valueToArduino(b, 'NUM')})`, 0];
  },
  operator_mathop(b) {
    const op = b.getFieldValue('OPERATOR') || 'abs';
    const n = valueToArduino(b, 'NUM');
    const map = {
      abs: `abs(${n})`, floor: `floor(${n})`, ceiling: `ceil(${n})`,
      sqrt: `sqrt(${n})`, sin: `sin(${n} * DEG_TO_RAD)`, cos: `cos(${n} * DEG_TO_RAD)`,
      tan: `tan(${n} * DEG_TO_RAD)`, asin: `(asin(${n}) * RAD_TO_DEG)`,
      acos: `(acos(${n}) * RAD_TO_DEG)`, atan: `(atan(${n}) * RAD_TO_DEG)`,
      ln: `log(${n})`, log: `log10(${n})`, 'e ^': `exp(${n})`, '10 ^': `pow(10, ${n})`,
    };
    return [map[op] || `abs(${n})`, 0];
  },

  arduino_pin_mode(b) {
    return `pinMode(${pinField(b)}, ${b.getFieldValue('MODE')});\n`;
  },
  arduino_digital_write(b) {
    return `digitalWrite(${pinField(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_digital_read(b) {
    return [`digitalRead(${pinField(b)})`, 0];
  },
  arduino_analog_write(b) {
    return `analogWrite(${pinField(b)}, ${valueToArduino(b, 'VALUE')});\n`;
  },
  arduino_analog_read(b) {
    return [`analogRead(${pinField(b)})`, 0];
  },
  arduino_delay(b) {
    return `delay(${valueToArduino(b, 'MS')});\n`;
  },
  arduino_delay_microseconds(b) {
    return `delayMicroseconds(${valueToArduino(b, 'US')});\n`;
  },
  arduino_serial_begin(b) {
    return `Serial.begin(${b.getFieldValue('BAUD')});\n`;
  },
  arduino_serial_print(b) {
    return `Serial.print(${valueToArduino(b, 'TEXT')});\n`;
  },
  arduino_serial_println(b) {
    return `Serial.println(${valueToArduino(b, 'TEXT')});\n`;
  },
  arduino_tone(b) {
    return `tone(${pinField(b)}, ${valueToArduino(b, 'FREQ')}, ${valueToArduino(b, 'MS')});\n`;
  },
  arduino_no_tone(b) {
    return `noTone(${pinField(b)});\n`;
  },
  arduino_map(b) {
    return [
      `map(${valueToArduino(b, 'VALUE')}, ${valueToArduino(b, 'FROM_LOW')}, ${valueToArduino(b, 'FROM_HIGH')}, ${valueToArduino(b, 'TO_LOW')}, ${valueToArduino(b, 'TO_HIGH')})`,
      0,
    ];
  },
  arduino_servo_write(b) {
    const pin = pinField(b);
    return `_servo${pin}.write(${valueToArduino(b, 'ANGLE')});\n`;
  },
  arduino_comment(b) {
    const text = String(b.getFieldValue('TEXT') || '').replace(/\*\//g, '* /');
    return `// ${text}\n`;
  },
  arduino_sensor_ultrasonic(b) {
    return [
      `/* ultrasonic */ pulseIn(/*echo*/${valueToArduino(b, 'ECHO')}, HIGH) * 0.034 / 2`,
      0,
    ];
  },
  arduino_sensor_ir(b) {
    return [`(digitalRead(${pinField(b)}) == LOW)`, 0];
  },
  arduino_sensor_ldr(b) {
    return [`analogRead(${pinField(b)})`, 0];
  },
  arduino_sensor_temp(b) {
    return [`/* temp */ (analogRead(${pinField(b)}) * (5.0/1023.0) * 100.0)`, 0];
  },
  arduino_sensor_humidity(b) {
    return [`/* humidity placeholder */ analogRead(${pinField(b)})`, 0];
  },
  arduino_sensor_pir(b) {
    return [`(digitalRead(${pinField(b)}) == HIGH)`, 0];
  },
  arduino_sensor_sound(b) {
    return [`analogRead(${pinField(b)})`, 0];
  },
  arduino_sensor_soil(b) {
    return [`analogRead(${pinField(b)})`, 0];
  },
  arduino_sensor_potentiometer(b) {
    return [`analogRead(${pinField(b)})`, 0];
  },
  arduino_sensor_button(b) {
    return [`(digitalRead(${pinField(b)}) == LOW)`, 0];
  },
  arduino_sensor_line(b) {
    return [`(digitalRead(${pinField(b)}) == LOW)`, 0];
  },
  arduino_act_led(b) {
    return `digitalWrite(${pinField(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_act_pwm_led(b) {
    return `analogWrite(${pinField(b)}, ${valueToArduino(b, 'VALUE')});\n`;
  },
  arduino_act_rgb(b) {
    return (
      `analogWrite(${b.getFieldValue('RP')}, ${valueToArduino(b, 'R')});\n` +
      `analogWrite(${b.getFieldValue('GP')}, ${valueToArduino(b, 'G')});\n` +
      `analogWrite(${b.getFieldValue('BP')}, ${valueToArduino(b, 'B')});\n`
    );
  },
  arduino_act_bo_motor(b) {
    const in1 = b.getFieldValue('IN1');
    const in2 = b.getFieldValue('IN2');
    const en = b.getFieldValue('EN');
    const cw = b.getFieldValue('DIR') === 'CW';
    return (
      `analogWrite(${en}, ${valueToArduino(b, 'SPEED')});\n` +
      `digitalWrite(${in1}, ${cw ? 'HIGH' : 'LOW'});\n` +
      `digitalWrite(${in2}, ${cw ? 'LOW' : 'HIGH'});\n`
    );
  },
  arduino_act_bo_stop(b) {
    return (
      `digitalWrite(${b.getFieldValue('IN1')}, LOW);\n` +
      `digitalWrite(${b.getFieldValue('IN2')}, LOW);\n` +
      `analogWrite(${b.getFieldValue('EN')}, 0);\n`
    );
  },
  arduino_act_buzzer(b) {
    return `digitalWrite(${pinField(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_act_relay(b) {
    return `digitalWrite(${pinField(b)}, ${b.getFieldValue('STATE')});\n`;
  },
  arduino_lcd_print(b) {
    return `lcd.setCursor(${b.getFieldValue('COL')}, ${b.getFieldValue('ROW')});\nlcd.print(${valueToArduino(b, 'TEXT')});\n`;
  },
  arduino_lcd_clear() {
    return 'lcd.clear();\n';
  },
  arduino_oled_print(b) {
    return `display.setCursor(${b.getFieldValue('X')}, ${b.getFieldValue('Y')});\ndisplay.println(${valueToArduino(b, 'TEXT')});\ndisplay.display();\n`;
  },
  arduino_oled_clear() {
    return 'display.clearDisplay();\ndisplay.display();\n';
  },
  arduino_bt_print(b) {
    return `Serial.print(${valueToArduino(b, 'TEXT')}); // Bluetooth/HC-05 on Serial\n`;
  },
};

function sanitizeIdent(name) {
  const cleaned = String(name).replace(/[^a-zA-Z0-9_]/g, '_');
  return /^[a-zA-Z_]/.test(cleaned) ? cleaned : '_' + cleaned;
}

function pinField(b) {
  return b.getFieldValue('PIN') || '13';
}

function valueToArduino(block, name) {
  const target = block.getInputTargetBlock(name);
  if (!target) return '0';
  const fn = ARDUINO_GEN[target.type];
  if (!fn) return `/*${target.type}*/0`;
  const result = fn(target);
  return Array.isArray(result) ? result[0] : String(result).replace(/;\n?$/, '');
}

/* Merge Edukit-style I/O generators (with real valueToArduino wiring). */
patchArduinoIoValueGens(valueToArduino);
Object.assign(ARDUINO_GEN, ARDUINO_IO_GEN);
patchArduinoVarGens(valueToArduino);
Object.assign(ARDUINO_GEN, ARDUINO_VAR_GEN);

function statementsToArduino(startBlock) {
  let code = '';
  let block = startBlock;
  while (block) {
    if (typeof block.isEnabled === 'function' && !block.isEnabled()) {
      block = block.getNextBlock();
      continue;
    }
    const fn = ARDUINO_GEN[block.type];
    if (fn) {
      const result = fn(block);
      if (typeof result === 'string') code += result;
    } else if (!block.type.startsWith('arduino_setup') && !block.type.startsWith('arduino_loop')) {
      code += `/* unsupported in Arduino export: ${block.type} */\n`;
    }
    block = block.getNextBlock();
  }
  return code;
}

function collectServoPins(workspace) {
  const pins = new Set();
  workspace.getAllBlocks(false).forEach((b) => {
    if (b.type === 'arduino_servo_write') pins.add(pinField(b));
  });
  return [...pins];
}

function collectVariableNames(workspace) {
  const names = new Set();
  try {
    workspace.getAllVariables().forEach((v) => names.add(sanitizeIdent(v.name)));
  } catch (_) { /* older workspaces */ }
  return [...names];
}

/**
 * Build a complete Arduino sketch from arduino_setup / arduino_loop hat stacks.
 * Returns '' if no Arduino hats are present.
 */
export function generateArduinoSketch(workspace) {
  if (!workspace) return '';
  const tops = workspace.getTopBlocks(true);
  let setupBody = '';
  let loopBody = '';
  let found = false;

  tops.forEach((block) => {
    if (typeof block.isEnabled === 'function' && !block.isEnabled()) return;
    if (block.type === 'arduino_setup_loop') {
      found = true;
      setupBody += statementsToArduino(block.getInputTargetBlock('SETUP'));
      loopBody += statementsToArduino(block.getInputTargetBlock('LOOP'));
    } else if (block.type === 'arduino_setup') {
      found = true;
      setupBody += statementsToArduino(block.getNextBlock());
    } else if (block.type === 'arduino_loop') {
      found = true;
      loopBody += statementsToArduino(block.getNextBlock());
    }
  });

  if (!found) return '';

  const io = collectIoPreamble(workspace);
  const servos = collectServoPins(workspace);
  let preamble = '// Generated by BlockyCode from your blocks\n';
  preamble += io.includes;
  if (servos.length && !preamble.includes('Servo.h')) {
    preamble += '#include <Servo.h>\n';
  }
  preamble += io.globals;
  if (servos.length) {
    servos.forEach((p) => {
      if (!preamble.includes(`_servo${p}`)) preamble += `Servo _servo${p};\n`;
    });
  }

  const globals = collectVariableNames(workspace);
  if (globals.length) {
    preamble += '\n';
    globals.forEach((name) => { preamble += `int ${name} = 0;\n`; });
  }

  let setupExtra = io.setupExtra;
  servos.forEach((p) => { setupExtra += `  _servo${p}.attach(${p});\n`; });
  /* Serial.print without Serial.begin prints nothing on real hardware. */
  if (/Serial\.print/.test(setupBody + loopBody) && !/Serial\.begin/.test(setupBody)) {
    setupExtra += '  Serial.begin(9600);\n';
  }

  return (
    preamble +
    '\nvoid setup() {\n' +
    setupExtra +
    (setupBody ? indent(setupBody) : '  // setup\n') +
    '}\n\n' +
    'void loop() {\n' +
    (loopBody ? indent(loopBody) : '  // loop\n') +
    '}\n'
  );
}

export function workspaceHasArduinoHats(workspace) {
  if (!workspace) return false;
  return workspace.getTopBlocks(false).some(
    (b) => b.type === 'arduino_setup' || b.type === 'arduino_loop' || b.type === 'arduino_setup_loop',
  );
}

export function registerArduinoBlocks() {
  if (_registered) return;
  _registered = true;

  /* Match Arduino-friendly loop control wording from the Loops palette. */
  Blockly.Msg.CONTROLS_FLOW_STATEMENTS_MSG = '%1';
  Blockly.Msg.CONTROLS_FLOW_STATEMENTS_OPERATOR_BREAK = 'break out of loop';
  Blockly.Msg.CONTROLS_FLOW_STATEMENTS_OPERATOR_CONTINUE = 'continue this iteration';

  const JS = javascriptGenerator;
  function defBlock(json) { Blockly.defineBlocksWithJsonArray([json]); }
  function gen(type, fn) { JS.forBlock[type] = fn; }
  function logStmt(msg) {
    return 'logToConsole(' + JSON.stringify('Arduino → ' + msg) + ');\n';
  }

  /* Labeled number reporter for the Operators flyout (shadows still use math_number). */
  defBlock({
    type: 'arduino_number',
    message0: 'number %1',
    args0: [{ type: 'field_number', name: 'NUM', value: 0 }],
    output: 'Number',
    colour: '#4C97FF',
    tooltip: 'A number value you can plug into other blocks.',
  });
  gen('arduino_number', (b) => [
    String(b.getFieldValue('NUM') ?? '0'),
    JS.ORDER_ATOMIC,
  ]);

  /* Structure hats */
  defBlock({
    type: 'arduino_setup',
    message0: 'Arduino setup',
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Runs once when the board powers on. Generates void setup().',
  });
  gen('arduino_setup', () => '');

  defBlock({
    type: 'arduino_loop',
    message0: 'Arduino loop forever',
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Runs forever on the board. Generates void loop().',
  });
  gen('arduino_loop', () => '');

  /* Combined structure block — one tile holding both Arduino entry points, so a
     beginner cannot end up with a loop body that never runs.
     Singleton: pre-placed on the workspace; not offered in the toolbox. */
  defBlock({
    type: 'arduino_setup_loop',
    message0: 'Setup %1 Loop %2',
    args0: [
      { type: 'input_statement', name: 'SETUP' },
      { type: 'input_statement', name: 'LOOP' },
    ],
    colour: '#8B2FF8',
    tooltip: 'Setup runs once when the board powers on. Loop repeats forever. Only one of these is allowed.',
    helpUrl: 'https://www.arduino.cc/reference/en/language/structure/sketch/loop/',
  });
  gen('arduino_setup_loop', () => '');
  {
    const proto = Blockly.Blocks.arduino_setup_loop;
    const prevInit = proto.init;
    proto.init = function initSetupLoop() {
      prevInit.call(this);
      this.setDeletable(false);
      this.setMovable(true);
      /* Blockly checks duplicatable_ for copy/paste and context-menu Duplicate. */
      this.duplicatable_ = false;
    };
  }

  /* Diamond HIGH/LOW — the pin-level literals of the Arduino digital API. */
  defBlock({
    type: 'arduino_hilo',
    message0: '%1',
    args0: [{
      type: 'field_dropdown',
      name: 'LEVEL',
      options: [['HIGH', 'HIGH'], ['LOW', 'LOW']],
    }],
    output: 'Boolean',
    colour: COLOUR,
    tooltip: 'HIGH is 5V, LOW is 0V.',
  });
  gen('arduino_hilo', (b) => [b.getFieldValue('LEVEL') === 'HIGH' ? 'true' : 'false', JS.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_millis',
    message0: 'milliseconds since start',
    output: 'Number',
    colour: COLOUR,
    tooltip: 'millis() — time in ms since the board powered on.',
  });
  gen('arduino_millis', () => ['Math.round(performance.now())', JS.ORDER_FUNCTION_CALL]);

  /* I/O */
  defBlock({
    type: 'arduino_pin_mode',
    message0: 'set pin %1 as %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'MODE', options: [['OUTPUT', 'OUTPUT'], ['INPUT', 'INPUT'], ['INPUT_PULLUP', 'INPUT_PULLUP']] },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_pin_mode', (b) => 'simPinMode(' +
    JSON.stringify(b.getFieldValue('PIN')) + ', ' + JSON.stringify(b.getFieldValue('MODE')) + ');\n');

  defBlock({
    type: 'arduino_digital_write',
    message0: 'digital write pin %1 %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'STATE', options: [['HIGH', 'HIGH'], ['LOW', 'LOW']] },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_digital_write', (b) => {
    const pin = b.getFieldValue('PIN');
    const state = b.getFieldValue('STATE');
    return 'simDigitalWrite(' + JSON.stringify(pin) + ', ' + JSON.stringify(state) + ');\n' +
      'simLed(' + JSON.stringify(pin) + ', ' + (state === 'HIGH' ? 'true' : 'false') + ');\n';
  });

  defBlock({
    type: 'arduino_digital_read',
    message0: 'digital read pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Number',
    colour: COLOUR,
  });
  gen('arduino_digital_read', (b) => [
    'simDigitalRead(' + JSON.stringify(b.getFieldValue('PIN')) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);

  defBlock({
    type: 'arduino_analog_write',
    message0: 'PWM write pin %1 value %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: [['3', '3'], ['5', '5'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_analog_write', (b) => {
    const v = JS.valueToCode(b, 'VALUE', JS.ORDER_NONE) || '0';
    return 'simAnalogWrite(' + JSON.stringify(b.getFieldValue('PIN')) + ', ' + v + ');\n';
  });

  defBlock({
    type: 'arduino_analog_read',
    message0: 'analog read pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']] }],
    output: 'Number',
    colour: COLOUR,
  });
  gen('arduino_analog_read', (b) => [
    'simAnalogRead(' + JSON.stringify(b.getFieldValue('PIN')) + ')',
    JS.ORDER_FUNCTION_CALL,
  ]);

  defBlock({
    type: 'arduino_delay',
    message0: 'delay %1 milliseconds',
    args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_delay', (b) => {
    const ms = JS.valueToCode(b, 'MS', JS.ORDER_NONE) || '1000';
    return 'await sleep(' + ms + ');\n';
  });

  defBlock({
    type: 'arduino_delay_microseconds',
    message0: 'wait %1 microseconds',
    args0: [{ type: 'input_value', name: 'US', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_delay_microseconds', () => logStmt('delayMicroseconds(...)'));

  defBlock({
    type: 'arduino_serial_begin',
    message0: 'Serial begin baud %1',
    args0: [{
      type: 'field_dropdown', name: 'BAUD',
      options: [['9600', '9600'], ['115200', '115200'], ['57600', '57600'], ['38400', '38400']],
    }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_serial_begin', (b) => 'simSerialBegin(' + (b.getFieldValue('BAUD') || 9600) + ');\n');

  defBlock({
    type: 'arduino_serial_print',
    message0: 'Serial print %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_serial_print', (b) => {
    const t = JS.valueToCode(b, 'TEXT', JS.ORDER_NONE) || '""';
    return 'simSerialPrint(String(' + t + '), false);\n';
  });

  defBlock({
    type: 'arduino_serial_println',
    message0: 'Serial println %1',
    args0: [{ type: 'input_value', name: 'TEXT' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_serial_println', (b) => {
    const t = JS.valueToCode(b, 'TEXT', JS.ORDER_NONE) || '""';
    return 'simSerialPrint(String(' + t + '), true);\n';
  });

  defBlock({
    type: 'arduino_tone',
    message0: 'play tone on pin %1 freq %2 Hz for %3 ms',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS },
      { type: 'input_value', name: 'FREQ', check: 'Number' },
      { type: 'input_value', name: 'MS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_tone', (b) => {
    const f = JS.valueToCode(b, 'FREQ', JS.ORDER_NONE) || '440';
    const ms = JS.valueToCode(b, 'MS', JS.ORDER_NONE) || '200';
    return logStmt(`tone(${b.getFieldValue('PIN')}, ${f}, ${ms})`) + 'await sleep(' + ms + ');\n';
  });

  defBlock({
    type: 'arduino_no_tone',
    message0: 'stop tone on pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_no_tone', (b) => logStmt(`noTone(${b.getFieldValue('PIN')})`));

  defBlock({
    type: 'arduino_map',
    message0: 'map %1 from %2..%3 to %4..%5',
    args0: [
      { type: 'input_value', name: 'VALUE', check: 'Number' },
      { type: 'input_value', name: 'FROM_LOW', check: 'Number' },
      { type: 'input_value', name: 'FROM_HIGH', check: 'Number' },
      { type: 'input_value', name: 'TO_LOW', check: 'Number' },
      { type: 'input_value', name: 'TO_HIGH', check: 'Number' },
    ],
    output: 'Number',
    colour: COLOUR,
  });
  gen('arduino_map', (b) => {
    const v = JS.valueToCode(b, 'VALUE', JS.ORDER_NONE) || '0';
    const fl = JS.valueToCode(b, 'FROM_LOW', JS.ORDER_NONE) || '0';
    const fh = JS.valueToCode(b, 'FROM_HIGH', JS.ORDER_NONE) || '1023';
    const tl = JS.valueToCode(b, 'TO_LOW', JS.ORDER_NONE) || '0';
    const th = JS.valueToCode(b, 'TO_HIGH', JS.ORDER_NONE) || '255';
    return [
      `((${v} - (${fl})) * ((${th}) - (${tl})) / ((${fh}) - (${fl})) + (${tl}))`,
      javascriptGenerator.ORDER_ATOMIC,
    ];
  });

  defBlock({
    type: 'arduino_servo_write',
    message0: 'servo on pin %1 write angle %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: [['3', '3'], ['5', '5'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'input_value', name: 'ANGLE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_servo_write', (b) => {
    const a = JS.valueToCode(b, 'ANGLE', JS.ORDER_NONE) || '90';
    const pin = b.getFieldValue('PIN');
    return logStmt(`servo(${pin}).write(${a})`) +
      'simServo("S" + ' + JSON.stringify(pin) + ', ' + a + ');\n';
  });

  defBlock({
    type: 'arduino_comment',
    message0: '// %1',
    args0: [{ type: 'field_input', name: 'TEXT', text: 'comment' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('arduino_comment', () => '');

  /* ---- Sensors (#5CB1D6) ---- */
  const SC = '#5CB1D6';
  defBlock({
    type: 'arduino_sensor_ultrasonic',
    message0: 'ultrasonic distance cm trig %1 echo %2',
    args0: [
      { type: 'input_value', name: 'TRIG', check: 'Number' },
      { type: 'input_value', name: 'ECHO', check: 'Number' },
    ],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_ultrasonic', () => ['distanceToCenter()', javascriptGenerator.ORDER_FUNCTION_CALL]);

  defBlock({
    type: 'arduino_sensor_ir',
    message0: 'IR obstacle on pin %1 detected?',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Boolean',
    colour: SC,
  });
  gen('arduino_sensor_ir', () => ['(Math.floor(performance.now()/800)%2===0)', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_ldr',
    message0: 'light (LDR) on %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']] }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_ldr', () => ['(Math.floor((Math.sin(performance.now()/900)+1)*511))', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_temp',
    message0: 'temperature °C on pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_temp', () => ['25', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_humidity',
    message0: 'humidity %% on pin %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_humidity', () => ['50', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_pir',
    message0: 'PIR motion on pin %1?',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Boolean',
    colour: SC,
  });
  gen('arduino_sensor_pir', () => ['false', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_sound',
    message0: 'sound level on %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3']] }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_sound', () => ['100', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_soil',
    message0: 'soil moisture on %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3']] }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_soil', () => ['400', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_potentiometer',
    message0: 'potentiometer on %1',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: [['A0', 'A0'], ['A1', 'A1'], ['A2', 'A2'], ['A3', 'A3'], ['A4', 'A4'], ['A5', 'A5']] }],
    output: 'Number',
    colour: SC,
  });
  gen('arduino_sensor_potentiometer', () => ['(Math.floor((performance.now()/18)%1024))', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_button',
    message0: 'button on pin %1 pressed?',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Boolean',
    colour: SC,
  });
  gen('arduino_sensor_button', () => ['_mouseDown', javascriptGenerator.ORDER_ATOMIC]);

  defBlock({
    type: 'arduino_sensor_line',
    message0: 'line sensor on pin %1 on black?',
    args0: [{ type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS }],
    output: 'Boolean',
    colour: SC,
  });
  gen('arduino_sensor_line', () => ['false', javascriptGenerator.ORDER_ATOMIC]);

  /* ---- Actuators (#FF8C1A) ---- */
  const AC = '#FF8C1A';
  defBlock({
    type: 'arduino_act_led',
    message0: 'LED on pin %1 %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'STATE', options: [['ON', 'HIGH'], ['OFF', 'LOW']] },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_led', (b) => {
    const pin = b.getFieldValue('PIN');
    const state = b.getFieldValue('STATE');
    return logStmt(`digitalWrite(${pin}, ${state})`) +
      'simLed(' + JSON.stringify(pin) + ', ' + (state === 'HIGH' ? 'true' : 'false') + ');\n';
  });

  defBlock({
    type: 'arduino_act_pwm_led',
    message0: 'PWM LED pin %1 brightness %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: [['3', '3'], ['5', '5'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_pwm_led', (b) => {
    const v = JS.valueToCode(b, 'VALUE', JS.ORDER_NONE) || '0';
    return logStmt(`analogWrite(${b.getFieldValue('PIN')}, ${v})`);
  });

  defBlock({
    type: 'arduino_act_rgb',
    message0: 'RGB LED R-pin %1 G-pin %2 B-pin %3 set R %4 G %5 B %6',
    args0: [
      { type: 'field_dropdown', name: 'RP', options: [['3', '3'], ['5', '5'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'field_dropdown', name: 'GP', options: [['5', '5'], ['3', '3'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'field_dropdown', name: 'BP', options: [['6', '6'], ['3', '3'], ['5', '5'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'input_value', name: 'R', check: 'Number' },
      { type: 'input_value', name: 'G', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_rgb', (b) => {
    const r = JS.valueToCode(b, 'R', JS.ORDER_NONE) || '0';
    const g = JS.valueToCode(b, 'G', JS.ORDER_NONE) || '0';
    const bl = JS.valueToCode(b, 'B', JS.ORDER_NONE) || '0';
    return logStmt(`RGB(${b.getFieldValue('RP')},${b.getFieldValue('GP')},${b.getFieldValue('BP')})=${r},${g},${bl}`);
  });

  defBlock({
    type: 'arduino_act_bo_motor',
    message0: 'BO motor IN1 %1 IN2 %2 EN %3 %4 speed %5',
    args0: [
      { type: 'field_dropdown', name: 'IN1', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'IN2', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'EN', options: [['3', '3'], ['5', '5'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
      { type: 'field_dropdown', name: 'DIR', options: [['clockwise', 'CW'], ['anticlockwise', 'CCW']] },
      { type: 'input_value', name: 'SPEED', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_bo_motor', (b) => {
    const sp = JS.valueToCode(b, 'SPEED', JS.ORDER_NONE) || '150';
    const dir = b.getFieldValue('DIR');
    return logStmt(`BO motor ${dir} @ ${sp}`) +
      'simMotor("M1", ' + JSON.stringify(dir) + ', ' + sp + ');\n' +
      (dir === 'CW' ? 'moveSteps(Number(' + sp + ')/20);\n' : 'moveSteps(-Number(' + sp + ')/20);\n');
  });

  defBlock({
    type: 'arduino_act_bo_stop',
    message0: 'stop BO motor IN1 %1 IN2 %2 EN %3',
    args0: [
      { type: 'field_dropdown', name: 'IN1', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'IN2', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'EN', options: [['3', '3'], ['5', '5'], ['6', '6'], ['9', '9'], ['10', '10'], ['11', '11']] },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_bo_stop', () => logStmt('BO motor stop') + 'simMotorStop("M1");\n');

  defBlock({
    type: 'arduino_act_buzzer',
    message0: 'buzzer pin %1 %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'STATE', options: [['ON', 'HIGH'], ['OFF', 'LOW']] },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_buzzer', (b) => {
    const on = b.getFieldValue('STATE') === 'HIGH';
    return logStmt(`buzzer ${on ? 'ON' : 'OFF'}`) + (on ? 'await playBeep();\n' : '');
  });

  defBlock({
    type: 'arduino_act_relay',
    message0: 'relay on pin %1 %2',
    args0: [
      { type: 'field_dropdown', name: 'PIN', options: PIN_OPTIONS },
      { type: 'field_dropdown', name: 'STATE', options: [['ON', 'HIGH'], ['OFF', 'LOW']] },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('arduino_act_relay', (b) => logStmt(`relay ${b.getFieldValue('PIN')} ${b.getFieldValue('STATE')}`));

  /* ---- Display & Comms (#9966FF) ---- */
  const DC = '#9966FF';
  defBlock({
    type: 'arduino_lcd_print',
    message0: 'LCD print %1 at col %2 row %3',
    args0: [
      { type: 'input_value', name: 'TEXT', check: 'String' },
      { type: 'field_number', name: 'COL', value: 0, min: 0, max: 15 },
      { type: 'field_number', name: 'ROW', value: 0, min: 0, max: 1 },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('arduino_lcd_print', (b) => {
    const t = JS.valueToCode(b, 'TEXT', JS.ORDER_NONE) || '""';
    return 'logToConsole("[LCD] " + String(' + t + '));\n';
  });

  defBlock({
    type: 'arduino_lcd_clear',
    message0: 'LCD clear',
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('arduino_lcd_clear', () => logStmt('LCD clear'));

  defBlock({
    type: 'arduino_oled_print',
    message0: 'OLED print %1 at x %2 y %3',
    args0: [
      { type: 'input_value', name: 'TEXT', check: 'String' },
      { type: 'field_number', name: 'X', value: 0, min: 0, max: 127 },
      { type: 'field_number', name: 'Y', value: 0, min: 0, max: 63 },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('arduino_oled_print', (b) => {
    const t = JS.valueToCode(b, 'TEXT', JS.ORDER_NONE) || '""';
    return 'logToConsole("[OLED] " + String(' + t + '));\n';
  });

  defBlock({
    type: 'arduino_oled_clear',
    message0: 'OLED clear',
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('arduino_oled_clear', () => logStmt('OLED clear'));

  defBlock({
    type: 'arduino_bt_print',
    message0: 'Bluetooth print %1',
    args0: [{ type: 'input_value', name: 'TEXT', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('arduino_bt_print', (b) => {
    const t = JS.valueToCode(b, 'TEXT', JS.ORDER_NONE) || '""';
    return 'logToConsole("[BT] " + String(' + t + '));\n';
  });
}
