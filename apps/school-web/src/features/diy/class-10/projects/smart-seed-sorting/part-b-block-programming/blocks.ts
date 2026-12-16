import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readSeedBlockProgram, writeSeedBlockProgram } from '../labProgress';

type Zone = 'variables' | 'setup' | 'loop' | 'functions';

type LineSpec = {
  type: string;
  /** Exact sketch line written into the C++ view. */
  code: string;
  /** Short caption under the line. Function lines share a caption so they group together. */
  sub: string;
  color: string;
  icon: string;
  zone: Zone;
  depth?: number;
  /** Extra blank line after this one, matching the sketch spacing. */
  blankAfter?: boolean;
};

const LINES: LineSpec[] = [
  { type: 'INC_WIRE', code: '#include <Wire.h>', sub: 'I2C library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_GFX', code: '#include <Adafruit_GFX.h>', sub: 'Graphics library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_SSD1306', code: '#include <Adafruit_SSD1306.h>', sub: 'OLED library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_SERVO', code: '#include <Servo.h>', sub: 'Servo library', color: '#34d399', icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'DEF_S0', code: '#define S0_PIN 4', sub: 'Color sensor S0 → D4', color: '#ef5350', icon: '🎨', zone: 'variables' },
  { type: 'DEF_S1', code: '#define S1_PIN 5', sub: 'Color sensor S1 → D5', color: '#ff7043', icon: '🎨', zone: 'variables' },
  { type: 'DEF_S2', code: '#define S2_PIN 6', sub: 'Color sensor S2 → D6', color: '#ffa726', icon: '🎨', zone: 'variables' },
  { type: 'DEF_S3', code: '#define S3_PIN 7', sub: 'Color sensor S3 → D7', color: '#fdd835', icon: '🎨', zone: 'variables' },
  { type: 'DEF_OUT', code: '#define OUT_PIN 2', sub: 'Color sensor OUT → D2', color: '#29b6f6', icon: '🎨', zone: 'variables' },
  { type: 'DEF_LED', code: '#define LED_PIN 10', sub: 'LED long leg → D10', color: '#ffd740', icon: '💡', zone: 'variables' },
  { type: 'DEF_BUZZER', code: '#define BUZZER_PIN 11', sub: 'Buzzer + → D11', color: '#ff9800', icon: '🔔', zone: 'variables' },
  { type: 'DEF_SERVO', code: '#define SERVO_PIN 9', sub: 'Servo signal → D9', color: '#69f0ae', icon: '⚙️', zone: 'variables', blankAfter: true },

  { type: 'DEF_WIDTH', code: '#define SCREEN_WIDTH 128', sub: 'OLED width', color: '#80cbc4', icon: '📺', zone: 'variables' },
  { type: 'DEF_HEIGHT', code: '#define SCREEN_HEIGHT 64', sub: 'OLED height', color: '#80cbc4', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'OLED_OBJ', code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);', sub: 'OLED on A4 / A5', color: '#ce93d8', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'SERVO_OBJ', code: 'Servo myServo;', sub: 'Sorting gate', color: '#69f0ae', icon: '⚙️', zone: 'variables', blankAfter: true },

  { type: 'PROTO_DETECT', code: 'void detectColor();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_SORT', code: 'void sortSeed(int color);', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_DISPLAY', code: 'void displayInfo(const char* info);', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_FEEDBACK', code: 'void feedback();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },

  { type: 'SERIAL_BEGIN', code: '    Serial.begin(9600);', sub: 'Serial monitor', color: '#38bdf8', icon: '📡', zone: 'setup', blankAfter: true },
  { type: 'PIN_S0', code: '    pinMode(S0_PIN, OUTPUT);', sub: 'D4', color: '#ef5350', icon: '📌', zone: 'setup' },
  { type: 'PIN_S1', code: '    pinMode(S1_PIN, OUTPUT);', sub: 'D5', color: '#ff7043', icon: '📌', zone: 'setup' },
  { type: 'PIN_S2', code: '    pinMode(S2_PIN, OUTPUT);', sub: 'D6', color: '#ffa726', icon: '📌', zone: 'setup' },
  { type: 'PIN_S3', code: '    pinMode(S3_PIN, OUTPUT);', sub: 'D7', color: '#fdd835', icon: '📌', zone: 'setup' },
  { type: 'PIN_OUT', code: '    pinMode(OUT_PIN, INPUT);', sub: 'D2', color: '#29b6f6', icon: '📥', zone: 'setup' },
  { type: 'PIN_LED', code: '    pinMode(LED_PIN, OUTPUT);', sub: 'D10', color: '#ffd740', icon: '💡', zone: 'setup' },
  { type: 'PIN_BUZZER', code: '    pinMode(BUZZER_PIN, OUTPUT);', sub: 'D11', color: '#ff9800', icon: '🔔', zone: 'setup', blankAfter: true },
  { type: 'OLED_IF', code: '    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'setup' },
  { type: 'OLED_FAIL', code: '        Serial.println(F("SSD1306 allocation failed"));', sub: 'Inside if', color: '#f97316', icon: '⚠️', zone: 'setup', depth: 1 },
  { type: 'OLED_HALT', code: '        for (;;) ;', sub: 'Inside if', color: '#f97316', icon: '⛔', zone: 'setup', depth: 1 },
  { type: 'OLED_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'setup', blankAfter: true },
  { type: 'OLED_CLEAR', code: '    display.clearDisplay();', sub: 'Clear OLED', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_SHOW', code: '    display.display();', sub: 'Refresh OLED', color: '#80cbc4', icon: '📺', zone: 'setup', blankAfter: true },
  { type: 'SERVO_ATTACH', code: '    myServo.attach(SERVO_PIN);', sub: 'Gate on D9', color: '#69f0ae', icon: '⚙️', zone: 'setup', blankAfter: true },
  { type: 'SCALE_S0', code: '    digitalWrite(S0_PIN, HIGH);', sub: 'Frequency 20%', color: '#22c55e', icon: '⚙️', zone: 'setup' },
  { type: 'SCALE_S1', code: '    digitalWrite(S1_PIN, LOW);', sub: 'Frequency 20%', color: '#22c55e', icon: '⚙️', zone: 'setup' },

  { type: 'CALL_DETECT', code: '    detectColor();', sub: 'Read and sort one seed', color: '#22c55e', icon: '🌱', zone: 'loop' },
  { type: 'DELAY_READ', code: '    delay(1000);', sub: 'Wait between seeds', color: '#38bdf8', icon: '⏱', zone: 'loop' },

  { type: 'FN_DETECT_OPEN', code: 'void detectColor() {', sub: 'void detectColor()', color: '#22c55e', icon: 'ƒ', zone: 'functions' },
  { type: 'RED_S2_LOW', code: '    digitalWrite(S2_PIN, LOW);', sub: 'void detectColor()', color: '#ef5350', icon: '🎨', zone: 'functions', depth: 1 },
  { type: 'RED_S3_LOW', code: '    digitalWrite(S3_PIN, LOW);', sub: 'void detectColor()', color: '#ef5350', icon: '🎨', zone: 'functions', depth: 1 },
  { type: 'RED_PULSE', code: '    int red = pulseIn(OUT_PIN, LOW);', sub: 'void detectColor()', color: '#ef5350', icon: '🎨', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'GREEN_S2_HIGH', code: '    digitalWrite(S2_PIN, HIGH);', sub: 'void detectColor()', color: '#66bb6a', icon: '🎨', zone: 'functions', depth: 1 },
  { type: 'GREEN_S3_HIGH', code: '    digitalWrite(S3_PIN, HIGH);', sub: 'void detectColor()', color: '#66bb6a', icon: '🎨', zone: 'functions', depth: 1 },
  { type: 'GREEN_PULSE', code: '    int green = pulseIn(OUT_PIN, LOW);', sub: 'void detectColor()', color: '#66bb6a', icon: '🎨', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'BLUE_S2_LOW', code: '    digitalWrite(S2_PIN, LOW);', sub: 'void detectColor()', color: '#42a5f5', icon: '🎨', zone: 'functions', depth: 1 },
  { type: 'BLUE_S3_HIGH', code: '    digitalWrite(S3_PIN, HIGH);', sub: 'void detectColor()', color: '#42a5f5', icon: '🎨', zone: 'functions', depth: 1 },
  { type: 'BLUE_PULSE', code: '    int blue = pulseIn(OUT_PIN, LOW);', sub: 'void detectColor()', color: '#42a5f5', icon: '🎨', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'COLOR_INIT', code: '    int color = 0;', sub: 'void detectColor()', color: '#64748b', icon: '🎨', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'IF_RED', code: '    if (red < green && red < blue) {', sub: 'void detectColor()', color: '#f59e0b', icon: '❓', zone: 'functions', depth: 1 },
  { type: 'SET_RED', code: '        color = 1;', sub: 'void detectColor()', color: '#ef5350', icon: '🔴', zone: 'functions', depth: 2 },
  { type: 'ELIF_GREEN', code: '    } else if (green < red && green < blue) {', sub: 'void detectColor()', color: '#f59e0b', icon: '❓', zone: 'functions', depth: 1 },
  { type: 'SET_GREEN', code: '        color = 2;', sub: 'void detectColor()', color: '#66bb6a', icon: '🟢', zone: 'functions', depth: 2 },
  { type: 'ELIF_BLUE', code: '    } else if (blue < red && blue < green) {', sub: 'void detectColor()', color: '#f59e0b', icon: '❓', zone: 'functions', depth: 1 },
  { type: 'SET_BLUE', code: '        color = 3;', sub: 'void detectColor()', color: '#42a5f5', icon: '🔵', zone: 'functions', depth: 2 },
  { type: 'IF_END', code: '    }', sub: 'void detectColor()', color: '#64748b', icon: '⬛', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'CALL_SORT', code: '    sortSeed(color);', sub: 'void detectColor()', color: '#69f0ae', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'CALL_FEEDBACK', code: '    feedback();', sub: 'void detectColor()', color: '#ff9800', icon: '🔔', zone: 'functions', depth: 1 },
  { type: 'FN_DETECT_END', code: '}', sub: 'void detectColor()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_SORT_OPEN', code: 'void sortSeed(int color) {', sub: 'void sortSeed(int color)', color: '#69f0ae', icon: 'ƒ', zone: 'functions' },
  { type: 'SWITCH_OPEN', code: '    switch (color) {', sub: 'void sortSeed(int color)', color: '#f59e0b', icon: '❓', zone: 'functions', depth: 1 },
  { type: 'CASE_1', code: '        case 1:', sub: 'void sortSeed(int color)', color: '#ef5350', icon: '1️⃣', zone: 'functions', depth: 2 },
  { type: 'DISP_RED', code: '            displayInfo("Red Seed");', sub: 'void sortSeed(int color)', color: '#ef5350', icon: '📺', zone: 'functions', depth: 3 },
  { type: 'SERVO_RED', code: '            myServo.write(0);', sub: 'void sortSeed(int color)', color: '#ef5350', icon: '⚙️', zone: 'functions', depth: 3 },
  { type: 'BREAK_1', code: '            break;', sub: 'void sortSeed(int color)', color: '#64748b', icon: '⬛', zone: 'functions', depth: 3, blankAfter: true },
  { type: 'CASE_2', code: '        case 2:', sub: 'void sortSeed(int color)', color: '#66bb6a', icon: '2️⃣', zone: 'functions', depth: 2 },
  { type: 'DISP_GREEN', code: '            displayInfo("Green Seed");', sub: 'void sortSeed(int color)', color: '#66bb6a', icon: '📺', zone: 'functions', depth: 3 },
  { type: 'SERVO_GREEN', code: '            myServo.write(90);', sub: 'void sortSeed(int color)', color: '#66bb6a', icon: '⚙️', zone: 'functions', depth: 3 },
  { type: 'BREAK_2', code: '            break;', sub: 'void sortSeed(int color)', color: '#64748b', icon: '⬛', zone: 'functions', depth: 3, blankAfter: true },
  { type: 'CASE_3', code: '        case 3:', sub: 'void sortSeed(int color)', color: '#42a5f5', icon: '3️⃣', zone: 'functions', depth: 2 },
  { type: 'DISP_BLUE', code: '            displayInfo("Blue Seed");', sub: 'void sortSeed(int color)', color: '#42a5f5', icon: '📺', zone: 'functions', depth: 3 },
  { type: 'SERVO_BLUE', code: '            myServo.write(180);', sub: 'void sortSeed(int color)', color: '#42a5f5', icon: '⚙️', zone: 'functions', depth: 3 },
  { type: 'BREAK_3', code: '            break;', sub: 'void sortSeed(int color)', color: '#64748b', icon: '⬛', zone: 'functions', depth: 3, blankAfter: true },
  { type: 'DEFAULT', code: '        default:', sub: 'void sortSeed(int color)', color: '#64748b', icon: '❓', zone: 'functions', depth: 2 },
  { type: 'DISP_UNKNOWN', code: '            displayInfo("Unknown");', sub: 'void sortSeed(int color)', color: '#64748b', icon: '📺', zone: 'functions', depth: 3 },
  { type: 'RETURN_UNKNOWN', code: '            return;', sub: 'void sortSeed(int color)', color: '#64748b', icon: '↩', zone: 'functions', depth: 3 },
  { type: 'SWITCH_END', code: '    }', sub: 'void sortSeed(int color)', color: '#64748b', icon: '⬛', zone: 'functions', depth: 1 },
  { type: 'FN_SORT_END', code: '}', sub: 'void sortSeed(int color)', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_DISPLAY_OPEN', code: 'void displayInfo(const char* info) {', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: 'ƒ', zone: 'functions' },
  { type: 'DISP_CLEAR', code: '    display.clearDisplay();', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DISP_SIZE', code: '    display.setTextSize(1);', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DISP_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DISP_CURSOR', code: '    display.setCursor(0, 0);', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DISP_PRINT', code: '    display.println(info);', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DISP_SHOW', code: '    display.display();', sub: 'void displayInfo(const char* info)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'FN_DISPLAY_END', code: '}', sub: 'void displayInfo(const char* info)', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_FEEDBACK_OPEN', code: 'void feedback() {', sub: 'void feedback()', color: '#ff9800', icon: 'ƒ', zone: 'functions' },
  { type: 'LED_ON', code: '    digitalWrite(LED_PIN, HIGH);', sub: 'void feedback()', color: '#ffd740', icon: '💡', zone: 'functions', depth: 1 },
  { type: 'BUZZ', code: '    tone(BUZZER_PIN, 1000, 200);', sub: 'void feedback()', color: '#ff9800', icon: '🔔', zone: 'functions', depth: 1 },
  { type: 'WAIT_SORT', code: '    delay(500);', sub: 'void feedback()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 1 },
  { type: 'LED_OFF', code: '    digitalWrite(LED_PIN, LOW);', sub: 'void feedback()', color: '#64748b', icon: '💡', zone: 'functions', depth: 1 },
  { type: 'FN_FEEDBACK_END', code: '}', sub: 'void feedback()', color: '#64748b', icon: '⬛', zone: 'functions' },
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

export const SMART_SEED_PALETTE: BlockPaletteConfig = {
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

export function buildSmartSeedSortingBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: SMART_SEED_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if / else if and each case (1, 2, 3, default) is its own line.',
    successMessage: options.successMessage,
    themeAccent: '#43a047',
    loopZoneColor: '#43a047',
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
      writeSeedBlockProgram(
        JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
      );
    },
    clearProgram: () => {
      writeSeedBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readSeedBlockProgram();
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
