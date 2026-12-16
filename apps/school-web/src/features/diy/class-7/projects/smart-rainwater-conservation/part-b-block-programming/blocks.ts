import type { BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { basicAlertBehavior, loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay, validateSequence } from '../../../shared/blockHelpers';
import { clearRainwaterProgram, loadRainwaterProgram, saveRainwaterProgram } from '../programStorage';

const RAIN_SENSOR_PIN = 'A0';
const SERVO_PIN = 8;
const DEFAULT_THRESHOLD = 700;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_SERVO', '#include <Servo.h>', 'Servo library'),
    varBlock('VAR_SERVO_OBJ', 'Servo myServo', 'Create a Servo object'),
    varBlock('VAR_RAIN_PIN', `int rainSensorPin = ${RAIN_SENSOR_PIN}`, 'Rain sensor analog pin'),
    varBlock('VAR_SERVO_PIN', `int servoPin = ${SERVO_PIN}`, 'Servo digital pin'),
    varBlock('VAR_THRESHOLD', `int threshold = ${DEFAULT_THRESHOLD}`, 'Rain detection threshold'),
  ],
  setup: [
    { type: 'PINMODE_SERVO', label: `myServo.attach(servoPin)`, sub: 'Attach servo + close gate at 0°', color: '#ce93d8', icon: '⚙️' },
    { type: 'PINMODE_RAIN', label: 'pinMode(rainSensorPin, INPUT)', sub: 'Rain sensor as input', color: '#40c4ff', icon: '🌧️' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Debug rain readings', color: '#90a4ae', icon: '📟' },
  ],
  loop: [
    { type: 'READ_RAIN', label: 'Read Rain Sensor', sub: 'analogRead(rainSensorPin)', color: '#22c55e', icon: '💧' },
    { type: 'SERIAL_LOG', label: 'Print Sensor Value', sub: 'Serial.println(sensorValue)', color: '#38bdf8', icon: '📟' },
    { type: 'READ_SERVO_POS', label: 'Read Servo Position', sub: 'myServo.read() → currentPos', color: '#ce93d8', icon: '📍' },
    { type: 'IF_RAIN', label: 'If Rain Detected', sub: 'sensorValue < threshold', color: '#f97316', icon: '☔' },
    { type: 'SERVO_OPEN', label: 'Open Gate', sub: 'sweep servo to 90°', color: '#69f0ae', icon: '🔓' },
    { type: 'ELSE', label: 'Else — No Rain', sub: '} else {', color: '#38bdf8', icon: '☀️' },
    { type: 'SERVO_CLOSE', label: 'Close Gate', sub: 'sweep servo to 0°', color: '#475569', icon: '🔒' },
    { type: 'END_IF', label: 'End If / Else', sub: '} close if-else', color: '#64748b', icon: '⬛' },
    ...TIMING_BLOCKS.filter((b) => b.type === 'DELAY_1000'),
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_SERVO',
  'VAR_SERVO_OBJ',
  'VAR_RAIN_PIN',
  'VAR_SERVO_PIN',
  'VAR_THRESHOLD',
];

/** Curriculum setup order: attach servo, then rain pinMode, then Serial. */
const CORRECT_SETUP = ['PINMODE_SERVO', 'PINMODE_RAIN', 'SERIAL_BEGIN'];

const CORRECT_LOOP = [
  'READ_RAIN',
  'SERIAL_LOG',
  'READ_SERVO_POS',
  'IF_RAIN',
  'SERVO_OPEN',
  'ELSE',
  'SERVO_CLOSE',
  'END_IF',
  'DELAY_1000',
];

/** Palette label is the declaration — append `;` except for `#include`. */
function emitVariables(variables: PlacedBlock[], threshold: number): string[] {
  const byType = new Map(PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      if (b.type === 'VAR_INCLUDE_SERVO') return '#include <Servo.h>';
      if (b.type === 'VAR_THRESHOLD') return `int threshold = ${threshold};`;
      const label = byType.get(b.type);
      return label ? `${label};` : '';
    })
    .filter(Boolean);
}

