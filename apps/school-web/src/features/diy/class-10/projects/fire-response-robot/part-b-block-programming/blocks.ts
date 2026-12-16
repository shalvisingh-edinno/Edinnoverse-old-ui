import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { readFireBlockProgram, writeFireBlockProgram } from '../labProgress';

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
  { type: 'INC_SERVO', code: '#include <Servo.h>', sub: 'Servo library', color: '#34d399', icon: '📚', zone: 'variables', blankAfter: true },

  { type: 'PIN_FLAME', code: 'const int flameSensorPin = 2;', sub: 'Flame D0 → D2', color: '#f97316', icon: '🔥', zone: 'variables' },
  { type: 'PIN_LED', code: 'const int ledPin = 11;', sub: 'LED → D11', color: '#fdd835', icon: '💡', zone: 'variables' },
  { type: 'PIN_BUZZER', code: 'const int buzzerPin = 12;', sub: 'Buzzer → D12', color: '#ef6c00', icon: '🔔', zone: 'variables' },
  { type: 'PIN_RELAY', code: 'const int relayPin = 10;', sub: 'Relay IN → D10', color: '#1e88e5', icon: '🔌', zone: 'variables' },
  { type: 'PIN_M1', code: 'const int motorPin1 = 3;', sub: 'M1A → D3', color: '#43a047', icon: '⚙️', zone: 'variables' },
  { type: 'PIN_M2', code: 'const int motorPin2 = 4;', sub: 'M1B → D4', color: '#66bb6a', icon: '⚙️', zone: 'variables' },
  { type: 'PIN_M3', code: 'const int motorPin3 = 5;', sub: 'M2A → D5', color: '#039be5', icon: '⚙️', zone: 'variables' },
  { type: 'PIN_M4', code: 'const int motorPin4 = 6;', sub: 'M2B → D6', color: '#29b6f6', icon: '⚙️', zone: 'variables' },
  { type: 'PIN_SERVO', code: 'const int servoPin = 9;', sub: 'Servo signal → D9', color: '#ab47bc', icon: '🎯', zone: 'variables', blankAfter: true },

  { type: 'SERVO_OBJ', code: 'Servo nozzleServo;', sub: 'Nozzle servo', color: '#ab47bc', icon: '🎯', zone: 'variables', blankAfter: true },

  { type: 'PROTO_MOVE', code: 'void moveRobot();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_STOP', code: 'void stopRobot();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_SPRAY', code: 'void sprayWater();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },
  { type: 'PROTO_STOP_SPRAY', code: 'void stopSpray();', sub: 'Prototype', color: '#64748b', icon: 'ƒ', zone: 'variables' },

  { type: 'MODE_FLAME', code: '    pinMode(flameSensorPin, INPUT);', sub: 'Flame sensor input', color: '#f97316', icon: '🔥', zone: 'setup' },
  { type: 'MODE_LED', code: '    pinMode(ledPin, OUTPUT);', sub: 'LED output', color: '#fdd835', icon: '💡', zone: 'setup' },
  { type: 'MODE_BUZZER', code: '    pinMode(buzzerPin, OUTPUT);', sub: 'Buzzer output', color: '#ef6c00', icon: '🔔', zone: 'setup' },
  { type: 'MODE_RELAY', code: '    pinMode(relayPin, OUTPUT);', sub: 'Relay output', color: '#1e88e5', icon: '🔌', zone: 'setup' },
  { type: 'MODE_M1', code: '    pinMode(motorPin1, OUTPUT);', sub: 'Motor pin 1 output', color: '#43a047', icon: '⚙️', zone: 'setup' },
  { type: 'MODE_M2', code: '    pinMode(motorPin2, OUTPUT);', sub: 'Motor pin 2 output', color: '#66bb6a', icon: '⚙️', zone: 'setup' },
  { type: 'MODE_M3', code: '    pinMode(motorPin3, OUTPUT);', sub: 'Motor pin 3 output', color: '#039be5', icon: '⚙️', zone: 'setup' },
  { type: 'MODE_M4', code: '    pinMode(motorPin4, OUTPUT);', sub: 'Motor pin 4 output', color: '#29b6f6', icon: '⚙️', zone: 'setup', blankAfter: true },
  { type: 'SERVO_ATTACH', code: '    nozzleServo.attach(servoPin);', sub: 'Servo on D9', color: '#ab47bc', icon: '🎯', zone: 'setup' },
  { type: 'SERVO_CENTER', code: '    nozzleServo.write(90);', sub: 'Center the nozzle', color: '#ab47bc', icon: '🎯', zone: 'setup' },

  { type: 'LOOP_READ', code: '    int flameDetected = digitalRead(flameSensorPin);', sub: 'Read the flame sensor', color: '#f97316', icon: '🔥', zone: 'loop', blankAfter: true },
  { type: 'LOOP_IF', code: '    if (flameDetected == LOW) {', sub: 'Condition', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'FIRE_LED_ON', code: '        digitalWrite(ledPin, HIGH);', sub: 'Inside if', color: '#fdd835', icon: '💡', zone: 'loop', depth: 1 },
  { type: 'FIRE_BUZZ_ON', code: '        digitalWrite(buzzerPin, HIGH);', sub: 'Inside if', color: '#ef6c00', icon: '🔔', zone: 'loop', depth: 1, blankAfter: true },
  { type: 'FIRE_MOVE', code: '        moveRobot();', sub: 'Inside if', color: '#43a047', icon: '⚙️', zone: 'loop', depth: 1 },
  { type: 'FIRE_MOVE_DELAY', code: '        delay(2000);', sub: 'Inside if', color: '#38bdf8', icon: '⏱', zone: 'loop', depth: 1 },
  { type: 'FIRE_SPRAY', code: '        sprayWater();', sub: 'Inside if', color: '#1e88e5', icon: '💧', zone: 'loop', depth: 1 },
  { type: 'FIRE_SPRAY_DELAY', code: '        delay(5000);', sub: 'Inside if', color: '#38bdf8', icon: '⏱', zone: 'loop', depth: 1 },
  { type: 'FIRE_STOP_SPRAY', code: '        stopSpray();', sub: 'Inside if', color: '#64748b', icon: '🛑', zone: 'loop', depth: 1 },
  { type: 'LOOP_ELSE', code: '    } else {', sub: 'Else', color: '#f59e0b', icon: '❓', zone: 'loop' },
  { type: 'SAFE_LED_OFF', code: '        digitalWrite(ledPin, LOW);', sub: 'Inside else', color: '#fdd835', icon: '💡', zone: 'loop', depth: 1 },
  { type: 'SAFE_BUZZ_OFF', code: '        digitalWrite(buzzerPin, LOW);', sub: 'Inside else', color: '#ef6c00', icon: '🔔', zone: 'loop', depth: 1 },
  { type: 'SAFE_STOP', code: '        stopRobot();', sub: 'Inside else', color: '#64748b', icon: '🛑', zone: 'loop', depth: 1 },
  { type: 'LOOP_IF_END', code: '    }', sub: 'End if', color: '#64748b', icon: '⬛', zone: 'loop', blankAfter: true },
  { type: 'LOOP_DELAY', code: '    delay(100);', sub: 'Wait before the next check', color: '#38bdf8', icon: '⏱', zone: 'loop' },

  { type: 'FN_MOVE_OPEN', code: 'void moveRobot() {', sub: 'void moveRobot()', color: '#43a047', icon: 'ƒ', zone: 'functions' },
  { type: 'MOVE_M1', code: '    digitalWrite(motorPin1, HIGH);', sub: 'void moveRobot()', color: '#43a047', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'MOVE_M2', code: '    digitalWrite(motorPin2, LOW);', sub: 'void moveRobot()', color: '#66bb6a', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'MOVE_M3', code: '    digitalWrite(motorPin3, HIGH);', sub: 'void moveRobot()', color: '#039be5', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'MOVE_M4', code: '    digitalWrite(motorPin4, LOW);', sub: 'void moveRobot()', color: '#29b6f6', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FN_MOVE_END', code: '}', sub: 'void moveRobot()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_STOP_OPEN', code: 'void stopRobot() {', sub: 'void stopRobot()', color: '#64748b', icon: 'ƒ', zone: 'functions' },
  { type: 'STOP_M1', code: '    digitalWrite(motorPin1, LOW);', sub: 'void stopRobot()', color: '#43a047', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_M2', code: '    digitalWrite(motorPin2, LOW);', sub: 'void stopRobot()', color: '#66bb6a', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_M3', code: '    digitalWrite(motorPin3, LOW);', sub: 'void stopRobot()', color: '#039be5', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'STOP_M4', code: '    digitalWrite(motorPin4, LOW);', sub: 'void stopRobot()', color: '#29b6f6', icon: '⚙️', zone: 'functions', depth: 1 },
  { type: 'FN_STOP_END', code: '}', sub: 'void stopRobot()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_SPRAY_OPEN', code: 'void sprayWater() {', sub: 'void sprayWater()', color: '#1e88e5', icon: 'ƒ', zone: 'functions' },
  { type: 'SPRAY_RELAY_ON', code: '    digitalWrite(relayPin, HIGH);', sub: 'void sprayWater()', color: '#1e88e5', icon: '💧', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'SWEEP_FOR', code: '    for (int pos = 60; pos <= 120; pos += 10) {', sub: 'void sprayWater()', color: '#f59e0b', icon: '🔁', zone: 'functions', depth: 1 },
  { type: 'SWEEP_WRITE', code: '        nozzleServo.write(pos);', sub: 'void sprayWater()', color: '#ab47bc', icon: '🎯', zone: 'functions', depth: 2 },
  { type: 'SWEEP_DELAY', code: '        delay(500);', sub: 'void sprayWater()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 2 },
  { type: 'SWEEP_END', code: '    }', sub: 'void sprayWater()', color: '#64748b', icon: '⬛', zone: 'functions', depth: 1, blankAfter: true },
  { type: 'RETURN_FOR', code: '    for (int pos = 120; pos >= 60; pos -= 10) {', sub: 'void sprayWater()', color: '#f59e0b', icon: '🔁', zone: 'functions', depth: 1 },
  { type: 'RETURN_WRITE', code: '        nozzleServo.write(pos);', sub: 'void sprayWater()', color: '#ab47bc', icon: '🎯', zone: 'functions', depth: 2 },
  { type: 'RETURN_DELAY', code: '        delay(500);', sub: 'void sprayWater()', color: '#38bdf8', icon: '⏱', zone: 'functions', depth: 2 },
  { type: 'RETURN_END', code: '    }', sub: 'void sprayWater()', color: '#64748b', icon: '⬛', zone: 'functions', depth: 1 },
  { type: 'FN_SPRAY_END', code: '}', sub: 'void sprayWater()', color: '#64748b', icon: '⬛', zone: 'functions', blankAfter: true },

  { type: 'FN_STOP_SPRAY_OPEN', code: 'void stopSpray() {', sub: 'void stopSpray()', color: '#64748b', icon: 'ƒ', zone: 'functions' },
  { type: 'STOP_SPRAY_RELAY', code: '    digitalWrite(relayPin, LOW);', sub: 'void stopSpray()', color: '#1e88e5', icon: '🔌', zone: 'functions', depth: 1 },
  { type: 'STOP_SPRAY_CENTER', code: '    nozzleServo.write(90);', sub: 'void stopSpray()', color: '#ab47bc', icon: '🎯', zone: 'functions', depth: 1 },
  { type: 'FN_STOP_SPRAY_END', code: '}', sub: 'void stopSpray()', color: '#64748b', icon: '⬛', zone: 'functions' },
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

export const FIRE_RESPONSE_PALETTE: BlockPaletteConfig = {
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

export function buildFireResponseBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: FIRE_RESPONSE_PALETTE,
    preserveComments: false,
    directCodeWrite: true,
    indentDepths: INDENT_DEPTHS,
    hint: 'Add one line at a time. Each if, else, and for-loop line is its own line of code.',
    successMessage: options.successMessage,
    themeAccent: '#ef4444',
    loopZoneColor: '#ef4444',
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
      writeFireBlockProgram(
        JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
      );
    },
    clearProgram: () => {
      writeFireBlockProgram(null);
    },
    loadProgram: () => {
      try {
        const raw = readFireBlockProgram();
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
