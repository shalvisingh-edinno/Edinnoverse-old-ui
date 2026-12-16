import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readFloorBlockProgram, writeFloorBlockProgram } from '../labProgress';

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
  { type: 'INC_WIRE', code: '#include <Wire.h>', sub: 'I2C library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_GFX', code: '#include <Adafruit_GFX.h>', sub: 'Graphics library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_SSD1306', code: '#include <Adafruit_SSD1306.h>', sub: 'OLED library', color: '#34d399', icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'DEF_TRIG', code: '#define TRIG_PIN 9', sub: 'Ultrasonic Trig → D9', color: '#ab47bc', icon: '📡', zone: 'variables' },
  { type: 'DEF_ECHO', code: '#define ECHO_PIN 10', sub: 'Ultrasonic Echo → D10', color: '#1e88e5', icon: '📡', zone: 'variables' },
  { type: 'DEF_LED', code: '#define LED_PIN 11', sub: 'LED long leg → D11', color: '#ffd740', icon: '💡', zone: 'variables' },
  { type: 'DEF_BUZZER', code: '#define BUZZER_PIN 12', sub: 'Buzzer + → D12', color: '#ff9800', icon: '🔔', zone: 'variables' },
  { type: 'DEF_IN1', code: '#define MOTOR_IN1 2', sub: 'L293D M1a → D2', color: '#22c55e', icon: '⚙️', zone: 'variables' },
  { type: 'DEF_IN2', code: '#define MOTOR_IN2 3', sub: 'L293D M1b → D3', color: '#4ade80', icon: '⚙️', zone: 'variables' },
  { type: 'DEF_IN3', code: '#define MOTOR_IN3 4', sub: 'L293D M2a → D4', color: '#38bdf8', icon: '⚙️', zone: 'variables' },
  { type: 'DEF_IN4', code: '#define MOTOR_IN4 5', sub: 'L293D M2b → D5', color: '#7dd3fc', icon: '⚙️', zone: 'variables', blankAfter: true },

  { type: 'DEF_WIDTH', code: '#define SCREEN_WIDTH 128', sub: 'OLED width', color: '#80cbc4', icon: '📺', zone: 'variables' },
  { type: 'DEF_HEIGHT', code: '#define SCREEN_HEIGHT 64', sub: 'OLED height', color: '#80cbc4', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'OLED_OBJ', code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);', sub: 'OLED on A4 / A5', color: '#ce93d8', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'VAR_DURATION', code: 'long duration;', sub: 'Echo pulse time', color: '#64748b', icon: '📦', zone: 'variables' },
  { type: 'VAR_DISTANCE', code: 'int distance;', sub: 'Distance in cm', color: '#64748b', icon: '📦', zone: 'variables' },

  { type: 'PIN_TRIG', code: '    pinMode(TRIG_PIN, OUTPUT);', sub: 'D9', color: '#ab47bc', icon: '📌', zone: 'setup' },
  { type: 'PIN_ECHO', code: '    pinMode(ECHO_PIN, INPUT);', sub: 'D10', color: '#1e88e5', icon: '📥', zone: 'setup' },
  { type: 'PIN_LED', code: '    pinMode(LED_PIN, OUTPUT);', sub: 'D11', color: '#ffd740', icon: '💡', zone: 'setup' },
  { type: 'PIN_BUZZER', code: '    pinMode(BUZZER_PIN, OUTPUT);', sub: 'D12', color: '#ff9800', icon: '🔔', zone: 'setup' },
  { type: 'PIN_IN1', code: '    pinMode(MOTOR_IN1, OUTPUT);', sub: 'D2', color: '#22c55e', icon: '📌', zone: 'setup' },
  { type: 'PIN_IN2', code: '    pinMode(MOTOR_IN2, OUTPUT);', sub: 'D3', color: '#4ade80', icon: '📌', zone: 'setup' },
  { type: 'PIN_IN3', code: '    pinMode(MOTOR_IN3, OUTPUT);', sub: 'D4', color: '#38bdf8', icon: '📌', zone: 'setup' },
  { type: 'PIN_IN4', code: '    pinMode(MOTOR_IN4, OUTPUT);', sub: 'D5', color: '#7dd3fc', icon: '📌', zone: 'setup', blankAfter: true },
  { type: 'SERIAL_BEGIN', code: '    Serial.begin(9600);', sub: 'Serial monitor', color: '#38bdf8', icon: '📡', zone: 'setup', blankAfter: true },
  { type: 'OLED_IF', code: '    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'setup' },
  { type: 'OLED_FAIL', code: '        Serial.println(F("SSD1306 allocation failed"));', sub: 'Inside if', color: '#f97316', icon: '⚠️', zone: 'setup', depth: 1 },
  { type: 'OLED_HALT', code: '        for (;;) ;', sub: 'Inside if', color: '#f97316', icon: '⛔', zone: 'setup', depth: 1 },
  { type: 'OLED_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'setup', blankAfter: true },
  { type: 'OLED_SHOW', code: '    display.display();', sub: 'Refresh OLED', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_WAIT', code: '    delay(2000);', sub: 'Splash delay', color: '#38bdf8', icon: '⏱', zone: 'setup' },
  { type: 'OLED_CLEAR', code: '    display.clearDisplay();', sub: 'Clear OLED', color: '#80cbc4', icon: '📺', zone: 'setup' },

  { type: 'LOOP_MEASURE', code: '    distance = measureDistance();', sub: 'Read the space ahead', color: '#1e88e5', icon: '📡', zone: 'loop' },
  { type: 'LOOP_DISPLAY', code: '    displayDistance(distance);', sub: 'Show distance', color: '#80cbc4', icon: '📺', zone: 'loop', blankAfter: true },
  { type: 'LOOP_IF', code: '    if (distance < 20) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'LOOP_STOP', code: '        stopRobot();', sub: 'Inside if', color: '#ef4444', icon: '🛑', zone: 'loop', depth: 1 },
  { type: 'LOOP_ALERT', code: '        alertObstacle();', sub: 'Inside if', color: '#ff9800', icon: '🔔', zone: 'loop', depth: 1 },
  { type: 'LOOP_TURN', code: '        changeDirection();', sub: 'Inside if', color: '#22c55e', icon: '↩️', zone: 'loop', depth: 1 },
  { type: 'LOOP_ELSE', code: '    } else {', sub: 'Else', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'LOOP_FORWARD', code: '        moveForward();', sub: 'Inside else', color: '#22c55e', icon: '➡️', zone: 'loop', depth: 1 },
  { type: 'LOOP_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'loop', blankAfter: true },
  { type: 'LOOP_DELAY', code: '    delay(100);', sub: 'Wait before the next check', color: '#38bdf8', icon: '⏱', zone: 'loop' },

  { type: 'FN_MEASURE_OPEN', code: 'int measureDistance() {', sub: 'int measureDistance()', color: '#1e88e5', icon: 'ƒ', zone: 'functions' },
  { type: 'MD_LOW', code: '    digitalWrite(TRIG_PIN, LOW);', sub: 'int measureDistance()', color: '#ab47bc', icon: '📡', zone: 'functions', depth: 1 },
  { type: 'MD_WAIT2', code: '    delayMicroseconds(2);', sub: 'int measureDistance()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 1 },
  { type: 'MD_HIGH', code: '    digitalWrite(TRIG_PIN, HIGH);', sub: 'int measureDistance()', color: '#ab47bc', icon: '📡', zone: 'functions', depth: 1 },
  { type: 'MD_WAIT10', code: '    delayMicroseconds(10);', sub: 'int measureDistance()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 1 },
  { type: 'MD_LOW2', code: '    digitalWrite(TRIG_PIN, LOW);', sub: 'int measureDistance()', color: '#ab47bc', icon: '📡', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'MD_PULSE', code: '    duration = pulseIn(ECHO_PIN, HIGH);', sub: 'int measureDistance()', color: '#1e88e5', icon: '📡', zone: 'functions', depth: 1 },
  { type: 'MD_RETURN', code: '    return duration * 0.034 / 2;', sub: 'int measureDistance()', color: '#1e88e5', icon: '↩', zone: 'functions', depth: 1 },
  { type: 'FN_MEASURE_END', code: '}', sub: 'int measureDistance()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_DIST_OPEN', code: 'void displayDistance(int dist) {', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: 'ƒ', zone: 'functions' },
  { type: 'DD_CLEAR', code: '    display.clearDisplay();', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_SIZE', code: '    display.setTextSize(1);', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_CURSOR', code: '    display.setCursor(0, 0);', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_LABEL', code: '    display.print("Distance: ");', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_VALUE', code: '    display.print(dist);', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_UNIT', code: '    display.println(" cm");', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'DD_SHOW', code: '    display.display();', sub: 'void displayDistance(int dist)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'FN_DIST_END', code: '}', sub: 'void displayDistance(int dist)', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_FWD_OPEN', code: 'void moveForward() {', sub: 'void moveForward()', color: '#22c55e', icon: 'ƒ', zone: 'functions' },
  { type: 'FWD_IN1', code: '    digitalWrite(MOTOR_IN1, HIGH);', sub: 'void moveForward()', color: '#22c55e', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FWD_IN2', code: '    digitalWrite(MOTOR_IN2, LOW);', sub: 'void moveForward()', color: '#22c55e', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FWD_IN3', code: '    digitalWrite(MOTOR_IN3, HIGH);', sub: 'void moveForward()', color: '#38bdf8', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FWD_IN4', code: '    digitalWrite(MOTOR_IN4, LOW);', sub: 'void moveForward()', color: '#38bdf8', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FWD_STATUS', code: '    displayStatus("Moving Forward");', sub: 'void moveForward()', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'FN_FWD_END', code: '}', sub: 'void moveForward()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_STOP_OPEN', code: 'void stopRobot() {', sub: 'void stopRobot()', color: '#ef4444', icon: 'ƒ', zone: 'functions' },
  { type: 'STOP_IN1', code: '    digitalWrite(MOTOR_IN1, LOW);', sub: 'void stopRobot()', color: '#ef4444', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_IN2', code: '    digitalWrite(MOTOR_IN2, LOW);', sub: 'void stopRobot()', color: '#ef4444', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_IN3', code: '    digitalWrite(MOTOR_IN3, LOW);', sub: 'void stopRobot()', color: '#ef4444', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_IN4', code: '    digitalWrite(MOTOR_IN4, LOW);', sub: 'void stopRobot()', color: '#ef4444', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FN_STOP_END', code: '}', sub: 'void stopRobot()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_ALERT_OPEN', code: 'void alertObstacle() {', sub: 'void alertObstacle()', color: '#ff9800', icon: 'ƒ', zone: 'functions' },
  { type: 'ALERT_LED_ON', code: '    digitalWrite(LED_PIN, HIGH);', sub: 'void alertObstacle()', color: '#ffd740', icon: '💡', zone: 'functions', depth: 1 },
  { type: 'ALERT_TONE', code: '    tone(BUZZER_PIN, 1000, 200);', sub: 'void alertObstacle()', color: '#ff9800', icon: '🔔', zone: 'functions', depth: 1 },
  { type: 'ALERT_WAIT', code: '    delay(200);', sub: 'void alertObstacle()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 1 },
  { type: 'ALERT_LED_OFF', code: '    digitalWrite(LED_PIN, LOW);', sub: 'void alertObstacle()', color: '#64748b', icon: '💡', zone: 'functions', depth: 1 },
  { type: 'FN_ALERT_END', code: '}', sub: 'void alertObstacle()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_TURN_OPEN', code: 'void changeDirection() {', sub: 'void changeDirection()', color: '#22c55e', icon: 'ƒ', zone: 'functions' },
  { type: 'TURN_STATUS', code: '    displayStatus("Obstacle Detected");', sub: 'void changeDirection()', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'TURN_IN1', code: '    digitalWrite(MOTOR_IN1, LOW);', sub: 'void changeDirection()', color: '#22c55e', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'TURN_IN2', code: '    digitalWrite(MOTOR_IN2, HIGH);', sub: 'void changeDirection()', color: '#22c55e', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'TURN_IN3', code: '    digitalWrite(MOTOR_IN3, LOW);', sub: 'void changeDirection()', color: '#38bdf8', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'TURN_IN4', code: '    digitalWrite(MOTOR_IN4, HIGH);', sub: 'void changeDirection()', color: '#38bdf8', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'TURN_WAIT', code: '    delay(500);', sub: 'void changeDirection()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 1 },
  { type: 'FN_TURN_END', code: '}', sub: 'void changeDirection()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_STATUS_OPEN', code: 'void displayStatus(const char* status) {', sub: 'void displayStatus(const char* status)', color: '#ce93d8', icon: 'ƒ', zone: 'functions' },
  { type: 'ST_CLEAR', code: '    display.clearDisplay();', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'ST_SIZE', code: '    display.setTextSize(1);', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'ST_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'ST_CURSOR', code: '    display.setCursor(0, 10);', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'ST_LABEL', code: '    display.print("Status: ");', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'ST_VALUE', code: '    display.println(status);', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'ST_SHOW', code: '    display.display();', sub: 'void displayStatus(const char* status)', color: '#80cbc4', icon: '📺', zone: 'functions', depth: 1 },
  { type: 'FN_STATUS_END', code: '}', sub: 'void displayStatus(const char* status)', color: '#64748b', icon: '⬛', zone: 'functions' },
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

export const SMART_FLOOR_PALETTE: BlockPaletteConfig = {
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

export function buildSmartFloorCleaningBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: SMART_FLOOR_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if, else, and function body line is its own line of code.',
    successMessage: options.successMessage,
    themeAccent: '#0284c7',
    loopZoneColor: '#0284c7',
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
      writeFloorBlockProgram(
        JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
      );
    },
    clearProgram: () => {
      writeFloorBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readFloorBlockProgram();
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