function buildLoopLines(blocks: PlacedBlock[]): string[] {
  let indent = 1;
  const lines: string[] = [];

  for (const b of blocks) {
    const pad = '  '.repeat(indent);

    if (b.type === 'READ_RAIN') {
      lines.push(`${pad}int sensorValue = analogRead(rainSensorPin);`);
      continue;
    }
    if (b.type === 'SERIAL_LOG') {
      lines.push(`${pad}Serial.println(sensorValue);`);
      continue;
    }
    if (b.type === 'READ_SERVO_POS') {
      lines.push(`${pad}int currentPos = myServo.read();`);
      continue;
    }
    if (b.type === 'IF_RAIN') {
      lines.push(`${pad}if (sensorValue < threshold) {`);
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
    if (b.type === 'SERVO_OPEN') {
      lines.push(`${pad}for (int pos = currentPos; pos <= 90; pos++) {`);
      lines.push(`${pad}  myServo.write(pos);`);
      lines.push(`${pad}  delay(15);`);
      lines.push(`${pad}}`);
      continue;
    }
    if (b.type === 'SERVO_CLOSE') {
      lines.push(`${pad}for (int pos = currentPos; pos >= 0; pos--) {`);
      lines.push(`${pad}  myServo.write(pos);`);
      lines.push(`${pad}  delay(15);`);
      lines.push(`${pad}}`);
      continue;
    }

    const delayLine = emitDelay(b.type, pad);
    if (delayLine) lines.push(delayLine);
  }

  return lines;
}

export function blocksToCode(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
): string {
  const setupLines = setupBlocks
    .map((b) => {
      if (b.type === 'PINMODE_SERVO') {
        return ['  myServo.attach(servoPin);', '  myServo.write(0);'].join('\n');
      }
      if (b.type === 'PINMODE_RAIN') return '  pinMode(rainSensorPin, INPUT);';
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      return '';
    })
    .filter(Boolean);

  const loopLines = buildLoopLines(loopBlocks);
  const variableLines = emitVariables(variableBlocks, threshold);

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup() {
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop() {
${loopLines.length ? loopLines.join('\n') : ''}
}`;
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: PALETTE,
  defaultThreshold: DEFAULT_THRESHOLD,
  themeAccent: '#40c4ff',
  loopZoneColor: '#40c4ff',
  PreviewComponent: createCircuitPreview('ultrasonic-servo', { ledPin: '—', buzzerPin: `D${SERVO_PIN}` }),
  thresholdPanel: {
    label: 'Rain Threshold',
    min: 400,
    max: 900,
    unit: '',
    helpText: (v) => `Open gate when sensorValue < ${v}`,
  },
  previewSimSlider: {
    label: 'Rain Reading',
    min: 200,
    max: 1023,
    lowLabel: 'Wet',
    highLabel: 'Dry',
    defaultValue: 500,
  },
  indentedBlockTypes: ['SERVO_OPEN', 'SERVO_CLOSE'],
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    const alert = basicAlertBehavior(types, {
      read: 'READ_RAIN',
      condition: 'IF_RAIN',
      needsBuzzer: false,
      needsElse: true,
    });
    return {
      ...alert,
      hasLedOn: types.includes('SERVO_OPEN'),
      hasLedOff: types.includes('SERVO_CLOSE'),
      hasOledDry: types.includes('SERVO_OPEN'),
      hasOledOk: types.includes('SERVO_CLOSE'),
    };
  },
  isSimEffective: (b) =>
    Boolean(b.hasRead && b.hasIfDry && b.hasLedOn && b.hasLedOff && b.hasElseWet && b.hasOledDry && b.hasOledOk),
  blocksToCode,
  validate: (s, l, v) => validateSequence(s, l, CORRECT_SETUP, CORRECT_LOOP, v, CORRECT_VARIABLES),
  successMessage: '✅ Correct! Your Smart Rainwater Conservation program matches the reference code.',
  hint: 'VARIABLES → SERVO attach → pinMode rain → Serial → READ_RAIN → SERIAL_LOG → READ_SERVO_POS → IF → OPEN → ELSE → CLOSE → END_IF → DELAY_1000',
  completedSolution: {
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    variables: CORRECT_VARIABLES,
    threshold: DEFAULT_THRESHOLD,
  },
  persistProgram: saveRainwaterProgram,
  clearProgram: clearRainwaterProgram,
  loadProgram: () => {
    const saved = loadRainwaterProgram();
    return saved;
  },
};
