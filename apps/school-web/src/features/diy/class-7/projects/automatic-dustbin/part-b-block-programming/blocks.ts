import type { BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { basicAlertBehavior, loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay, validateSequence } from '../../../shared/blockHelpers';
import { clearDustbinProgram, loadDustbinProgram, saveDustbinProgram } from '../programStorage';

const TRIG_PIN = 10;
const ECHO_PIN = 9;
const SERVO_PIN = 6;
const LED_PIN = 3;
const BUZZER_PIN = 4;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_SERVO', '#include <Servo.h>', 'Servo library'),
    varBlock('VAR_SERVO_OBJ', 'Servo dustbinServo', 'Create a Servo object'),
    varBlock('VAR_TRIG_PIN', `const int trigPin = ${TRIG_PIN}`, 'Ultrasonic TRIG pin'),
    varBlock('VAR_ECHO_PIN', `const int echoPin = ${ECHO_PIN}`, 'Ultrasonic ECHO pin'),
    varBlock('VAR_SERVO_PIN', `const int servoPin = ${SERVO_PIN}`, 'Lid servo pin'),
    varBlock('VAR_LED_PIN', `const int ledPin = ${LED_PIN}`, 'Signal LED pin'),
    varBlock('VAR_BUZZER_PIN', `const int buzzerPin = ${BUZZER_PIN}`, 'Buzzer pin'),
  ],
  setup: [
    { type: 'PINMODE_TRIG', label: `pinMode(trigPin, OUTPUT)`, sub: 'Ultrasonic TRIG', color: '#69f0ae', icon: '📡' },
    { type: 'PINMODE_ECHO', label: `pinMode(echoPin, INPUT)`, sub: 'Ultrasonic ECHO', color: '#40c4ff', icon: '📡' },
    { type: 'PINMODE_LED', label: `pinMode(ledPin, OUTPUT)`, sub: 'Signal LED', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_BUZZER', label: `pinMode(buzzerPin, OUTPUT)`, sub: 'Buzzer', color: '#fbbf24', icon: '🔔' },
    { type: 'PINMODE_SERVO', label: 'dustbinServo.attach(servoPin)', sub: 'Lid closed at 0°', color: '#ce93d8', icon: '⚙️' },
  ],
  loop: [
    { type: 'READ_ULTRASONIC', label: 'Read Distance', sub: 'HC-SR04 → distance cm', color: '#22c55e', icon: '📏' },
    { type: 'IF_OBJECT_NEAR', label: 'If Object Near', sub: 'distance < threshold', color: '#f97316', icon: '🗑️' },
    { type: 'SERVO_OPEN', label: 'Open Lid', sub: 'dustbinServo.write(90)', color: '#69f0ae', icon: '🔓' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
    { type: 'ELSE', label: 'Else — No Object', sub: '} else {', color: '#38bdf8', icon: '✅' },
    { type: 'SERVO_CLOSE', label: 'Close Lid', sub: 'dustbinServo.write(0)', color: '#475569', icon: '🔒' },
    { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
    { type: 'END_IF', label: 'End If / Else', sub: '} close if-else', color: '#64748b', icon: '⬛' },
    ...TIMING_BLOCKS.filter((b) => b.type === 'DELAY_500'),
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_SERVO',
  'VAR_SERVO_OBJ',
  'VAR_TRIG_PIN',
  'VAR_ECHO_PIN',
  'VAR_SERVO_PIN',
  'VAR_LED_PIN',
  'VAR_BUZZER_PIN',
];
const CORRECT_SETUP = ['PINMODE_TRIG', 'PINMODE_ECHO', 'PINMODE_LED', 'PINMODE_BUZZER', 'PINMODE_SERVO'];
const CORRECT_LOOP = [
  'READ_ULTRASONIC',
  'IF_OBJECT_NEAR',
  'SERVO_OPEN',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'SERVO_CLOSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_500',
];

function emitVariables(variables: PlacedBlock[]): string[] {
  const byType = new Map(PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      if (b.type === 'VAR_INCLUDE_SERVO') return '#include <Servo.h>';
      const label = byType.get(b.type);
      return label ? `${label};` : '';
    })
    .filter(Boolean);
}

function buildLoopLines(blocks: PlacedBlock[], threshold: number): string[] {
  let indent = 1;
  const lines: string[] = [];

  for (const b of blocks) {
    const pad = '  '.repeat(indent);

    if (b.type === 'READ_ULTRASONIC') {
      lines.push(`${pad}digitalWrite(trigPin, LOW);`);
      lines.push(`${pad}delayMicroseconds(2);`);
      lines.push(`${pad}digitalWrite(trigPin, HIGH);`);
      lines.push(`${pad}delayMicroseconds(10);`);
      lines.push(`${pad}digitalWrite(trigPin, LOW);`);
      lines.push(`${pad}duration = pulseIn(echoPin, HIGH);`);
      lines.push(`${pad}distance = (duration * 0.034) / 2;`);
      continue;
    }
    if (b.type === 'IF_OBJECT_NEAR') {
      lines.push(`${pad}if (distance < ${threshold}) {`);
      indent++;
      continue;
    }
    if (b.type === 'ELSE') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      lines.push(`${'  '.repeat(indent)}else {`);
      indent++;
      continue;
    }
    if (b.type === 'END_IF') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      continue;
    }
    if (b.type === 'SERVO_OPEN') lines.push(`${pad}dustbinServo.write(90);`);
    else if (b.type === 'SERVO_CLOSE') lines.push(`${pad}dustbinServo.write(0);`);
    else if (b.type === 'LED_ON') lines.push(`${pad}digitalWrite(ledPin, HIGH);`);
    else if (b.type === 'BUZZER_ON') lines.push(`${pad}digitalWrite(buzzerPin, HIGH);`);
    else if (b.type === 'LED_OFF') lines.push(`${pad}digitalWrite(ledPin, LOW);`);
    else if (b.type === 'BUZZER_OFF') lines.push(`${pad}digitalWrite(buzzerPin, LOW);`);
    else {
      const delayLine = emitDelay(b.type, pad);
      if (delayLine) lines.push(delayLine);
    }
  }

  return lines;
}

