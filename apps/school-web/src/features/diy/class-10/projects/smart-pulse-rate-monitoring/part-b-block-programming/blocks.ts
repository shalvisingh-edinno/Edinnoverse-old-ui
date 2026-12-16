import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readPulseBlockProgram, writePulseBlockProgram } from '../labProgress';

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

const LIB = '#34d399';
const IR = '#ab47bc';
const PULSE = '#e11d48';
const OLED = '#26a69a';
const LED = '#f59e0b';
const BUZZER = '#ef6c00';
const LOGIC = '#f97316';
const MUTED = '#64748b';
const TIMER = '#38bdf8';

const LINES: LineSpec[] = [
  { type: 'INC_WIRE', code: '#include <Wire.h>', sub: 'I2C library', color: LIB, icon: '📚', zone: 'variables' },
  { type: 'INC_GFX', code: '#include <Adafruit_GFX.h>', sub: 'Graphics library', color: LIB, icon: '📚', zone: 'variables' },
  { type: 'INC_SSD1306', code: '#include <Adafruit_SSD1306.h>', sub: 'OLED library', color: LIB, icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'DEF_SCREEN_W', code: '#define SCREEN_WIDTH 128', sub: 'OLED width', color: OLED, icon: '🖥️', zone: 'variables' },
  { type: 'DEF_SCREEN_H', code: '#define SCREEN_HEIGHT 64', sub: 'OLED height', color: OLED, icon: '🖥️', zone: 'variables' },
  { type: 'DEF_OLED_RESET', code: '#define OLED_RESET -1', sub: 'No reset pin', color: OLED, icon: '🖥️', zone: 'variables', blankAfter: true },

  { type: 'DISPLAY_OBJ', code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);', sub: 'OLED object', color: OLED, icon: '🖥️', zone: 'variables', blankAfter: true },

  { type: 'PIN_IR', code: 'const int irSensorPin = 2;', sub: 'IR OUT → D2', color: IR, icon: '📡', zone: 'variables' },
  { type: 'PIN_PULSE', code: 'const int pulseSensorPin = A0;', sub: 'Pulse signal → A0', color: PULSE, icon: '💓', zone: 'variables' },
  { type: 'PIN_LED', code: 'const int ledPin = 8;', sub: 'LED long leg → D8', color: LED, icon: '💡', zone: 'variables' },
  { type: 'PIN_BUZZER', code: 'const int buzzerPin = 9;', sub: 'Buzzer + → D9', color: BUZZER, icon: '🔊', zone: 'variables', blankAfter: true },

  { type: 'VAR_LAPS', code: 'volatile int lapCount = 0;', sub: 'Laps counted', color: IR, icon: '🔢', zone: 'variables' },
  { type: 'VAR_PULSE', code: 'int pulseRate = 0;', sub: 'Pulse reading', color: PULSE, icon: '💓', zone: 'variables' },
  { type: 'VAR_LIMIT', code: 'const int safePulseLimit = 100;', sub: 'Alert above 100 BPM', color: PULSE, icon: '⚠️', zone: 'variables', blankAfter: true },

  { type: 'PROTO_COUNT_LAP', code: 'void countLap();', sub: 'Prototype', color: MUTED, icon: 'ƒ', zone: 'variables' },

  { type: 'MODE_IR', code: '    pinMode(irSensorPin, INPUT);', sub: 'IR input', color: IR, icon: '📡', zone: 'setup' },
  { type: 'MODE_LED', code: '    pinMode(ledPin, OUTPUT);', sub: 'LED output', color: LED, icon: '💡', zone: 'setup' },
  { type: 'MODE_BUZZER', code: '    pinMode(buzzerPin, OUTPUT);', sub: 'Buzzer output', color: BUZZER, icon: '🔊', zone: 'setup', blankAfter: true },
  { type: 'ATTACH_INTERRUPT', code: '    attachInterrupt(digitalPinToInterrupt(irSensorPin), countLap, RISING);', sub: 'Count a lap on each pass', color: IR, icon: '⚡', zone: 'setup', blankAfter: true },
  { type: 'OLED_BEGIN_IF', code: '    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', sub: 'Start the OLED at 0x3C', color: LOGIC, icon: '❓', zone: 'setup' },
  { type: 'OLED_FAIL_HALT', code: '        for (;;) ;', sub: 'Inside if', color: LOGIC, icon: '🔁', zone: 'setup', depth: 1 },
  { type: 'OLED_BEGIN_END', code: '    }', sub: 'End if', color: MUTED, icon: '⬛', zone: 'setup', blankAfter: true },
  { type: 'SETUP_CLEAR', code: '    display.clearDisplay();', sub: 'Clear the OLED', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_TEXT_SIZE', code: '    display.setTextSize(1);', sub: 'Text size', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_TEXT_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'Text color', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_CURSOR', code: '    display.setCursor(0, 0);', sub: 'Top-left corner', color: OLED, icon: '🖥️', zone: 'setup' },
  { type: 'SETUP_DISPLAY', code: '    display.display();', sub: 'Show on the OLED', color: OLED, icon: '🖥️', zone: 'setup' },

  { type: 'READ_PULSE', code: '    pulseRate = analogRead(pulseSensorPin);', sub: 'Read A0 (0–1023)', color: PULSE, icon: '💓', zone: 'loop' },
  { type: 'MAP_PULSE', code: '    pulseRate = map(pulseRate, 0, 1023, 60, 120);', sub: 'Map to 60–120 BPM', color: PULSE, icon: '📈', zone: 'loop', blankAfter: true },
  { type: 'LOOP_CLEAR', code: '    display.clearDisplay();', sub: 'Clear the OLED', color: OLED, icon: '🖥️', zone: 'loop' },
  { type: 'LOOP_CURSOR', code: '    display.setCursor(0, 0);', sub: 'Top-left corner', color: OLED, icon: '🖥️', zone: 'loop' },
  { type: 'PRINT_LAPS_LABEL', code: '    display.print("Laps Completed: ");', sub: 'OLED text', color: IR, icon: '🔢', zone: 'loop' },
  { type: 'PRINT_LAPS', code: '    display.println(lapCount);', sub: 'OLED text', color: IR, icon: '🔢', zone: 'loop' },
  { type: 'PRINT_PULSE_LABEL', code: '    display.print("Pulse Rate: ");', sub: 'OLED text', color: PULSE, icon: '💓', zone: 'loop' },
  { type: 'PRINT_PULSE', code: '    display.print(pulseRate);', sub: 'OLED text', color: PULSE, icon: '💓', zone: 'loop' },
  { type: 'PRINT_BPM', code: '    display.println(" BPM");', sub: 'OLED text', color: PULSE, icon: '💓', zone: 'loop' },
  { type: 'LOOP_DISPLAY', code: '    display.display();', sub: 'Show on the OLED', color: OLED, icon: '🖥️', zone: 'loop', blankAfter: true },
  { type: 'IF_HIGH_PULSE', code: '    if (pulseRate > safePulseLimit) {', sub: 'Pulse above the safe limit', color: LOGIC, icon: '❓', zone: 'loop' },
  { type: 'ALERT_LED_ON', code: '        digitalWrite(ledPin, HIGH);', sub: 'Inside if', color: LED, icon: '💡', zone: 'loop', depth: 1 },
  { type: 'ALERT_BUZZER_ON', code: '        digitalWrite(buzzerPin, HIGH);', sub: 'Inside if', color: BUZZER, icon: '🔊', zone: 'loop', depth: 1 },
  { type: 'ELSE', code: '    } else {', sub: 'Pulse within the limit', color: LOGIC, icon: '❓', zone: 'loop' },
  { type: 'ALERT_LED_OFF', code: '        digitalWrite(ledPin, LOW);', sub: 'Inside else', color: LED, icon: '💡', zone: 'loop', depth: 1 },
  { type: 'ALERT_BUZZER_OFF', code: '        digitalWrite(buzzerPin, LOW);', sub: 'Inside else', color: BUZZER, icon: '🔊', zone: 'loop', depth: 1 },
  { type: 'IF_END', code: '    }', sub: 'End if', color: MUTED, icon: '⬛', zone: 'loop', blankAfter: true },
  { type: 'LOOP_DELAY', code: '    delay(1000);', sub: 'Wait 1 second', color: TIMER, icon: '⏱', zone: 'loop' },

  { type: 'FN_COUNT_LAP_OPEN', code: 'void countLap() {', sub: 'void countLap()', color: IR, icon: 'ƒ', zone: 'functions' },
  { type: 'FN_LAP_INCREMENT', code: '    lapCount++;', sub: 'void countLap()', color: IR, icon: '➕', zone: 'functions', depth: 1 },
  { type: 'FN_COUNT_LAP_END', code: '}', sub: 'void countLap()', color: MUTED, icon: '⬛', zone: 'functions' },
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

export const PULSE_RATE_PALETTE: BlockPaletteConfig = {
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

/** Compares code text, so identical lines are interchangeable. */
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

export function buildSmartPulseRateBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: PULSE_RATE_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if, else, and closing brace is its own line of code.',
    successMessage: options.successMessage,
    themeAccent: '#e11d48',
    loopZoneColor: '#e11d48',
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
      writePulseBlockProgram(
        JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
      );
    },
    clearProgram: () => {
      writePulseBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readPulseBlockProgram();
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
