import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readWiperBlockProgram, writeWiperBlockProgram } from '../labProgress';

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

const LINES: LineSpec[] = [
  { type: 'INC_SERVO', code: '#include <Servo.h>', sub: 'Servo library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_WIRE', code: '#include <Wire.h>', sub: 'I2C library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_SSD1306', code: '#include <Adafruit_SSD1306.h>', sub: 'OLED library', color: '#34d399', icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'DEF_WIDTH', code: '#define SCREEN_WIDTH 128', sub: 'OLED width', color: '#80cbc4', icon: '📺', zone: 'variables' },
  { type: 'DEF_HEIGHT', code: '#define SCREEN_HEIGHT 64', sub: 'OLED height', color: '#80cbc4', icon: '📺', zone: 'variables' },
  { type: 'DEF_RESET', code: '#define OLED_RESET -1', sub: 'OLED reset pin', color: '#80cbc4', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'OLED_OBJ', code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);', sub: 'OLED on A4 / A5', color: '#ce93d8', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'SERVO_LEFT', code: 'Servo leftWiper;', sub: 'Left wiper', color: '#69f0ae', icon: '⚙️', zone: 'variables' },
  { type: 'SERVO_RIGHT', code: 'Servo rightWiper;', sub: 'Right wiper', color: '#4ade80', icon: '⚙️', zone: 'variables', blankAfter: true },

  { type: 'PIN_RAIN', code: 'const int rainSensorPin = A0;', sub: 'Rain sensor A0', color: '#38bdf8', icon: '🌧️', zone: 'variables' },
  { type: 'PIN_LEFT', code: 'const int leftWiperPin = 9;', sub: 'Left signal → D9', color: '#69f0ae', icon: '⚙️', zone: 'variables' },
  { type: 'PIN_RIGHT', code: 'const int rightWiperPin = 10;', sub: 'Right signal → D10', color: '#4ade80', icon: '⚙️', zone: 'variables' },
  { type: 'PIN_THRESHOLD', code: 'const int rainThreshold = 500;', sub: 'Rain threshold', color: '#38bdf8', icon: '🌧️', zone: 'variables', blankAfter: true },

  { type: 'PROTO_ACTIVATE', code: 'void activateWipers();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_STOP', code: 'void stopWipers();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },

  { type: 'SERIAL_BEGIN', code: '    Serial.begin(9600);', sub: 'Serial monitor', color: '#38bdf8', icon: '📡', zone: 'setup' },
  { type: 'ATTACH_LEFT', code: '    leftWiper.attach(leftWiperPin);', sub: 'Left wiper on D9', color: '#69f0ae', icon: '⚙️', zone: 'setup' },
  { type: 'ATTACH_RIGHT', code: '    rightWiper.attach(rightWiperPin);', sub: 'Right wiper on D10', color: '#4ade80', icon: '⚙️', zone: 'setup', blankAfter: true },
  { type: 'OLED_IF', code: '    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'setup' },
  { type: 'OLED_FAIL', code: '        Serial.println(F("SSD1306 allocation failed"));', sub: 'Inside if', color: '#f97316', icon: '⚠️', zone: 'setup', depth: 1 },
  { type: 'OLED_HALT', code: '        for (;;) ;', sub: 'Inside if', color: '#f97316', icon: '⛔', zone: 'setup', depth: 1 },
  { type: 'OLED_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'setup', blankAfter: true },
  { type: 'OLED_CLEAR', code: '    display.clearDisplay();', sub: 'Clear OLED', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_SIZE', code: '    display.setTextSize(1);', sub: 'Text size', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'Text color', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_CURSOR', code: '    display.setCursor(0, 0);', sub: 'Cursor', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_SHOW', code: '    display.display();', sub: 'Refresh OLED', color: '#80cbc4', icon: '📺', zone: 'setup', blankAfter: true },
  { type: 'SETUP_STOP', code: '    stopWipers();', sub: 'Rest both wipers', color: '#64748b', icon: '🛑', zone: 'setup' },

  { type: 'LOOP_READ', code: '    int rainValue = analogRead(rainSensorPin);', sub: 'Read the rain sensor', color: '#38bdf8', icon: '🌧️', zone: 'loop', blankAfter: true },
  { type: 'LOOP_PRINT', code: '    Serial.print("Rain Sensor Value: ");', sub: 'Serial label', color: '#38bdf8', icon: '📡', zone: 'loop' },
  { type: 'LOOP_PRINTLN', code: '    Serial.println(rainValue);', sub: 'Serial value', color: '#38bdf8', icon: '📡', zone: 'loop', blankAfter: true },
  { type: 'LOOP_IF', code: '    if (rainValue < rainThreshold) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'DRY_CLEAR', code: '        display.clearDisplay();', sub: 'Inside if', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'DRY_CURSOR', code: '        display.setCursor(0, 0);', sub: 'Inside if', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'DRY_TEXT', code: '        display.println("No Rain Detected");', sub: 'Inside if', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'DRY_SHOW', code: '        display.display();', sub: 'Inside if', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'DRY_STOP', code: '        stopWipers();', sub: 'Inside if', color: '#64748b', icon: '🛑', zone: 'loop', depth: 1 },
  { type: 'LOOP_ELSE', code: '    } else {', sub: 'Else', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'WET_CLEAR', code: '        display.clearDisplay();', sub: 'Inside else', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'WET_CURSOR', code: '        display.setCursor(0, 0);', sub: 'Inside else', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'WET_TEXT', code: '        display.println("Rain Detected");', sub: 'Inside else', color: '#38bdf8', icon: '🌧️', zone: 'loop', depth: 1 },
  { type: 'WET_ON', code: '        display.println("Wipers ON");', sub: 'Inside else', color: '#69f0ae', icon: '⚙️', zone: 'loop', depth: 1 },
  { type: 'WET_SHOW', code: '        display.display();', sub: 'Inside else', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'WET_MOVE', code: '        activateWipers();', sub: 'Inside else', color: '#69f0ae', icon: '⚙️', zone: 'loop', depth: 1 },
  { type: 'LOOP_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'loop', blankAfter: true },
  { type: 'LOOP_DELAY', code: '    delay(1000);', sub: 'Wait before the next read', color: '#38bdf8', icon: '⏱', zone: 'loop' },

  { type: 'FN_ACT_OPEN', code: 'void activateWipers() {', sub: 'void activateWipers()', color: '#69f0ae', icon: 'ƒ', zone: 'functions' },
  { type: 'SWEEP_FOR', code: '    for (int pos = 0; pos <= 180; pos += 1) {', sub: 'void activateWipers()', color: '#f59e0b', icon: '🔁', zone: 'functions', depth: 1 },
  { type: 'SWEEP_LEFT', code: '        leftWiper.write(pos);', sub: 'void activateWipers()', color: '#69f0ae', icon: '⚙️', zone: 'functions', depth: 2 },
  { type: 'SWEEP_RIGHT', code: '        rightWiper.write(180 - pos);', sub: 'void activateWipers()', color: '#4ade80', icon: '⚙️', zone: 'functions', depth: 2 },
  { type: 'SWEEP_DELAY', code: '        delay(15);', sub: 'void activateWipers()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 2 },
  { type: 'SWEEP_END', code: '    }', sub: 'void activateWipers()', color: '#64748b', icon: '⬛', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'RETURN_FOR', code: '    for (int pos = 180; pos >= 0; pos -= 1) {', sub: 'void activateWipers()', color: '#f59e0b', icon: '🔁', zone: 'functions', depth: 1 },
  { type: 'RETURN_LEFT', code: '        leftWiper.write(pos);', sub: 'void activateWipers()', color: '#69f0ae', icon: '⚙️', zone: 'functions', depth: 2 },
  { type: 'RETURN_RIGHT', code: '        rightWiper.write(180 - pos);', sub: 'void activateWipers()', color: '#4ade80', icon: '⚙️', zone: 'functions', depth: 2 },
  { type: 'RETURN_DELAY', code: '        delay(15);', sub: 'void activateWipers()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 2 },
  { type: 'RETURN_END', code: '    }', sub: 'void activateWipers()', color: '#64748b', icon: '⬛', zone: 'functions', depth: 1 },
  { type: 'FN_ACT_END', code: '}', sub: 'void activateWipers()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_STOP_OPEN', code: 'void stopWipers() {', sub: 'void stopWipers()', color: '#64748b', icon: 'ƒ', zone: 'functions' },
  { type: 'STOP_LEFT', code: '    leftWiper.write(0);', sub: 'void stopWipers()', color: '#69f0ae', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_RIGHT', code: '    rightWiper.write(0);', sub: 'void stopWipers()', color: '#4ade80', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FN_STOP_END', code: '}', sub: 'void stopWipers()', color: '#64748b', icon: '⬛', zone: 'functions' },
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

export const SMART_WIPER_PALETTE: BlockPaletteConfig = {
  variables: LINES.filter((line) => line.zone === 'variables').map(paletteBlock),
  setup: LINES.filter((line) => line.zone === 'setup').map(paletteBlock),
  loop: LINES.filter((line) => line.zone === 'loop').map(paletteBlock),
  functions: LINES.filter((line) => line.zone === 'functions').map(paletteBlock),
};

const CORRECT_VARIABLES = LINES.filter((line) => line.zone === 'variables').map((line) => line.type);
const CORRECT_SETUP = LINES.filter((line) => line.zone === 'setup').map((line) => line.type);
const CORRECT_LOOP = LINES.filter((line) => line.zone === 'loop').map((line) => line.type);
const CORRECT_FUNCTIONS = LINES.filter((line) => line.zone === 'functions').map((line) => line.type);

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

function sameOrder(blocks: PlacedBlock[], expected: string[]): boolean {
  return blocks.map((block) => block.type).join(',') === expected.join(',');
}

function keepKnown(blocks: PlacedBlock[] | undefined): PlacedBlock[] {
  if (!Array.isArray(blocks)) return [];
  return blocks.filter((block) => KNOWN_TYPES.has(block.type));
}

export function buildSmartCarWiperBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: SMART_WIPER_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if, else, and for-loop line is its own line of code.',
    successMessage: options.successMessage,
    themeAccent: '#f97316',
    loopZoneColor: '#f97316',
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
      const variablesOk = sameOrder(variableBlocks, CORRECT_VARIABLES);
      const setupOk = sameOrder(setupBlocks, CORRECT_SETUP);
      const loopOk = sameOrder(loopBlocks, CORRECT_LOOP);
      const functionsOk = sameOrder(functionBlocks, CORRECT_FUNCTIONS);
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
      writeWiperBlockProgram(
        JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
      );
    },
    clearProgram: () => {
      writeWiperBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readWiperBlockProgram();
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