export function blocksToCode(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
): string {
  const setupLines = setupBlocks.map((b) => {
    if (b.type === 'PINMODE_TRIG') return '  pinMode(trigPin, OUTPUT);';
    if (b.type === 'PINMODE_ECHO') return '  pinMode(echoPin, INPUT);';
    if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
    if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
    if (b.type === 'PINMODE_SERVO') return '  dustbinServo.attach(servoPin);\n  dustbinServo.write(0);';
    return '';
  }).filter(Boolean);

  const loopLines = buildLoopLines(loopBlocks, threshold);
  const variableLines = emitVariables(variableBlocks);

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup() {
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop() {
  long duration, distance;
${loopLines.length ? loopLines.join('\n') : ''}
}`;
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: PALETTE,
  defaultThreshold: 20,
  themeAccent: '#69f0ae',
  loopZoneColor: '#69f0ae',
  PreviewComponent: createCircuitPreview('ultrasonic-servo', { ledPin: `D${LED_PIN}`, buzzerPin: `D${BUZZER_PIN}` }),
  thresholdPanel: {
    label: 'Distance Limit',
    min: 5,
    max: 60,
    unit: ' cm',
    helpText: (v) => `Open lid when object < ${v} cm`,
  },
  previewSimSlider: { label: 'Distance', min: 5, max: 80, lowLabel: 'Near', highLabel: 'Far', defaultValue: 12 },
  indentedBlockTypes: ['SERVO_OPEN', 'LED_ON', 'BUZZER_ON', 'SERVO_CLOSE', 'LED_OFF', 'BUZZER_OFF'],
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    const alert = basicAlertBehavior(types, {
      read: 'READ_ULTRASONIC',
      condition: 'IF_OBJECT_NEAR',
      needsBuzzer: true,
      needsElse: true,
    });
    return {
      ...alert,
      hasOledDry: types.includes('SERVO_OPEN'),
      hasOledOk: types.includes('SERVO_CLOSE'),
    };
  },
  isSimEffective: (b) =>
    Boolean(
      b.hasRead &&
        b.hasIfDry &&
        b.hasLedOn &&
        b.hasLedOff &&
        b.hasBuzzerOn &&
        b.hasElseWet &&
        b.hasOledDry &&
        b.hasOledOk,
    ),
  blocksToCode,
  validate: (s, l, v) => validateSequence(s, l, CORRECT_SETUP, CORRECT_LOOP, v, CORRECT_VARIABLES),
  successMessage: '✅ Correct! Your Automatic Dustbin program matches the reference code.',
  hint: 'VARIABLES → READ_ULTRASONIC → IF_OBJECT_NEAR → SERVO_OPEN + LED_ON + BUZZER_ON → ELSE → SERVO_CLOSE + LED_OFF + BUZZER_OFF → END_IF → DELAY_500',
  completedSolution: {
    variables: CORRECT_VARIABLES,
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    threshold: 20,
  },
  persistProgram: saveDustbinProgram,
  clearProgram: clearDustbinProgram,
  loadProgram: () => {
    const saved = loadDustbinProgram();
    return saved;
  },
};
