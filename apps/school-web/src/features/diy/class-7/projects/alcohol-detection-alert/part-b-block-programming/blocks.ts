import type { BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { basicAlertBehavior, isBasicAlertEffective, loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { emitDelay, validateSequence } from '../../../shared/blockHelpers';
import { clearAlcoholProgram, loadAlcoholProgram, saveAlcoholProgram } from '../programStorage';

/** Pins match AlcoholDetectionLab wiring (MQ3 → A0, LED → D7, Buzzer → D8). */
const MQ3_PIN = 'A0';
const LED_PIN = 7;
const BUZZER_PIN = 8;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_MQ3_PIN', `const int mq3Pin = ${MQ3_PIN}`, 'MQ3 analog output'),
    varBlock('VAR_LED_PIN', `const int ledPin = ${LED_PIN}`, 'LED on digital pin D7'),
    varBlock('VAR_BUZZER_PIN', `const int buzzerPin = ${BUZZER_PIN}`, 'Buzzer on digital pin D8'),
    varBlock('VAR_SENSOR_VALUE', 'int sensorValue = 0', 'Analog reading'),
    varBlock('VAR_THRESHOLD', 'int threshold = 300', 'Alcohol detection threshold'),
  ],
  setup: [
    { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Alert LED pin', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer pin', color: '#fbbf24', icon: '🔔' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Enable serial monitor', color: '#38bdf8', icon: '📡' },
  ],
  loop: [
    { type: 'READ_SENSOR', label: 'Read MQ3 Sensor', sub: 'sensorValue = analogRead(mq3Pin)', color: '#22c55e', icon: '🍷' },
    { type: 'SERIAL_LOG', label: 'Print Alcohol Level', sub: 'Serial.print Alcohol Level', color: '#38bdf8', icon: '📟' },
    { type: 'IF_DETECTED', label: 'If Alcohol Detected', sub: 'sensorValue > threshold', color: '#f97316', icon: '⚠️' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
    { type: 'ELSE', label: 'Else — Safe Breath', sub: '} else {', color: '#38bdf8', icon: '✅' },
    { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
    { type: 'END_IF', label: 'End If / Else', sub: '} close if-else', color: '#64748b', icon: '⬛' },
    { type: 'DELAY_200', label: 'Wait 200 ms', sub: 'delay(200)', color: '#38bdf8', icon: '⏱' },
  ],
};

const CORRECT_VARIABLES = [
  'VAR_MQ3_PIN',
  'VAR_LED_PIN',
  'VAR_BUZZER_PIN',
  'VAR_SENSOR_VALUE',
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
  'DELAY_200',
];

/** Palette label is the declaration — append `;` when emitting code. */
function emitVariables(variables: PlacedBlock[], threshold: number): string[] {
  const byType = new Map(PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      if (b.type === 'VAR_THRESHOLD') {
        return `int threshold = ${threshold};`;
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
      lines.push(`${pad}sensorValue = analogRead(mq3Pin);`);
      continue;
    }
    if (b.type === 'SERIAL_LOG') {
      lines.push(`${pad}Serial.print("Alcohol Level: ");`);
      lines.push(`${pad}Serial.println(sensorValue);`);
      continue;
    }
    if (b.type === 'IF_DETECTED') {
      lines.push(`${pad}if(sensorValue > threshold)`);
      lines.push(`${pad}{`);
      indent++;
      continue;
    }
    if (b.type === 'ELSE') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      lines.push(`${'  '.repeat(indent)}else`);
      lines.push(`${'  '.repeat(indent)}{`);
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

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup()
{
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop()
{
${loopLines.length ? loopLines.join('\n') : ''}
}`;
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: PALETTE,
  defaultThreshold: 300,
  themeAccent: '#e11d48',
  loopZoneColor: '#e11d48',
  PreviewComponent: createCircuitPreview('gas-alert', {
    ledPin: `D${LED_PIN}`,
    buzzerPin: `D${BUZZER_PIN}`,
  }),
  thresholdPanel: {
    label: 'Alert Threshold',
    min: 100,
    max: 900,
    helpText: (v) => `Alert when sensorValue > ${v}`,
  },
  previewSimSlider: {
    label: 'MQ3 A0',
    min: 0,
    max: 1023,
    lowLabel: 'Safe',
    highLabel: 'Alcohol detected',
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
  successMessage: '✅ Correct! Your Alcohol Detection program matches the reference code.',
  hint: 'VARIABLES → READ_SENSOR → SERIAL_LOG → IF_DETECTED → LED_ON + BUZZER_ON → ELSE → LED_OFF + BUZZER_OFF → END_IF → DELAY_200',
  completedSolution: {
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    variables: CORRECT_VARIABLES,
    threshold: 300,
  },
  persistProgram: saveAlcoholProgram,
  clearProgram: clearAlcoholProgram,
  loadProgram: () => {
    const saved = loadAlcoholProgram();
    return saved;
  },
};
