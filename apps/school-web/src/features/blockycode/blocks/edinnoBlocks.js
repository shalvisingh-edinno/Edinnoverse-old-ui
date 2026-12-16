/* Edinno Robobuild Brain blocks — shown only after that board is selected.
   Hardware model:
   - On-board: 6×8 RGB LED matrix, buzzer, Left/Right buttons
   - S1–S8: 3-pin ports (IR / line / light / servo / etc.)
   - S9–S10: advanced 4-pin ports (ultrasonic, OLED, LCD, …)
   - M1–M4: motor ports */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';

const COLOUR = '#E85D04';
const SC = '#5CB1D6';
const AC = '#FF8C1A';
const DC = '#9966FF';

const S_BASIC = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'].map((p) => [p, p]);
const S_ADV = [['S9', 'S9'], ['S10', 'S10']];
const M_PORTS = [['M1', 'M1'], ['M2', 'M2'], ['M3', 'M3'], ['M4', 'M4']];

let _registered = false;

export function registerEdinnoBlocks() {
  if (_registered) return;
  _registered = true;

  const JS = javascriptGenerator;
  function defBlock(json) { Blockly.defineBlocksWithJsonArray([json]); }
  function gen(type, fn) { JS.forBlock[type] = fn; }
  function val(g, b, name) { return g.valueToCode(b, name, Order.NONE) || '0'; }
  function logStmt(msg) {
    return 'logToConsole(' + JSON.stringify('Robobuild → ' + msg) + ');\n';
  }

  /* ========== 1. Robobuild (core) ========== */
  defBlock({
    type: 'edinno_on_start',
    message0: 'Robobuild when start',
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Runs once when the Robobuild Brain starts',
  });
  gen('edinno_on_start', () => '');

  defBlock({
    type: 'edinno_forever',
    message0: 'Robobuild forever',
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Runs repeatedly on the Robobuild Brain',
  });
  gen('edinno_forever', () => '');

  defBlock({
    type: 'edinno_wait',
    message0: 'wait %1 ms',
    args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('edinno_wait', (b, g) => 'await sleep(' + val(g, b, 'MS') + ');\n');

  defBlock({
    type: 'edinno_say',
    message0: 'Brain say %1',
    args0: [{ type: 'input_value', name: 'TEXT', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('edinno_say', (b, g) => {
    const t = g.valueToCode(b, 'TEXT', Order.NONE) || '""';
    return 'saySprite(' + t + ');\nlogToConsole(String(' + t + '));\n';
  });

  defBlock({
    type: 'edinno_connect_motor',
    message0: 'connect motor at port %1',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: M_PORTS }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Declare a BO/DC motor on M1–M4 (use in setup)',
  });
  gen('edinno_connect_motor', (b) =>
    logStmt(`connect motor ${b.getFieldValue('PORT')}`) +
    'simConnect(' + JSON.stringify(b.getFieldValue('PORT')) + ', "MOTOR");\n');

  defBlock({
    type: 'edinno_connect_sensor_s',
    message0: 'connect %1 on port %2',
    args0: [
      {
        type: 'field_dropdown', name: 'KIND',
        options: [
          ['IR sensor', 'IR'],
          ['line sensor', 'LINE'],
          ['light sensor', 'LIGHT'],
          ['sound sensor', 'SOUND'],
          ['temperature sensor', 'TEMP'],
          ['touch sensor', 'TOUCH'],
          ['servo motor', 'SERVO'],
        ],
      },
      { type: 'field_dropdown', name: 'PORT', options: S_BASIC },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'S1–S8 are 3-pin ports for sensors or servo',
  });
  gen('edinno_connect_sensor_s', (b) =>
    logStmt(`connect ${b.getFieldValue('KIND')} on ${b.getFieldValue('PORT')}`) +
    'simConnect(' + JSON.stringify(b.getFieldValue('PORT')) + ', ' + JSON.stringify(b.getFieldValue('KIND')) + ');\n');

  defBlock({
    type: 'edinno_connect_advanced',
    message0: 'connect %1 on advanced port %2',
    args0: [
      {
        type: 'field_dropdown', name: 'KIND',
        options: [
          ['ultrasonic', 'ULTRASONIC'],
          ['OLED display', 'OLED'],
          ['LCD display', 'LCD'],
        ],
      },
      { type: 'field_dropdown', name: 'PORT', options: S_ADV },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'S9–S10 are 4-pin advanced GPIO ports',
  });
  gen('edinno_connect_advanced', (b) =>
    logStmt(`connect ${b.getFieldValue('KIND')} on ${b.getFieldValue('PORT')}`) +
    'simConnect(' + JSON.stringify(b.getFieldValue('PORT')) + ', ' + JSON.stringify(b.getFieldValue('KIND')) + ');\n');

  defBlock({
    type: 'edinno_comment',
    message0: '// %1',
    args0: [{ type: 'field_input', name: 'TEXT', text: 'comment' }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('edinno_comment', () => '');

  /* ========== 2. Sensors ========== */
  defBlock({
    type: 'edinno_button_left',
    message0: 'left Brain button pressed?',
    output: 'Boolean',
    colour: SC,
  });
  gen('edinno_button_left', () => ['isKeyPressed("ArrowLeft")', Order.FUNCTION_CALL]);

  defBlock({
    type: 'edinno_button_right',
    message0: 'right Brain button pressed?',
    output: 'Boolean',
    colour: SC,
  });
  gen('edinno_button_right', () => ['isKeyPressed("ArrowRight")', Order.FUNCTION_CALL]);

  defBlock({
    type: 'edinno_ir_sensor',
    message0: 'IR sensor on %1 obstacle detected?',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_BASIC }],
    output: 'Boolean',
    colour: SC,
  });
  gen('edinno_ir_sensor', () => ['(Math.floor(performance.now()/800)%2===0)', Order.ATOMIC]);

  defBlock({
    type: 'edinno_line_sensor_port',
    message0: 'line sensor on %1 on black?',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_BASIC }],
    output: 'Boolean',
    colour: SC,
  });
  gen('edinno_line_sensor_port', () => ['false', Order.ATOMIC]);

  defBlock({
    type: 'edinno_light_sensor',
    message0: 'light sensor on %1 value',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_BASIC }],
    output: 'Number',
    colour: SC,
  });
  gen('edinno_light_sensor', () => ['512', Order.ATOMIC]);

  defBlock({
    type: 'edinno_sound_sensor',
    message0: 'sound sensor on %1 value',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_BASIC }],
    output: 'Number',
    colour: SC,
  });
  gen('edinno_sound_sensor', () => ['100', Order.ATOMIC]);

  defBlock({
    type: 'edinno_temp_sensor',
    message0: 'temperature sensor on %1 °C',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_BASIC }],
    output: 'Number',
    colour: SC,
  });
  gen('edinno_temp_sensor', () => ['25', Order.ATOMIC]);

  defBlock({
    type: 'edinno_touch_sensor',
    message0: 'touch sensor on %1 pressed?',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_BASIC }],
    output: 'Boolean',
    colour: SC,
  });
  gen('edinno_touch_sensor', () => ['_mouseDown', Order.ATOMIC]);

  defBlock({
    type: 'edinno_ultrasonic_port',
    message0: 'ultrasonic on %1 distance cm',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_ADV }],
    output: 'Number',
    colour: SC,
  });
  gen('edinno_ultrasonic_port', () => ['distanceToCenter()', Order.FUNCTION_CALL]);

  /* ========== 3. Actuators ========== */
  defBlock({
    type: 'edinno_motor_run',
    message0: 'motor %1 %2 at speed %3',
    args0: [
      { type: 'field_dropdown', name: 'PORT', options: M_PORTS },
      {
        type: 'field_dropdown', name: 'DIR',
        options: [['clockwise', 'CW'], ['anticlockwise', 'CCW']],
      },
      { type: 'input_value', name: 'SPEED', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_motor_run', (b, g) => {
    const port = b.getFieldValue('PORT');
    const dir = b.getFieldValue('DIR');
    const speed = val(g, b, 'SPEED');
    const sign = dir === 'CW' ? '' : '-';
    return logStmt(`motor ${port} ${dir} @ ${speed}`) +
      'simMotor(' + JSON.stringify(port) + ', ' + JSON.stringify(dir) + ', ' + speed + ');\n' +
      'moveSteps(' + sign + 'Number(' + speed + ')/25);\n';
  });

  defBlock({
    type: 'edinno_motor_stop_port',
    message0: 'stop motor %1',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: M_PORTS }],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_motor_stop_port', (b) =>
    logStmt(`stop motor ${b.getFieldValue('PORT')}`) +
    'simMotorStop(' + JSON.stringify(b.getFieldValue('PORT')) + ');\n');

  defBlock({
    type: 'edinno_motors_drive',
    message0: 'drive motors %1 at speed %2',
    args0: [
      {
        type: 'field_dropdown', name: 'DIR',
        options: [
          ['forward (M1+M2)', 'forward'],
          ['backward (M1+M2)', 'backward'],
          ['turn left', 'left'],
          ['turn right', 'right'],
          ['stop all', 'stop'],
        ],
      },
      { type: 'input_value', name: 'SPEED', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_motors_drive', (b, g) => {
    const dir = b.getFieldValue('DIR');
    const speed = val(g, b, 'SPEED');
    const sim = 'simDrive(' + JSON.stringify(dir) + ', ' + speed + ');\n';
    if (dir === 'stop') return logStmt('stop all motors') + sim;
    if (dir === 'forward') return logStmt(`drive forward @ ${speed}`) + sim + 'moveSteps(Number(' + speed + ')/20);\n';
    if (dir === 'backward') return logStmt(`drive backward @ ${speed}`) + sim + 'moveSteps(-Number(' + speed + ')/20);\n';
    if (dir === 'left') return logStmt(`turn left @ ${speed}`) + sim + 'turn(-Number(' + speed + ')/10);\n';
    return logStmt(`turn right @ ${speed}`) + sim + 'turn(Number(' + speed + ')/10);\n';
  });

  defBlock({
    type: 'edinno_servo_port',
    message0: 'servo on %1 to angle %2',
    args0: [
      { type: 'field_dropdown', name: 'PORT', options: S_BASIC },
      { type: 'input_value', name: 'ANGLE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
    tooltip: 'Servo on a 3-pin port S1–S8',
  });
  gen('edinno_servo_port', (b, g) => {
    const angle = val(g, b, 'ANGLE');
    const port = b.getFieldValue('PORT');
    return logStmt(`servo ${port} → ${angle}`) +
      'simServo(' + JSON.stringify(port) + ', ' + angle + ');\n' +
      'setSpriteProp("dir", Number(' + angle + '));\n';
  });

  defBlock({
    type: 'edinno_buzzer_beep',
    message0: 'on-board buzzer beep for %1 ms',
    args0: [{ type: 'input_value', name: 'MS', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_buzzer_beep', (b, g) => {
    const ms = val(g, b, 'MS');
    return logStmt('buzzer beep') +
      'simBuzzer(true);\nawait playBeep(); await sleep(' + ms + ');\nsimBuzzer(false);\n';
  });

  defBlock({
    type: 'edinno_buzzer_off',
    message0: 'on-board buzzer off',
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_buzzer_off', () => logStmt('buzzer off') + 'simBuzzer(false);\n');

  /* 6×8 RGB LED matrix */
  defBlock({
    type: 'edinno_matrix_set_pixel',
    message0: 'matrix LED row %1 col %2 RGB %3 %4 %5',
    args0: [
      { type: 'input_value', name: 'ROW', check: 'Number' },
      { type: 'input_value', name: 'COL', check: 'Number' },
      { type: 'input_value', name: 'R', check: 'Number' },
      { type: 'input_value', name: 'G', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
    tooltip: 'Set one pixel on the 6×8 RGB matrix (row 0–5, col 0–7)',
  });
  gen('edinno_matrix_set_pixel', (b, g) => {
    const row = val(g, b, 'ROW');
    const col = val(g, b, 'COL');
    const r = val(g, b, 'R');
    const gr = val(g, b, 'G');
    const bl = val(g, b, 'B');
    return logStmt(`matrix(${row},${col})=RGB(${r},${gr},${bl})`) +
      'simMatrixPixel(' + row + ',' + col + ',' + r + ',' + gr + ',' + bl + ');\n' +
      'setSpriteProp("colour", "rgb(" + ' + r + ' + "," + ' + gr + ' + "," + ' + bl + ' + ")");\n';
  });

  defBlock({
    type: 'edinno_matrix_fill',
    message0: 'fill matrix RGB %1 %2 %3',
    args0: [
      { type: 'input_value', name: 'R', check: 'Number' },
      { type: 'input_value', name: 'G', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_matrix_fill', (b, g) => {
    const r = val(g, b, 'R');
    const gr = val(g, b, 'G');
    const bl = val(g, b, 'B');
    return logStmt(`fill matrix RGB(${r},${gr},${bl})`) +
      'simMatrixFill(' + r + ',' + gr + ',' + bl + ');\n' +
      'setSpriteProp("colour", "rgb(" + ' + r + ' + "," + ' + gr + ' + "," + ' + bl + ' + ")");\n';
  });

  defBlock({
    type: 'edinno_matrix_clear',
    message0: 'clear LED matrix',
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_matrix_clear', () =>
    logStmt('clear matrix') + 'simMatrixClear();\nsetSpriteProp("colour", "#222222");\n');

  defBlock({
    type: 'edinno_matrix_brightness',
    message0: 'matrix brightness %1 %%',
    args0: [{ type: 'input_value', name: 'LEVEL', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_matrix_brightness', (b, g) =>
    logStmt(`matrix brightness ${val(g, b, 'LEVEL')}%`) +
    'simMatrixBrightness(' + val(g, b, 'LEVEL') + ');\n');

  defBlock({
    type: 'edinno_matrix_draw_row',
    message0: 'matrix fill row %1 RGB %2 %3 %4',
    args0: [
      { type: 'input_value', name: 'ROW', check: 'Number' },
      { type: 'input_value', name: 'R', check: 'Number' },
      { type: 'input_value', name: 'G', check: 'Number' },
      { type: 'input_value', name: 'B', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: AC,
  });
  gen('edinno_matrix_draw_row', (b, g) => {
    const row = val(g, b, 'ROW');
    const r = val(g, b, 'R');
    const gr = val(g, b, 'G');
    const bl = val(g, b, 'B');
    return logStmt(`matrix row ${row} RGB(${r},${gr},${bl})`) +
      'simMatrixRow(' + row + ',' + r + ',' + gr + ',' + bl + ');\n';
  });

  /* ========== 4. Display & Comms ========== */
  defBlock({
    type: 'edinno_oled_print',
    message0: 'OLED on %1 print %2',
    args0: [
      { type: 'field_dropdown', name: 'PORT', options: S_ADV },
      { type: 'input_value', name: 'TEXT', check: 'String' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('edinno_oled_print', (b, g) => {
    const t = g.valueToCode(b, 'TEXT', Order.NONE) || '""';
    return 'logToConsole("[OLED ' + b.getFieldValue('PORT') + '] " + String(' + t + '));\n' +
      'simDisplay(String(' + t + '));\n';
  });

  defBlock({
    type: 'edinno_oled_clear',
    message0: 'OLED on %1 clear',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_ADV }],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('edinno_oled_clear', (b) =>
    logStmt(`OLED ${b.getFieldValue('PORT')} clear`) + 'simDisplay("");\n');

  defBlock({
    type: 'edinno_lcd_print',
    message0: 'LCD on %1 print %2',
    args0: [
      { type: 'field_dropdown', name: 'PORT', options: S_ADV },
      { type: 'input_value', name: 'TEXT', check: 'String' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('edinno_lcd_print', (b, g) => {
    const t = g.valueToCode(b, 'TEXT', Order.NONE) || '""';
    return 'logToConsole("[LCD ' + b.getFieldValue('PORT') + '] " + String(' + t + '));\n' +
      'simDisplay(String(' + t + '));\n';
  });

  defBlock({
    type: 'edinno_lcd_clear',
    message0: 'LCD on %1 clear',
    args0: [{ type: 'field_dropdown', name: 'PORT', options: S_ADV }],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('edinno_lcd_clear', (b) =>
    logStmt(`LCD ${b.getFieldValue('PORT')} clear`) + 'simDisplay("");\n');

  defBlock({
    type: 'edinno_brain_print',
    message0: 'Brain console print %1',
    args0: [{ type: 'input_value', name: 'TEXT', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: DC,
  });
  gen('edinno_brain_print', (b, g) => {
    const t = g.valueToCode(b, 'TEXT', Order.NONE) || '""';
    return 'logToConsole(String(' + t + '));\nsimDisplay(String(' + t + '));\n';
  });
}
