import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readFoodDeliveryBlockProgram, writeFoodDeliveryBlockProgram } from '../labProgress';

type Zone = 'variables' | 'setup' | 'loop' | 'functions';

type LineSpec = {
  type: string;
  code: string;
  sub: string;
  color: string;
  icon: string;
  zone: Zone;
  depth?: number;
  blankAfter?: boolean;
};

const IR_LEFT = '#ab47bc';
const IR_RIGHT = '#1e88e5';
const OLED = '#26a69a';
const ORDER = '#f59e0b';
const LOGIC = '#f97316';
const MUTED = '#64748b';
const M_LF = '#43a047';
const M_LB = '#66bb6a';
const M_RF = '#039be5';
const M_RB = '#29b6f6';

function motorWrites(fn: string, prefix: string, levels: [string, string, string, string]): LineSpec[] {
  const pins: [string, string, string][] = [
    ['MOTOR_LEFT_FORWARD_PIN', 'LF', M_LF],
    ['MOTOR_LEFT_BACKWARD_PIN', 'LB', M_LB],
    ['MOTOR_RIGHT_FORWARD_PIN', 'RF', M_RF],
    ['MOTOR_RIGHT_BACKWARD_PIN', 'RB', M_RB],
  ];
  return pins.map(([pin, tag, color], i) => ({
    type: `${prefix}_${tag}`,
    code: `    digitalWrite(${pin}, ${levels[i]});`,
    sub: `void ${fn}()`,
    color,
    icon: '⚙️',
    zone: 'functions',
    depth: 1,
  }));
}

function motorFunction(fn: string, prefix: string, levels: [string, string, string, string], last = false): LineSpec[] {
  return [
    { type: `FN_${prefix}_OPEN`, code: `void ${fn}() {`, sub: `void ${fn}()`, color: M_LF, icon: 'ƒ', zone: 'functions' },
    ...motorWrites(fn, prefix, levels),
    { type: `FN_${prefix}_END`, code: '}', sub: `void ${fn}()`, color: MUTED, icon: '⬛', zone: 'functions', blankAfter: !last },
  ];
}

