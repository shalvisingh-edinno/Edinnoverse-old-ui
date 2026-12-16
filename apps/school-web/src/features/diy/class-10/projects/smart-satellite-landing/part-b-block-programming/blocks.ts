import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readSatelliteBlockProgram, writeSatelliteBlockProgram } from '../labProgress';

type Zone = 'variables' | 'setup' | 'loop';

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
  { type: 'INC_SSD1306', code: '#include <Adafruit_SSD1306.h>', sub: 'OLED library', color: '#34d399', icon: '📚', zone: 'variables' },
  { type: 'INC_SERVO', code: '#include <Servo.h>', sub: 'Servo library', color: '#34d399', icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'DEF_TRIG', code: '#define TRIG_PIN 2', sub: 'Ultrasonic Trig → D2', color: '#ab47bc', icon: '📡', zone: 'variables' },
  { type: 'DEF_ECHO', code: '#define ECHO_PIN 3', sub: 'Ultrasonic Echo → D3', color: '#1e88e5', icon: '📡', zone: 'variables' },
  { type: 'DEF_BUZZER', code: '#define BUZZER_PIN 11', sub: 'Buzzer + → D11', color: '#ff9800', icon: '🔔', zone: 'variables' },
  { type: 'DEF_RESET', code: '#define OLED_RESET -1', sub: 'OLED reset pin', color: '#80cbc4', icon: '📺', zone: 'variables' },
  { type: 'DEF_WIDTH', code: '#define SCREEN_WIDTH 128', sub: 'OLED width', color: '#80cbc4', icon: '📺', zone: 'variables' },
  { type: 'DEF_HEIGHT', code: '#define SCREEN_HEIGHT 64', sub: 'OLED height', color: '#80cbc4', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'OLED_OBJ', code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);', sub: 'OLED on A4 / A5', color: '#ce93d8', icon: '📺', zone: 'variables', blankAfter: true },

  { type: 'SERVO_1', code: 'Servo servo1;', sub: 'Landing leg 1', color: '#69f0ae', icon: '⚙️', zone: 'variables' },
  { type: 'SERVO_2', code: 'Servo servo2;', sub: 'Landing leg 2', color: '#4ade80', icon: '⚙️', zone: 'variables' },
  { type: 'SERVO_3', code: 'Servo servo3;', sub: 'Landing leg 3', color: '#22c55e', icon: '⚙️', zone: 'variables' },
  { type: 'SERVO_4', code: 'Servo servo4;', sub: 'Landing leg 4', color: '#16a34a', icon: '⚙️', zone: 'variables', blankAfter: true },

  { type: 'SERVO_PINS', code: 'const int servoPins[] = {5, 6, 9, 10};', sub: 'Servo signals → D5, D6, D9, D10', color: '#69f0ae', icon: '⚙️', zone: 'variables' },
  { type: 'SAFE_DISTANCE', code: 'const int safeDistance = 10;', sub: 'Safe landing distance in cm', color: '#38bdf8', icon: '📏', zone: 'variables' },

  { type: 'SERIAL_BEGIN', code: '    Serial.begin(9600);', sub: 'Serial monitor', color: '#38bdf8', icon: '📡', zone: 'setup', blankAfter: true },
  { type: 'PIN_TRIG', code: '    pinMode(TRIG_PIN, OUTPUT);', sub: 'Trig sends the pulse', color: '#ab47bc', icon: '📡', zone: 'setup' },
  { type: 'PIN_ECHO', code: '    pinMode(ECHO_PIN, INPUT);', sub: 'Echo hears the reflection', color: '#1e88e5', icon: '📡', zone: 'setup' },
  { type: 'PIN_BUZZER', code: '    pinMode(BUZZER_PIN, OUTPUT);', sub: 'Buzzer output', color: '#ff9800', icon: '🔔', zone: 'setup', blankAfter: true },
  { type: 'OLED_IF', code: '    if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'setup' },
  { type: 'OLED_FAIL', code: '        Serial.println(F("SSD1306 allocation failed"));', sub: 'Inside if', color: '#f97316', icon: '⚠️', zone: 'setup', depth: 1 },
  { type: 'OLED_HALT', code: '        for (;;) ;', sub: 'Inside if', color: '#f97316', icon: '⛔', zone: 'setup', depth: 1 },
  { type: 'OLED_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'setup', blankAfter: true },
  { type: 'OLED_CLEAR', code: '    display.clearDisplay();', sub: 'Clear OLED', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_SIZE', code: '    display.setTextSize(1);', sub: 'Text size', color: '#80cbc4', icon: '📺', zone: 'setup' },
  { type: 'OLED_COLOR', code: '    display.setTextColor(SSD1306_WHITE);', sub: 'Text color', color: '#80cbc4', icon: '📺', zone: 'setup', blankAfter: true },
  { type: 'ATTACH_1', code: '    servo1.attach(servoPins[0]);', sub: 'Leg 1 on D5', color: '#69f0ae', icon: '⚙️', zone: 'setup' },
  { type: 'ATTACH_2', code: '    servo2.attach(servoPins[1]);', sub: 'Leg 2 on D6', color: '#4ade80', icon: '⚙️', zone: 'setup' },
  { type: 'ATTACH_3', code: '    servo3.attach(servoPins[2]);', sub: 'Leg 3 on D9', color: '#22c55e', icon: '⚙️', zone: 'setup' },
  { type: 'ATTACH_4', code: '    servo4.attach(servoPins[3]);', sub: 'Leg 4 on D10', color: '#16a34a', icon: '⚙️', zone: 'setup', blankAfter: true },
  { type: 'INIT_FOR', code: '    for (int i = 0; i < 4; i++) {', sub: 'Repeat for all 4 legs', color: '#f59e0b', icon: '🔁', zone: 'setup' },
  { type: 'INIT_PICK', code: '        Servo &servo = (i == 0) ? servo1 :', sub: 'Inside for · pick servo 1', color: '#69f0ae', icon: '⚙️', zone: 'setup', depth: 1 },
  { type: 'INIT_PICK_2', code: '                       (i == 1) ? servo2 :', sub: 'Inside for · or servo 2', color: '#4ade80', icon: '⚙️', zone: 'setup', depth: 2 },
  { type: 'INIT_PICK_3', code: '                       (i == 2) ? servo3 : servo4;', sub: 'Inside for · or servo 3 / 4', color: '#22c55e', icon: '⚙️', zone: 'setup', depth: 2 },
  { type: 'INIT_WRITE', code: '        servo.write(90);', sub: 'Inside for · normal position', color: '#69f0ae', icon: '⚙️', zone: 'setup', depth: 1 },
  { type: 'INIT_FOR_END', code: '    }', sub: 'End for', color: '#64748b', icon: '⬛', zone: 'setup' },

  { type: 'LOOP_VARS', code: '    long duration, distance;', sub: 'Echo time and distance', color: '#38bdf8', icon: '📏', zone: 'loop', blankAfter: true },
  { type: 'TRIG_LOW', code: '    digitalWrite(TRIG_PIN, LOW);', sub: 'Clear the Trig pin', color: '#ab47bc', icon: '📡', zone: 'loop' },
  { type: 'WAIT_2', code: '    delayMicroseconds(2);', sub: 'Wait 2 µs', color: '#38bdf8', icon: '⏱', zone: 'loop' },
  { type: 'TRIG_HIGH', code: '    digitalWrite(TRIG_PIN, HIGH);', sub: 'Start the pulse', color: '#ab47bc', icon: '📡', zone: 'loop' },
  { type: 'WAIT_10', code: '    delayMicroseconds(10);', sub: 'Pulse lasts 10 µs', color: '#38bdf8', icon: '⏱', zone: 'loop' },
  { type: 'TRIG_END', code: '    digitalWrite(TRIG_PIN, LOW);', sub: 'End the pulse', color: '#ab47bc', icon: '📡', zone: 'loop', blankAfter: true },
  { type: 'READ_ECHO', code: '    duration = pulseIn(ECHO_PIN, HIGH);', sub: 'Time the echo', color: '#1e88e5', icon: '📡', zone: 'loop' },
  { type: 'CALC_DISTANCE', code: '    distance = duration * 0.034 / 2;', sub: 'Convert to cm', color: '#38bdf8', icon: '📏', zone: 'loop', blankAfter: true },
  { type: 'SHOW_CLEAR', code: '    display.clearDisplay();', sub: 'Clear OLED', color: '#80cbc4', icon: '📺', zone: 'loop' },
  { type: 'SHOW_CURSOR', code: '    display.setCursor(0, 0);', sub: 'Cursor', color: '#80cbc4', icon: '📺', zone: 'loop' },
  { type: 'SHOW_LABEL', code: '    display.print("Distance: ");', sub: 'Distance label', color: '#80cbc4', icon: '📺', zone: 'loop' },
  { type: 'SHOW_VALUE', code: '    display.print(distance);', sub: 'Distance value', color: '#80cbc4', icon: '📺', zone: 'loop' },
  { type: 'SHOW_UNIT', code: '    display.println(" cm");', sub: 'Unit', color: '#80cbc4', icon: '📺', zone: 'loop', blankAfter: true },

  { type: 'SAFE_IF', code: '    if (distance <= safeDistance) {', sub: 'Condition · surface is close', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'SAFE_TEXT', code: '        display.println("Landing Safe");', sub: 'Inside if', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'SAFE_BUZZ', code: '        digitalWrite(BUZZER_PIN, HIGH);', sub: 'Inside if · buzzer ON', color: '#ff9800', icon: '🔔', zone: 'loop', depth: 1, blankAfter: true },
  { type: 'SAFE_FOR', code: '        for (int i = 0; i < 4; i++) {', sub: 'Inside if · all 4 legs', color: '#f59e0b', icon: '🔁', zone: 'loop', depth: 1 },
  { type: 'SAFE_PICK', code: '            Servo &servo = (i == 0) ? servo1 :', sub: 'Inside if · pick servo 1', color: '#69f0ae', icon: '⚙️', zone: 'loop', depth: 2 },
  { type: 'SAFE_PICK_2', code: '                           (i == 1) ? servo2 :', sub: 'Inside if · or servo 2', color: '#4ade80', icon: '⚙️', zone: 'loop', depth: 3 },
  { type: 'SAFE_PICK_3', code: '                           (i == 2) ? servo3 : servo4;', sub: 'Inside if · or servo 3 / 4', color: '#22c55e', icon: '⚙️', zone: 'loop', depth: 3 },
  { type: 'SAFE_WRITE', code: '            servo.write(45);', sub: 'Inside if · landing position', color: '#69f0ae', icon: '⚙️', zone: 'loop', depth: 2 },
  { type: 'SAFE_FOR_END', code: '        }', sub: 'Inside if · end for', color: '#64748b', icon: '⬛', zone: 'loop', depth: 1 },
  { type: 'SAFE_ELSE', code: '    } else {', sub: 'Else · surface is far', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'FAR_TEXT', code: '        display.println("Prepare for Landing");', sub: 'Inside else', color: '#80cbc4', icon: '📺', zone: 'loop', depth: 1 },
  { type: 'FAR_BUZZ', code: '        digitalWrite(BUZZER_PIN, LOW);', sub: 'Inside else · buzzer OFF', color: '#ff9800', icon: '🔕', zone: 'loop', depth: 1, blankAfter: true },
  { type: 'FAR_FOR', code: '        for (int i = 0; i < 4; i++) {', sub: 'Inside else · all 4 legs', color: '#f59e0b', icon: '🔁', zone: 'loop', depth: 1 },
  { type: 'FAR_PICK', code: '            Servo &servo = (i == 0) ? servo1 :', sub: 'Inside else · pick servo 1', color: '#69f0ae', icon: '⚙️', zone: 'loop', depth: 2 },
  { type: 'FAR_PICK_2', code: '                           (i == 1) ? servo2 :', sub: 'Inside else · or servo 2', color: '#4ade80', icon: '⚙️', zone: 'loop', depth: 3 },
  { type: 'FAR_PICK_3', code: '                           (i == 2) ? servo3 : servo4;', sub: 'Inside else · or servo 3 / 4', color: '#22c55e', icon: '⚙️', zone: 'loop', depth: 3 },
  { type: 'FAR_WRITE', code: '            servo.write(90);', sub: 'Inside else · normal position', color: '#69f0ae', icon: '⚙️', zone: 'loop', depth: 2 },
  { type: 'FAR_FOR_END', code: '        }', sub: 'Inside else · end for', color: '#64748b', icon: '⬛', zone: 'loop', depth: 1 },
  { type: 'SAFE_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'loop', blankAfter: true },

  { type: 'SHOW_REFRESH', code: '    display.display();', sub: 'Refresh OLED', color: '#80cbc4', icon: '📺', zone: 'loop' },
  { type: 'LOOP_DELAY', code: '    delay(500);', sub: 'Wait before the next reading', color: '#38bdf8', icon: '⏱', zone: 'loop' },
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

export const SMART_SATELLITE_PALETTE: BlockPaletteConfig = {
  variables: LINES.filter((line) => line.zone === 'variables').map(paletteBlock),
  setup: LINES.filter((line) => line.zone === 'setup').map(paletteBlock),
  loop: LINES.filter((line) => line.zone === 'loop').map(paletteBlock),
};

const CORRECT_VARIABLES = LINES.filter((line) => line.zone === 'variables').map((line) => line.type);
const CORRECT_SETUP = LINES.filter((line) => line.zone === 'setup').map((line) => line.type);
const CORRECT_LOOP = LINES.filter((line) => line.zone === 'loop').map((line) => line.type);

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

export function buildSmartSatelliteLandingBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: SMART_SATELLITE_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if, else, for-loop and servo-selection line is its own line of code.',
    successMessage: options.successMessage,
    themeAccent: '#6366f1',
    loopZoneColor: '#6366f1',
    blocksToCode: (setupBlocks, loopBlocks, _threshold, variableBlocks = []) => {
      const variables = emitLines(variableBlocks);
      const setup = emitLines(setupBlocks);
      const loop = emitLines(loopBlocks);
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
      ].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks = []) => {
      const variablesOk = sameOrder(variableBlocks, CORRECT_VARIABLES);
      const setupOk = sameOrder(setupBlocks, CORRECT_SETUP);
      const loopOk = sameOrder(loopBlocks, CORRECT_LOOP);
      return {
        variablesOk,
        setupOk,
        loopOk,
        perfect: variablesOk && setupOk && loopOk,
      };
    },
    completedSolution: {
      variables: CORRECT_VARIABLES,
      setup: CORRECT_SETUP,
      loop: CORRECT_LOOP,
    },
    persistProgram: (loopBlocks, threshold, variableBlocks = [], setupBlocks = []) => {
      const empty = loopBlocks.length === 0 && variableBlocks.length === 0 && setupBlocks.length === 0;
      if (empty) return;
      writeSatelliteBlockProgram(JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks }));
    },
    clearProgram: () => {
      writeSatelliteBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readSatelliteBlockProgram();
        if (!raw) return null;
        const parsed = JSON.parse(raw) as {
          loopBlocks?: PlacedBlock[];
          threshold?: number;
          variableBlocks?: PlacedBlock[];
          setupBlocks?: PlacedBlock[];
        };
        if (!Array.isArray(parsed.loopBlocks)) return null;
        return {
          loopBlocks: keepKnown(parsed.loopBlocks),
          threshold: parsed.threshold ?? 0,
          variableBlocks: keepKnown(parsed.variableBlocks),
          setupBlocks: keepKnown(parsed.setupBlocks),
        };
      } catch {
        return null;
      }
    },
  };
}
