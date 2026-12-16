import type { BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { basicAlertBehavior, isBasicAlertEffective, loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { emitDelay, validateSequence } from '../../../shared/blockHelpers';
import { clearSmokeProgram, loadSmokeProgram, saveSmokeProgram } from '../programStorage';

/** Pins match the Smoke Alert coding section (sensor A0, LED D3, buzzer D4). */
const SENSOR_PIN = 'A0';
const LED_PIN = 3;
const BUZZER_PIN = 4;
const DEFAULT_THRESHOLD = 300;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_SENSOR_PIN', `const int sensorPin = ${SENSOR_PIN}`, 'MQ-2 sensor analog output'),
    varBlock('VAR_LED_PIN', `const int ledPin = ${LED_PIN}`, 'LED on digital pin D3'),
    varBlock('VAR_BUZZER_PIN', `const int buzzerPin = ${BUZZER_PIN}`, 'Buzzer on digital pin D4'),
    varBlock('VAR_THRESHOLD', `const int threshold = ${DEFAULT_THRESHOLD}`, 'Smoke detection threshold'),
  ],
  setup: [
    { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Warning LED pin', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer pin', color: '#fbbf24', icon: '🔔' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
  ],
  loop: [
    { type: 'READ_SENSOR', label: 'Read MQ2 Sensor', sub: 'analogRead(sensorPin)', color: '#22c55e', icon: '💨' },
    { type: 'SERIAL_LOG', label: 'Print Sensor Value', sub: 'Serial.println(sensorValue)', color: '#38bdf8', icon: '📟' },
    { type: 'IF_DETECTED', label: 'If Smoke Detected', sub: 'sensorValue > threshold', color: '#f97316', icon: '⚠️' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
    { type: 'ELSE', label: 'Else — Air Safe', sub: '} else {', color: '#38bdf8', icon: '✅' },
    { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
    { type: 'END_IF', label: 'End If / Else', sub: '} close if-else', color: '#64748b', icon: '⬛' },
    { type: 'DELAY_1000', label: 'Wait 1 s', sub: 'delay(1000)', color: '#38bdf8', icon: '⏱' },
  ],
};

const CORRECT_VARIABLES = [
  'VAR_SENSOR_PIN',
  'VAR_LED_PIN',
  'VAR_BUZZER_PIN',
  'VAR_THRESHOLD',
];

const CORRECT_SETUP = ['PINMODE_LED', 'PINMODE_BUZZER', 'SERIAL_BEGIN'];
const CORRECT_LOOP = [
  'READ_SENSOR',
  'SERIAL_LOG',
  'IF_DETECTED',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_1000',
];

/** Palette label is the declaration — append `;` when emitting code. */
function emitVariables(variables: PlacedBlock[], threshold: number): string[] {
  const byType = new Map(PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      if (b.type === 'VAR_THRESHOLD') {
        return `const int threshold = ${threshold};`;
      }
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

    if (b.type === 'READ_SENSOR') {
      lines.push(`${pad}int sensorValue = analogRead(sensorPin);`);
      continue;
    }
    if (b.type === 'SERIAL_LOG') {
      lines.push(`${pad}Serial.print("Sensor Value: ");`);
      lines.push(`${pad}Serial.println(sensorValue);`);
      continue;
    }
    if (b.type === 'IF_DETECTED') {
      lines.push(`${pad}if (sensorValue > threshold) {`);
      indent++;
      continue;
    }
    if (b.type === 'ELSE') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}} else {`);
      indent++;
      continue;
    }
    if (b.type === 'END_IF') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      continue;
    }
    if (b.type === 'LED_ON') lines.push(`${pad}digitalWrite(ledPin, HIGH);`);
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
  const setupLines = setupBlocks
    .map((b) => {
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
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
  themeAccent: '#ef4444',
  loopZoneColor: '#ef4444',
  PreviewComponent: createCircuitPreview('gas-alert', {
    ledPin: `D${LED_PIN}`,
    buzzerPin: `D${BUZZER_PIN}`,
  }),
  thresholdPanel: {
    label: 'Smoke Threshold',
    min: 100,
    max: 900,
    helpText: (v) => `Alert when sensorValue > ${v}`,
  },
  previewSimSlider: {
    label: 'MQ2 A0',
    min: 0,
    max: 1023,
    lowLabel: 'Clear air',
    highLabel: 'Smoke detected',
    defaultValue: 420,
  },
  indentedBlockTypes: ['LED_ON', 'BUZZER_ON', 'LED_OFF', 'BUZZER_OFF'],
  getSimBehavior: (blocks) =>
    basicAlertBehavior(loopTypes(blocks), {
      read: 'READ_SENSOR',
      condition: 'IF_DETECTED',
      needsBuzzer: true,
      needsElse: true,
    }),
  isSimEffective: (b) => isBasicAlertEffective(b, { needsBuzzer: true, needsElse: true }),
  blocksToCode,
  validate: (s, l, v) => validateSequence(s, l, CORRECT_SETUP, CORRECT_LOOP, v, CORRECT_VARIABLES),
  successMessage: '✅ Correct! Your Smoke Alert program matches the reference code.',
  hint: 'VARIABLES → READ_SENSOR → SERIAL_LOG → IF_DETECTED → LED_ON + BUZZER_ON → ELSE → LED_OFF + BUZZER_OFF → END_IF → DELAY_1000',
  completedSolution: {
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    variables: CORRECT_VARIABLES,
    threshold: DEFAULT_THRESHOLD,
  },
  persistProgram: saveSmokeProgram,
  clearProgram: clearSmokeProgram,
  loadProgram: () => {
    const saved = loadSmokeProgram();
    return saved;
  },
};