const LINES: LineSpec[] = [
  { type: 'INC_WIRE', code: '#include <Wire.h>', sub: 'I2C library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_SSD1306', code: '#include <Adafruit_SSD1306.h>', sub: 'OLED library', color: '#34d399', icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'DEF_LEFT_SENSOR', code: '#define LEFT_SENSOR_PIN 2', sub: 'Left IR OUT → D2', color: IR_LEFT, icon: '📡', zone: 'variables' },
  { type: 'DEF_RIGHT_SENSOR', code: '#define RIGHT_SENSOR_PIN 3', sub: 'Right IR OUT → D3', color: IR_RIGHT, icon: '📡', zone: 'variables' },
  { type: 'DEF_M_LF', code: '#define MOTOR_LEFT_FORWARD_PIN 4', sub: 'L293D M1a → D4', color: M_LF, icon: '⚙️', zone: 'variables' },
  { type: 'DEF_M_LB', code: '#define MOTOR_LEFT_BACKWARD_PIN 5', sub: 'L293D M1b → D5', color: M_LB, icon: '⚙️', zone: 'variables' },
  { type: 'DEF_M_RF', code: '#define MOTOR_RIGHT_FORWARD_PIN 6', sub: 'L293D M2a → D6', color: M_RF, icon: '⚙️', zone: 'variables' },
  { type: 'DEF_M_RB', code: '#define MOTOR_RIGHT_BACKWARD_PIN 7', sub: 'L293D M2b → D7', color: M_RB, icon: '⚙️', zone: 'variables', blankAfter: true },

  { type: 'DEF_SCREEN_W', code: '#define SCREEN_WIDTH 128', sub: 'OLED width', color: OLED, icon: '🖥️', zone: 'variables' },
  { type: 'DEF_SCREEN_H', code: '#define SCREEN_HEIGHT 64', sub: 'OLED height', color: OLED, icon: '🖥️', zone: 'variables', blankAfter: true },

  { type: 'DISPLAY_OBJ', code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);', sub: 'OLED object', color: OLED, icon: '🖥️', zone: 'variables', blankAfter: true },

  { type: 'VAR_TABLE', code: 'const char* tableNumber = "05";', sub: 'Delivery table', color: ORDER, icon: '🧾', zone: 'variables' },
  { type: 'VAR_CUSTOMER', code: 'const char* customerName = "Aarav";', sub: 'Customer name', color: ORDER, icon: '🧾', zone: 'variables' },
  { type: 'VAR_ORDER', code: 'const char* order = "Veg Pizza";', sub: 'Food order', color: ORDER, icon: '🍕', zone: 'variables', blankAfter: true },

  { type: 'PROTO_FORWARD', code: 'void moveForward();', sub: 'Prototype', color: MUTED, icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_RIGHT', code: 'void turnRight();', sub: 'Prototype', color: MUTED, icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_LEFT', code: 'void turnLeft();', sub: 'Prototype', color: MUTED, icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_STOP', code: 'void stopMotors();', sub: 'Prototype', color: MUTED, icon: 'ƒ', zone: 'variables' },

  { type: 'SERIAL_BEGIN', code: '    Serial.begin(9600);', sub: 'Serial monitor', color: '#94a3b8', icon: '🖨️', zone: 'setup', blankAfter: true },
  { type: 'MODE_LEFT_SENSOR', code: '    pinMode(LEFT_SENSOR_PIN, INPUT);', sub: 'Left IR input', color: IR_LEFT, icon: '📡', zone: 'setup' },
  { type: 'MODE_RIGHT_SENSOR', code: '    pinMode(RIGHT_SENSOR_PIN, INPUT);', sub: 'Right IR input', color: IR_RIGHT, icon: '📡', zone: 'setup' },
  { type: 'MODE_M_LF', code: '    pinMode(MOTOR_LEFT_FORWARD_PIN, OUTPUT);', sub: 'Motor output', color: M_LF, icon: '⚙️', zone: 'setup' },
  { type: 'MODE_M_LB', code: '    pinMode(MOTOR_LEFT_BACKWARD_PIN, OUTPUT);', sub: 'Motor output', color: M_LB, icon: '⚙️', zone: 'setup' },
  { type: 'MODE_M_RF', code: '    pinMode(MOTOR_RIGHT_FORWARD_PIN, OUTPUT);', sub: 'Motor output', color: M_RF, icon: '⚙️', zone: 'setup' },
  { type: 'MODE_M_RB', code: '    pinMode(MOTOR_RIGHT_BACKWARD_PIN, OUTPUT);', sub: 'Motor output', color: M_RB, icon: '⚙️', zone: 'setup', blankAfter: true },
  { type: 'OLED_BEGIN_IF', code: '    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', sub: 'Start the OLED at 0x3C', color: LOGIC, icon: '❓', zone: 'setup' },
  { type: 'OLED_FAIL_PRINT', code: '        Serial.println(F("SSD1306 allocation failed"));', sub: 'Inside if', color: '#94a3b8', icon: '🖨️', zone: 'setup', depth: 1 },
  { type: 'OLED_FAIL_HALT', code: '        for (;;) ;', sub: 'Inside if', color: LOGIC, icon: '🔁', zone: 'setup', depth: 1 },
  { type: 'OLED_BEGIN_END', code: '    }', sub: 'End if', color: MUTED, icon: '⬛', zone: 'setup', blankAfter: true },
  { type: 'SETUP_CLEAR', code: '    display.clearDisplay();', sub: 'Clear the OLED', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_TEXT_SIZE', code: '    display.setTextSize(1);', sub: 'Text size', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_TEXT_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'Text color', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_CURSOR', code: '    display.setCursor(0, 0);', sub: 'Top-left corner', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SHOW_TABLE_LABEL', code: '    display.println(F("Table Number:"));', sub: 'OLED text', color: ORDER, icon: '🧾', zone: 'setup' },
  { type: 'SHOW_TABLE', code: '    display.println(tableNumber);', sub: 'OLED text', color: ORDER, icon: '🧾', zone: 'setup' },
  { type: 'SHOW_CUSTOMER_LABEL', code: '    display.println(F("Customer Name:"));', sub: 'OLED text', color: ORDER, icon: '🧾', zone: 'setup' },
  { type: 'SHOW_CUSTOMER', code: '    display.println(customerName);', sub: 'OLED text', color: ORDER, icon: '🧾', zone: 'setup' },
  { type: 'SHOW_ORDER_LABEL', code: '    display.println(F("Order:"));', sub: 'OLED text', color: ORDER, icon: '🍕', zone: 'setup' },
  { type: 'SHOW_ORDER', code: '    display.println(order);', sub: 'OLED text', color: ORDER, icon: '🍕', zone: 'setup' },
  { type: 'SETUP_DISPLAY', code: '    display.display();', sub: 'Show on the OLED', color: OLED, icon: '🖥️', zone: 'setup' },

  { type: 'READ_LEFT', code: '    bool leftSensor = digitalRead(LEFT_SENSOR_PIN);', sub: 'Read the left IR', color: IR_LEFT, icon: '📡', zone: 'loop' },
  { type: 'READ_RIGHT', code: '    bool rightSensor = digitalRead(RIGHT_SENSOR_PIN);', sub: 'Read the right IR', color: IR_RIGHT, icon: '📡', zone: 'loop', blankAfter: true },
  { type: 'IF_BOTH', code: '    if (leftSensor && rightSensor) {', sub: 'Both sensors on the path', color: LOGIC, icon: '❓', zone: 'loop' },
  { type: 'CALL_FORWARD', code: '        moveForward();', sub: 'Inside if', color: M_LF, icon: '⬆️', zone: 'loop', depth: 1 },
  { type: 'ELSE_IF_LEFT', code: '    } else if (leftSensor && !rightSensor) {', sub: 'Only the left sensor', color: LOGIC, icon: '❓', zone: 'loop' },
  { type: 'CALL_RIGHT', code: '        turnRight();', sub: 'Inside else if', color: M_RF, icon: '↪️', zone: 'loop', depth: 1 },
  { type: 'ELSE_IF_RIGHT', code: '    } else if (!leftSensor && rightSensor) {', sub: 'Only the right sensor', color: LOGIC, icon: '❓', zone: 'loop' },
  { type: 'CALL_LEFT', code: '        turnLeft();', sub: 'Inside else if', color: M_LB, icon: '↩️', zone: 'loop', depth: 1 },
  { type: 'ELSE', code: '    } else {', sub: 'End of the route', color: LOGIC, icon: '❓', zone: 'loop' },
  { type: 'CALL_STOP', code: '        stopMotors();', sub: 'Inside else', color: MUTED, icon: '🛑', zone: 'loop', depth: 1 },
  { type: 'DONE_CLEAR', code: '        display.clearDisplay();', sub: 'Inside else', color: OLED, icon: '🖥️', zone: 'loop', depth: 1 },
  { type: 'DONE_CURSOR', code: '        display.setCursor(0, 0);', sub: 'Inside else', color: OLED, icon: '🖥️', zone: 'loop', depth: 1 },
  { type: 'DONE_DELIVERED', code: '        display.println(F("Order Delivered"));', sub: 'Inside else', color: ORDER, icon: '✅', zone: 'loop', depth: 1 },
  { type: 'DONE_SUCCESS', code: '        display.println(F("Successfully"));', sub: 'Inside else', color: ORDER, icon: '✅', zone: 'loop', depth: 1 },
  { type: 'DONE_DISPLAY', code: '        display.display();', sub: 'Inside else', color: OLED, icon: '🖥️', zone: 'loop', depth: 1 },
  { type: 'DONE_DELAY', code: '        delay(5000);', sub: 'Wait 5 seconds', color: '#38bdf8', icon: '⏱', zone: 'loop', depth: 1 },
  { type: 'IF_END', code: '    }', sub: 'End if', color: MUTED, icon: '⬛', zone: 'loop' },

  ...motorFunction('moveForward', 'FWD', ['HIGH', 'LOW', 'HIGH', 'LOW']),
  ...motorFunction('turnRight', 'RIGHT', ['HIGH', 'LOW', 'LOW', 'LOW']),
  ...motorFunction('turnLeft', 'LEFT', ['LOW', 'LOW', 'HIGH', 'LOW']),
  ...motorFunction('stopMotors', 'STOP', ['LOW', 'LOW', 'LOW', 'LOW'], true),
];

const CODE_BY_TYPE = new Map(LINES.map((line) => [line.type, line.code]));
const BLANK_AFTER = new Set(LINES.filter((line) => line.blankAfter).map((line) => line.type));
const KNOWN_TYPES = new Set(LINES.map((line) => line.type));

function paletteBlock(line: LineSpec) {
  return {
    type: line.type,
    label: line.code.trim(),
    sub: line.sub,
    color: line.color,
    icon: line.icon,
  };
}

const zoneLines = (zone: Zone) => LINES.filter((line) => line.zone === zone);

export const FOOD_DELIVERY_PALETTE: BlockPaletteConfig = {
  variables: zoneLines('variables').map(paletteBlock),
  setup: zoneLines('setup').map(paletteBlock),
  loop: zoneLines('loop').map(paletteBlock),
  functions: zoneLines('functions').map(paletteBlock),
};

const CORRECT_VARIABLES = zoneLines('variables').map((line) => line.type);
const CORRECT_SETUP = zoneLines('setup').map((line) => line.type);
const CORRECT_LOOP = zoneLines('loop').map((line) => line.type);
const CORRECT_FUNCTIONS = zoneLines('functions').map((line) => line.type);

const INDENT_DEPTHS = Object.fromEntries(
  LINES.filter((line) => line.depth).map((line) => [line.type, line.depth as number]),
);

function emitLines(blocks: PlacedBlock[]): string[] {
  return blocks.flatMap((block) => {
    const code = CODE_BY_TYPE.get(block.type);
    if (!code) return [];
    return BLANK_AFTER.has(block.type) ? [code, ''] : [code];
  });
}

/** Compares code text, so identical lines (e.g. the repeated digitalWrite calls) are interchangeable. */
function sameCode(blocks: PlacedBlock[], expected: string[]): boolean {
  const toCode = (type: string) => CODE_BY_TYPE.get(type)?.trim() ?? type;
  return (
    blocks.length === expected.length &&
    blocks.every((block, i) => toCode(block.type) === toCode(expected[i]!))
  );
}

function keepKnown(blocks: PlacedBlock[] | undefined): PlacedBlock[] {
  if (!Array.isArray(blocks)) return [];
  return blocks.filter((block) => KNOWN_TYPES.has(block.type));
}

export function buildFoodDeliveryBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: FOOD_DELIVERY_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if, else if, else, and closing brace is its own line of code.',
    successMessage: options.successMessage,
    themeAccent: '#14b8a6',
    loopZoneColor: '#14b8a6',
    blocksToCode: (setupBlocks, loopBlocks, _threshold, variableBlocks = [], functionBlocks = []) => {
      const variables = emitLines(variableBlocks);
      const setup = emitLines(setupBlocks);
      const loop = emitLines(loopBlocks);
      const functions = emitLines(functionBlocks);
      return [
        ...variables,
        ...(variables.length ? [''] : []),
        'void setup() {',
        ...setup,
        '}',
        '',
        'void loop() {',
        ...loop,
        '}',
        ...(functions.length ? ['', ...functions] : []),
      ].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks = [], functionBlocks = []) => {
      const variablesOk = sameCode(variableBlocks, CORRECT_VARIABLES);
      const setupOk = sameCode(setupBlocks, CORRECT_SETUP);
      const loopOk = sameCode(loopBlocks, CORRECT_LOOP);
      const functionsOk = sameCode(functionBlocks, CORRECT_FUNCTIONS);
      return {
        variablesOk,
        setupOk,
        loopOk,
        functionsOk,
        perfect: variablesOk && setupOk && loopOk && functionsOk,
      };
    },
    completedSolution: {
      variables: CORRECT_VARIABLES,
      setup: CORRECT_SETUP,
      loop: CORRECT_LOOP,
      functions: CORRECT_FUNCTIONS,
    },
    persistProgram: (loopBlocks, threshold, variableBlocks = [], setupBlocks = [], functionBlocks = []) => {
      const empty =
        loopBlocks.length === 0 &&
        variableBlocks.length === 0 &&
        setupBlocks.length === 0 &&
        functionBlocks.length === 0;
      if (empty) return;
      writeFoodDeliveryBlockProgram(
        JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
      );
    },
    clearProgram: () => {
      writeFoodDeliveryBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readFoodDeliveryBlockProgram();
        if (!raw) return null;
        const parsed = JSON.parse(raw) as {
          loopBlocks?: PlacedBlock[];
          threshold?: number;
          variableBlocks?: PlacedBlock[];
          setupBlocks?: PlacedBlock[];
          functionBlocks?: PlacedBlock[];
        };
        if (!Array.isArray(parsed.loopBlocks)) return null;
        return {
          loopBlocks: keepKnown(parsed.loopBlocks),
          threshold: parsed.threshold ?? 0,
          variableBlocks: keepKnown(parsed.variableBlocks),
          setupBlocks: keepKnown(parsed.setupBlocks),
          functionBlocks: keepKnown(parsed.functionBlocks),
        };
      } catch {
        return null;
      }
    },
  };
}
