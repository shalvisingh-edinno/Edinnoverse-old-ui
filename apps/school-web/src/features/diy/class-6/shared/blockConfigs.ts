import type { BlockDef, BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../shared/block-programming/types';
import { createCircuitPreview, type CircuitPreviewMode } from '../../shared/block-programming/CircuitPreview';
import { basicAlertBehavior, isBasicAlertEffective, loopTypes } from '../../shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay, validateSequence } from '../../class-7/shared/blockHelpers';

type DelayBlockType = 'DELAY_200' | 'DELAY_500' | 'DELAY_1000';

function delayBlock(type: DelayBlockType) {
  const block = TIMING_BLOCKS.find((b) => b.type === type);
  if (!block) throw new Error(`Unknown delay block: ${type}`);
  return block;
}

const END_IF_BLOCK = {
  type: 'END_IF',
  label: 'End If / Else',
  sub: '} — close if-else',
  color: '#64748b',
  icon: '⬛',
} as const;

function elseBlock(label: string, icon = '↔️') {
  return { type: 'ELSE', label, sub: '} else {', color: '#38bdf8', icon };
}

function isElseBlock(type: string) {
  return type === 'ELSE' || type === 'ELSE_WET';
}

function buildLoopLines(
  blocks: PlacedBlock[],
  emitBlock: (block: PlacedBlock, pad: string) => string | string[] | null,
  openIfTypes: string[],
): string[] {
  let indent = 1;
  const lines: string[] = [];
  for (const b of blocks) {
    const pad = '  '.repeat(indent);
    if (openIfTypes.includes(b.type)) {
      const line = emitBlock(b, pad);
      if (line) lines.push(...(Array.isArray(line) ? line : [line]));
      indent += 1;
      continue;
    }
    if (isElseBlock(b.type)) {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}} else {`);
      indent += 1;
      continue;
    }
    if (b.type === 'END_IF') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      continue;
    }
    const line = emitBlock(b, pad);
    if (line) lines.push(...(Array.isArray(line) ? line : [line]));
    else {
      const delayLine = emitDelay(b.type, pad);
      if (delayLine) lines.push(delayLine);
    }
  }
  return lines;
}

/** Shared Class 6 variable / include emitters — one type → one code line (or multi-line). */
const VAR_CODE: Record<string, string | string[]> = {
  INCLUDE_WIRE: '#include <Wire.h>',
  INCLUDE_LCD: '#include <LiquidCrystal_I2C.h>',
  INCLUDE_DHT: '#include <DHT.h>',
  DEFINE_DHTPIN: '#define DHTPIN 2',
  DEFINE_DHTTYPE: '#define DHTTYPE DHT11',
  DEFINE_BUZZER_PIN: '#define BUZZER_PIN 8',
  OBJ_DHT: 'DHT dht(DHTPIN, DHTTYPE);',
  OBJ_LCD: 'LiquidCrystal_I2C lcd(0x27, 16, 2);',
  VAR_SENSOR_PIN_A0: 'int sensorPin = A0;',
  VAR_SENSOR_PIN_D2: 'int sensorPin = 2;',
  VAR_LDR_PIN: 'int ldrPin = A0;',
  VAR_PIR_PIN: 'int pirPin = 2;',
  VAR_TRIG_PIN: 'int trigPin = 9;',
  VAR_ECHO_PIN: 'int echoPin = 10;',
  VAR_LED_PIN_7: 'int ledPin = 7;',
  VAR_LED_PIN_13: 'int ledPin = 13;',
  VAR_BUZZER_PIN: 'int buzzerPin = 8;',
  VAR_SENSOR_VALUE: 'int sensorValue = 0;',
  VAR_LIGHT_VALUE: 'int lightValue = 0;',
  VAR_MOTION: 'int motion = 0;',
  VAR_MOTION_STATE: 'int motionState = 0;',
  VAR_DURATION: 'long duration;',
  VAR_DISTANCE: 'int distance;',
  VAR_COUNT: 'int count = 0;',
  VAR_SENSOR_STATE: 'int sensorState = 0;',
  VAR_LAST_STATE: 'int lastState = 0;',
};

function emitVariableBlocks(blocks: PlacedBlock[]): string[] {
  const lines: string[] = [];
  for (const b of blocks) {
    const code = VAR_CODE[b.type];
    if (!code) continue;
    lines.push(...(Array.isArray(code) ? code : [code]));
  }
  return lines;
}

/** Auto-add library #includes only when the student has not placed INCLUDE blocks yet. */
function resolveSensorIncludes(...zones: PlacedBlock[][]): string[] {
  const types = new Set(zones.flat().map((b) => b.type));
  const needsLcd = ['OBJ_LCD', 'LCD_INIT', 'LCD_SHOW', 'LCD_SHOW_TEMP', 'LCD_SHOW_HUMID']
    .some((t) => types.has(t));
  const needsDht = ['OBJ_DHT', 'DHT_BEGIN', 'READ_TEMP', 'DEFINE_DHTPIN', 'DEFINE_DHTTYPE']
    .some((t) => types.has(t));

  const includes: string[] = [];
  const hasManualWire = types.has('INCLUDE_WIRE');
  const hasManualLcd = types.has('INCLUDE_LCD');
  const hasManualDht = types.has('INCLUDE_DHT');
  if (needsLcd) {
    if (!hasManualWire) includes.push('#include <Wire.h>');
    if (!hasManualLcd) includes.push('#include <LiquidCrystal_I2C.h>');
  }
  if (needsDht && !hasManualDht) {
    includes.push('#include <DHT.h>');
  }
  return includes;
}

function assembleSketch(
  variableBlocks: PlacedBlock[],
  setupLines: string[],
  loopLines: string[],
  setupBlocks: PlacedBlock[] = [],
  loopBlocks: PlacedBlock[] = [],
): string {
  const top = [
    ...resolveSensorIncludes(variableBlocks, setupBlocks, loopBlocks),
    ...emitVariableBlocks(variableBlocks),
  ];
  return [
    ...(top.length ? [...top, ''] : []),
    'void setup() {',
    ...(setupLines.length ? setupLines : []),
    '}',
    '',
    'void loop() {',
    ...(loopLines.length ? loopLines : []),
    '}',
  ].join('\n');
}

function buildConfig(options: {
  title: string;
  wiringComment: string;
  themeAccent: string;
  palette: BlockPaletteConfig;
  correctVariables?: string[];
  correctSetup: string[];
  correctLoop: string[];
  defaultThreshold: number;
  successMessage: string;
  hint: string;
  previewMode: CircuitPreviewMode;
  previewOptions?: { ledPin?: string; buzzerPin?: string };
  thresholdPanel?: BlockProgrammingConfig['thresholdPanel'];
  previewSimSlider?: BlockProgrammingConfig['previewSimSlider'];
  simRead?: string;
  simCondition?: string;
  simNeedsBuzzer?: boolean;
  getSimBehavior?: BlockProgrammingConfig['getSimBehavior'];
  isSimEffective?: BlockProgrammingConfig['isSimEffective'];
  indentedBlockTypes?: string[];
  blocksToCode: (
    setup: PlacedBlock[],
    loop: PlacedBlock[],
    threshold: number,
    variables?: PlacedBlock[],
  ) => string;
}): BlockProgrammingConfig {
  const getSimBehavior = options.getSimBehavior ?? ((loopBlocks: PlacedBlock[]) => basicAlertBehavior(loopTypes(loopBlocks), {
    read: options.simRead ?? 'READ_ANALOG',
    condition: options.simCondition ?? 'IF_DRY',
    needsBuzzer: options.simNeedsBuzzer,
  }));

  return {
    palette: options.palette,
    defaultThreshold: options.defaultThreshold,
    themeAccent: options.themeAccent,
    loopZoneColor: options.themeAccent,
    PreviewComponent: createCircuitPreview(options.previewMode, options.previewOptions),
    thresholdPanel: options.thresholdPanel,
    previewSimSlider: options.previewSimSlider,
    getSimBehavior,
    isSimEffective: options.isSimEffective ?? ((b) => isBasicAlertEffective(b, { needsBuzzer: options.simNeedsBuzzer })),
    blocksToCode: options.blocksToCode,
    validate: (s, l, v) => validateSequence(
      s,
      l,
      options.correctSetup,
      options.correctLoop,
      v,
      options.correctVariables,
    ),
    successMessage: options.successMessage,
    hint: options.hint,
    completedSolution: {
      setup: options.correctSetup,
      loop: options.correctLoop,
      variables: options.correctVariables,
      threshold: options.defaultThreshold,
    },
    ...(options.indentedBlockTypes && { indentedBlockTypes: options.indentedBlockTypes }),
  };
}

function varBlock(type: string, label: string, sub: string): BlockDef {
  return { type, label, sub, color: '#a78bfa', icon: '📦' };
}

// ── 1. Soil Dryness Indicator (A0 → sensor, D7 → LED) ─────────────────────

const SOIL_VARS = ['VAR_SENSOR_PIN_A0', 'VAR_LED_PIN_7', 'VAR_SENSOR_VALUE'];
const SOIL_SETUP = ['PINMODE_LED', 'SERIAL_BEGIN'];
const SOIL_LOOP = [
  'READ_ANALOG',
  'SERIAL_PRINT',
  'IF_DRY',
  'LED_ON',
  'ELSE_WET',
  'LED_OFF',
  'END_IF',
  'DELAY_500',
];

export const soilDrynessBlockConfig = buildConfig({
  title: 'Soil Dryness Indicator',
  wiringComment: 'A0 → Soil sensor | D7 → LED',
  themeAccent: '#4caf50',
  defaultThreshold: 600,
  successMessage: '✅ Correct! Soil dryness if/else program is complete.',
  hint: 'VARIABLES → READ_ANALOG → SERIAL_PRINT → IF_DRY → LED_ON → ELSE_WET → LED_OFF → END_IF → DELAY_500',
  previewMode: 'soil-led',
  previewOptions: { ledPin: 'D7' },
  thresholdPanel: {
    label: 'Dry Threshold',
    min: 100,
    max: 900,
    helpText: (v) => `Alert when sensorValue > ${v}`,
  },
  previewSimSlider: {
    label: 'Simulated Sensor Value',
    min: 0,
    max: 1023,
    lowLabel: 'Wet',
    highLabel: 'Dry',
    defaultValue: 700,
  },
  simRead: 'READ_ANALOG',
  simCondition: 'IF_DRY',
  correctVariables: SOIL_VARS,
  correctSetup: SOIL_SETUP,
  correctLoop: SOIL_LOOP,
  indentedBlockTypes: ['LED_ON', 'LED_OFF'],
  palette: {
    variables: [
      varBlock('VAR_SENSOR_PIN_A0', 'int sensorPin = A0', 'Soil sensor pin'),
      varBlock('VAR_LED_PIN_7', 'int ledPin = 7', 'Status LED pin'),
      varBlock('VAR_SENSOR_VALUE', 'int sensorValue = 0', 'Analog reading'),
    ],
    setup: [
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Status LED on D7', color: '#ef4444', icon: '🔴' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    ],
    loop: [
      { type: 'READ_ANALOG', label: 'Read Soil Sensor', sub: 'analogRead(sensorPin)', color: '#22c55e', icon: '🌱' },
      { type: 'SERIAL_PRINT', label: 'Print Sensor Value', sub: 'Serial.println(sensorValue)', color: '#38bdf8', icon: '📟' },
      { type: 'IF_DRY', label: 'If Soil is DRY', sub: 'sensorValue > threshold', color: '#f97316', icon: '🌵' },
      { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
      { type: 'ELSE_WET', label: 'Else — Soil is WET', sub: '} else {', color: '#38bdf8', icon: '💧' },
      { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      END_IF_BLOCK,
      delayBlock('DELAY_500'),
    ],
  },
  blocksToCode(s, l, threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      return '';
    }).filter(Boolean);
    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_ANALOG') return `${pad}sensorValue = analogRead(sensorPin);`;
      if (b.type === 'SERIAL_PRINT') return `${pad}Serial.println(sensorValue);`;
      if (b.type === 'IF_DRY') return `${pad}if (sensorValue > ${threshold}) {`;
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(ledPin, HIGH);`;
      if (b.type === 'LED_OFF') return `${pad}  digitalWrite(ledPin, LOW);`;
      return null;
    }, ['IF_DRY']);
    return assembleSketch(variables, setup, loop);
  },
});

// ── 2. Motion Detection Light (D2 PIR, D7 LED, D8 Buzzer) ─────────────────

const MOTION_VARS = ['VAR_PIR_PIN', 'VAR_LED_PIN_7', 'VAR_BUZZER_PIN', 'VAR_MOTION_STATE'];
const MOTION_SETUP = ['PINMODE_PIR', 'PINMODE_LED', 'PINMODE_BUZZER'];
const MOTION_LOOP = [
  'READ_PIR',
  'IF_MOTION',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
];

export const motionDetectionBlockConfig = buildConfig({
  title: 'Motion Detection Light',
  wiringComment: 'D2 → PIR OUT | D7 → LED | D8 → Buzzer',
  themeAccent: '#7c4dff',
  defaultThreshold: 1,
  successMessage: '✅ Correct! Motion detection if/else program is complete.',
  hint: 'VARIABLES → READ_PIR → IF_MOTION → LED_ON → BUZZER_ON → ELSE → LED_OFF → BUZZER_OFF → END_IF',
  previewMode: 'pir-motion',
  previewOptions: { ledPin: 'D7', buzzerPin: 'D8' },
  thresholdPanel: null,
  previewSimSlider: { label: 'PIR Sensor', min: 0, max: 100, lowLabel: 'Still', highLabel: 'Motion', defaultValue: 80 },
  simRead: 'READ_PIR',
  simCondition: 'IF_MOTION',
  simNeedsBuzzer: true,
  correctVariables: MOTION_VARS,
  correctSetup: MOTION_SETUP,
  correctLoop: MOTION_LOOP,
  indentedBlockTypes: ['LED_ON', 'BUZZER_ON', 'LED_OFF', 'BUZZER_OFF'],
  palette: {
    variables: [
      varBlock('VAR_PIR_PIN', 'int pirPin = 2', 'PIR sensor pin'),
      varBlock('VAR_LED_PIN_7', 'int ledPin = 7', 'LED pin'),
      varBlock('VAR_BUZZER_PIN', 'int buzzerPin = 8', 'Buzzer pin'),
      varBlock('VAR_MOTION_STATE', 'int motionState = 0', 'PIR reading'),
    ],
    setup: [
      { type: 'PINMODE_PIR', label: 'pinMode(pirPin, INPUT)', sub: 'PIR on D2', color: '#7c4dff', icon: '👁' },
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Light on D7', color: '#ffd740', icon: '💡' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer D8', color: '#fbbf24', icon: '🔔' },
    ],
    loop: [
      { type: 'READ_PIR', label: 'Read PIR Sensor', sub: 'digitalRead(pirPin)', color: '#7c4dff', icon: '👁' },
      { type: 'IF_MOTION', label: 'If Motion Detected', sub: 'motionState == HIGH', color: '#f97316', icon: '🚶' },
      { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ffd740', icon: '💡' },
      { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
      elseBlock('Else — No Motion', '🌙'),
      { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
      END_IF_BLOCK,
    ],
  },
  blocksToCode(s, l, _threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'PINMODE_PIR') return '  pinMode(pirPin, INPUT);';
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
      return '';
    }).filter(Boolean);
    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_PIR') return `${pad}motionState = digitalRead(pirPin);`;
      if (b.type === 'IF_MOTION') return `${pad}if (motionState == HIGH) {`;
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(ledPin, HIGH);`;
      if (b.type === 'BUZZER_ON') return `${pad}  digitalWrite(buzzerPin, HIGH);`;
      if (b.type === 'LED_OFF') return `${pad}  digitalWrite(ledPin, LOW);`;
      if (b.type === 'BUZZER_OFF') return `${pad}  digitalWrite(buzzerPin, LOW);`;
      return null;
    }, ['IF_MOTION']);
    return assembleSketch(variables, setup, loop);
  },
});

// ── 3. Auto Headlight (A0 LDR, D7 LED) ────────────────────────────────────

const HEADLIGHT_VARS = ['VAR_LDR_PIN', 'VAR_LED_PIN_7', 'VAR_LIGHT_VALUE'];
const HEADLIGHT_SETUP = ['PINMODE_LED', 'SERIAL_BEGIN'];
const HEADLIGHT_LOOP = [
  'READ_LDR',
  'SERIAL_PRINT',
  'IF_DARK',
  'LED_ON',
  'ELSE',
  'LED_OFF',
  'END_IF',
  'DELAY_200',
];

export const autoHeadlightBlockConfig = buildConfig({
  title: 'Automatic Car Headlight',
  wiringComment: 'A0 → LDR | D7 → LED',
  themeAccent: '#ffd740',
  defaultThreshold: 500,
  successMessage: '✅ Correct! Auto headlight if/else program is complete.',
  hint: 'VARIABLES → READ_LDR → SERIAL_PRINT → IF_DARK → LED_ON → ELSE → LED_OFF → END_IF → DELAY_200',
  previewMode: 'ldr-dark',
  previewOptions: { ledPin: 'D7' },
  thresholdPanel: {
    label: 'Dark Threshold',
    min: 100,
    max: 900,
    helpText: (v) => `Headlight ON when lightValue > ${v}`,
  },
  previewSimSlider: { label: 'Light Value', min: 0, max: 1023, lowLabel: 'Bright', highLabel: 'Dark', defaultValue: 600 },
  simRead: 'READ_LDR',
  simCondition: 'IF_DARK',
  correctVariables: HEADLIGHT_VARS,
  correctSetup: HEADLIGHT_SETUP,
  correctLoop: HEADLIGHT_LOOP,
  indentedBlockTypes: ['LED_ON', 'LED_OFF'],
  palette: {
    variables: [
      varBlock('VAR_LDR_PIN', 'int ldrPin = A0', 'LDR sensor pin'),
      varBlock('VAR_LED_PIN_7', 'int ledPin = 7', 'Headlight LED pin'),
      varBlock('VAR_LIGHT_VALUE', 'int lightValue = 0', 'Analog reading'),
    ],
    setup: [
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Headlight D7', color: '#ffd740', icon: '🚗' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    ],
    loop: [
      { type: 'READ_LDR', label: 'Read LDR Sensor', sub: 'analogRead(ldrPin)', color: '#ce93d8', icon: '☀️' },
      { type: 'SERIAL_PRINT', label: 'Print Light Value', sub: 'Serial.println(lightValue)', color: '#38bdf8', icon: '📟' },
      { type: 'IF_DARK', label: 'If It Is Dark', sub: 'lightValue > threshold', color: '#1e293b', icon: '🌙' },
      { type: 'LED_ON', label: 'Headlight ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ffd740', icon: '💡' },
      elseBlock('Else — It Is Bright', '☀️'),
      { type: 'LED_OFF', label: 'Headlight OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      END_IF_BLOCK,
      delayBlock('DELAY_200'),
    ],
  },
  blocksToCode(s, l, threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      return '';
    }).filter(Boolean);
    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_LDR') return `${pad}lightValue = analogRead(ldrPin);`;
      if (b.type === 'SERIAL_PRINT') return `${pad}Serial.println(lightValue);`;
      if (b.type === 'IF_DARK') return `${pad}if (lightValue > ${threshold}) {`;
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(ledPin, HIGH);`;
      if (b.type === 'LED_OFF') return `${pad}  digitalWrite(ledPin, LOW);`;
      return null;
    }, ['IF_DARK']);
    return assembleSketch(variables, setup, loop);
  },
});

// ── 4. Intrusion Alert (D2 PIR, D7 LED, D8 Buzzer) ────────────────────────

const INTRUSION_VARS = ['VAR_PIR_PIN', 'VAR_LED_PIN_7', 'VAR_BUZZER_PIN', 'VAR_MOTION'];
const INTRUSION_SETUP = ['PINMODE_PIR', 'PINMODE_LED', 'PINMODE_BUZZER'];
const INTRUSION_LOOP = ['READ_PIR', 'IF_MOTION', 'LED_ON', 'BUZZER_ON', 'ELSE', 'LED_OFF', 'BUZZER_OFF', 'END_IF'];

export const intrusionAlertBlockConfig = buildConfig({
  title: 'Intrusion Alert System',
  wiringComment: 'D2 → PIR | D7 → LED | D8 → Buzzer',
  themeAccent: '#ef4444',
  defaultThreshold: 1,
  successMessage: '✅ Correct! Intrusion alert program is complete.',
  hint: 'VARIABLES → READ_PIR → IF_MOTION → LED_ON → BUZZER_ON → ELSE → LED_OFF → BUZZER_OFF → END_IF',
  previewMode: 'pir-motion',
  previewOptions: { ledPin: 'D7', buzzerPin: 'D8' },
  thresholdPanel: null,
  previewSimSlider: { label: 'PIR Sensor', min: 0, max: 100, lowLabel: 'Clear', highLabel: 'Intruder', defaultValue: 85 },
  simRead: 'READ_PIR',
  simCondition: 'IF_MOTION',
  simNeedsBuzzer: true,
  correctVariables: INTRUSION_VARS,
  correctSetup: INTRUSION_SETUP,
  correctLoop: INTRUSION_LOOP,
  indentedBlockTypes: ['LED_ON', 'BUZZER_ON', 'LED_OFF', 'BUZZER_OFF'],
  palette: {
    variables: [
      varBlock('VAR_PIR_PIN', 'int pirPin = 2', 'PIR sensor pin'),
      varBlock('VAR_LED_PIN_7', 'int ledPin = 7', 'Alert LED pin'),
      varBlock('VAR_BUZZER_PIN', 'int buzzerPin = 8', 'Buzzer pin'),
      varBlock('VAR_MOTION', 'int motion = 0', 'PIR reading'),
    ],
    setup: [
      { type: 'PINMODE_PIR', label: 'pinMode(pirPin, INPUT)', sub: 'PIR on D2', color: '#7c4dff', icon: '👁' },
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Alert LED D7', color: '#ef4444', icon: '🔴' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer D8', color: '#fbbf24', icon: '🔔' },
    ],
    loop: [
      { type: 'READ_PIR', label: 'Read PIR Sensor', sub: 'motion = digitalRead(pirPin)', color: '#7c4dff', icon: '👁' },
      { type: 'IF_MOTION', label: 'If Intruder Detected', sub: 'motion == HIGH', color: '#ef4444', icon: '🚨' },
      { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
      { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
      elseBlock('Else — All Clear', '✅'),
      { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
      END_IF_BLOCK,
    ],
  },
  blocksToCode(s, l, _threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'PINMODE_PIR') return '  pinMode(pirPin, INPUT);';
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
      return '';
    }).filter(Boolean);
    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_PIR') return `${pad}motion = digitalRead(pirPin);`;
      if (b.type === 'IF_MOTION') return `${pad}if (motion == HIGH) {`;
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(ledPin, HIGH);`;
      if (b.type === 'BUZZER_ON') return `${pad}  digitalWrite(buzzerPin, HIGH);`;
      if (b.type === 'LED_OFF') return `${pad}  digitalWrite(ledPin, LOW);`;
      if (b.type === 'BUZZER_OFF') return `${pad}  digitalWrite(buzzerPin, LOW);`;
      return null;
    }, ['IF_MOTION']);
    return assembleSketch(variables, setup, loop);
  },
});

// ── 5. Obstacle Alert (D9 Trig, D10 Echo, D7 LED, D8 Buzzer) ────────────────

const OBSTACLE_VARS = ['VAR_TRIG_PIN', 'VAR_ECHO_PIN', 'VAR_LED_PIN_7', 'VAR_BUZZER_PIN', 'VAR_DURATION', 'VAR_DISTANCE'];
const OBSTACLE_SETUP = ['PINMODE_TRIG', 'PINMODE_ECHO', 'PINMODE_LED', 'PINMODE_BUZZER', 'SERIAL_BEGIN'];
const OBSTACLE_LOOP = [
  'READ_DISTANCE',
  'SERIAL_PRINT',
  'IF_CLOSE',
  'LED_ON',
  'BUZZER_ON',
  'ELSE',
  'LED_OFF',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_200',
];

export const obstacleAlertBlockConfig = buildConfig({
  title: 'Obstacle Alert System',
  wiringComment: 'D9 → Trig | D10 → Echo | D7 → LED | D8 → Buzzer',
  themeAccent: '#1e88e5',
  defaultThreshold: 20,
  successMessage: '✅ Correct! Obstacle alert if/else program is complete.',
  hint: 'VARIABLES → READ_DISTANCE → SERIAL_PRINT → IF_CLOSE → LED_ON + BUZZER_ON → ELSE → LED_OFF + BUZZER_OFF → END_IF → DELAY_200',
  previewMode: 'distance-alert',
  previewOptions: { ledPin: 'D7', buzzerPin: 'D8' },
  thresholdPanel: {
    label: 'Distance Limit',
    min: 5,
    max: 80,
    unit: ' cm',
    helpText: (v) => `Alert when distance < ${v} cm`,
  },
  previewSimSlider: { label: 'Distance', min: 5, max: 100, lowLabel: 'Near', highLabel: 'Far', defaultValue: 12 },
  simRead: 'READ_DISTANCE',
  simCondition: 'IF_CLOSE',
  simNeedsBuzzer: true,
  correctVariables: OBSTACLE_VARS,
  correctSetup: OBSTACLE_SETUP,
  correctLoop: OBSTACLE_LOOP,
  indentedBlockTypes: ['LED_ON', 'BUZZER_ON', 'LED_OFF', 'BUZZER_OFF'],
  palette: {
    variables: [
      varBlock('VAR_TRIG_PIN', 'int trigPin = 9', 'HC-SR04 Trig'),
      varBlock('VAR_ECHO_PIN', 'int echoPin = 10', 'HC-SR04 Echo'),
      varBlock('VAR_LED_PIN_7', 'int ledPin = 7', 'Alert LED pin'),
      varBlock('VAR_BUZZER_PIN', 'int buzzerPin = 8', 'Buzzer pin'),
      varBlock('VAR_DURATION', 'long duration', 'Echo pulse time'),
      varBlock('VAR_DISTANCE', 'int distance', 'Distance in cm'),
    ],
    setup: [
      { type: 'PINMODE_TRIG', label: 'pinMode(trigPin, OUTPUT)', sub: 'HC-SR04 Trig D9', color: '#ab47bc', icon: '📡' },
      { type: 'PINMODE_ECHO', label: 'pinMode(echoPin, INPUT)', sub: 'HC-SR04 Echo D10', color: '#1e88e5', icon: '📥' },
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Alert LED D7', color: '#ef4444', icon: '🔴' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer D8', color: '#fbbf24', icon: '🔔' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    ],
    loop: [
      { type: 'READ_DISTANCE', label: 'Read Distance', sub: 'TRIG pulse → distance cm', color: '#1e88e5', icon: '📏' },
      { type: 'SERIAL_PRINT', label: 'Print Distance', sub: 'Serial.println(distance)', color: '#38bdf8', icon: '📟' },
      { type: 'IF_CLOSE', label: 'If Obstacle Close', sub: 'distance < threshold', color: '#ef4444', icon: '⚠️' },
      { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
      { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
      elseBlock('Else — Path Clear', '🛣️'),
      { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
      END_IF_BLOCK,
      delayBlock('DELAY_200'),
    ],
  },
  blocksToCode(s, l, threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'PINMODE_TRIG') return '  pinMode(trigPin, OUTPUT);';
      if (b.type === 'PINMODE_ECHO') return '  pinMode(echoPin, INPUT);';
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      return '';
    }).filter(Boolean);
    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_DISTANCE') {
        return [
          `${pad}digitalWrite(trigPin, LOW);`,
          `${pad}delayMicroseconds(2);`,
          `${pad}digitalWrite(trigPin, HIGH);`,
          `${pad}delayMicroseconds(10);`,
          `${pad}digitalWrite(trigPin, LOW);`,
          `${pad}duration = pulseIn(echoPin, HIGH);`,
          `${pad}distance = duration * 0.034 / 2;`,
        ];
      }
      if (b.type === 'SERIAL_PRINT') return `${pad}Serial.println(distance);`;
      if (b.type === 'IF_CLOSE') return `${pad}if (distance < ${threshold}) {`;
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(ledPin, HIGH);`;
      if (b.type === 'BUZZER_ON') return `${pad}  digitalWrite(buzzerPin, HIGH);`;
      if (b.type === 'LED_OFF') return `${pad}  digitalWrite(ledPin, LOW);`;
      if (b.type === 'BUZZER_OFF') return `${pad}  digitalWrite(buzzerPin, LOW);`;
      return null;
    }, ['IF_CLOSE']);
    return assembleSketch(variables, setup, loop);
  },
});

// ── 6. Visitor Counter (D2 IR, D13 LED, LCD A4/A5) ────────────────────────

const VISITOR_VARS = [
  'INCLUDE_WIRE',
  'INCLUDE_LCD',
  'OBJ_LCD',
  'VAR_SENSOR_PIN_D2',
  'VAR_LED_PIN_13',
  'VAR_COUNT',
  'VAR_SENSOR_STATE',
  'VAR_LAST_STATE',
];
const VISITOR_SETUP = ['PINMODE_IR', 'PINMODE_LED', 'LCD_INIT'];
const VISITOR_LOOP = [
  'READ_IR',
  'IF_VISITOR',
  'COUNT_UP',
  'LED_ON',
  'LCD_SHOW',
  'DELAY_500',
  'END_IF',
  'LED_OFF',
  'UPDATE_LAST_STATE',
];

export const visitorCounterBlockConfig = buildConfig({
  title: 'Automatic Visitor Counting System',
  wiringComment: 'D2 → IR | D13 → LED | A4/A5 → LCD I2C',
  themeAccent: '#26a69a',
  defaultThreshold: 1,
  successMessage: '✅ Correct! Visitor counter program is complete.',
  hint: 'VARIABLES → READ_IR → IF_VISITOR → COUNT_UP → LED_ON → LCD_SHOW → DELAY_500 → END_IF → LED_OFF → UPDATE_LAST_STATE',
  previewMode: 'visitor-lcd',
  thresholdPanel: null,
  previewSimSlider: { label: 'IR Sensor', min: 0, max: 100, lowLabel: 'Clear', highLabel: 'Visitor', defaultValue: 75 },
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    return {
      hasRead: types.includes('READ_IR'),
      hasIfDry: types.includes('IF_VISITOR'),
      hasLedOn: types.includes('LED_ON'),
      hasLedOff: types.includes('LED_OFF'),
    };
  },
  isSimEffective: (b) => Boolean(b.hasRead && b.hasIfDry && b.hasLedOn && b.hasLedOff),
  correctVariables: VISITOR_VARS,
  correctSetup: VISITOR_SETUP,
  correctLoop: VISITOR_LOOP,
  indentedBlockTypes: ['COUNT_UP', 'LCD_SHOW', 'LED_ON'],
  palette: {
    variables: [
      varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
      varBlock('INCLUDE_LCD', '#include <LiquidCrystal_I2C.h>', 'LCD library'),
      varBlock('OBJ_LCD', 'LiquidCrystal_I2C lcd(...)', 'LCD object'),
      varBlock('VAR_SENSOR_PIN_D2', 'int sensorPin = 2', 'IR sensor pin'),
      varBlock('VAR_LED_PIN_13', 'int ledPin = 13', 'Indicator LED'),
      varBlock('VAR_COUNT', 'int count = 0', 'Visitor count'),
      varBlock('VAR_SENSOR_STATE', 'int sensorState = 0', 'Current IR state'),
      varBlock('VAR_LAST_STATE', 'int lastState = 0', 'Previous IR state'),
    ],
    setup: [
      { type: 'PINMODE_IR', label: 'pinMode(sensorPin, INPUT)', sub: 'IR sensor D2', color: '#ab47bc', icon: '👁' },
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Indicator D13', color: '#ffd740', icon: '💡' },
      { type: 'LCD_INIT', label: 'LCD Init (I2C)', sub: 'lcd.init() + splash', color: '#26a69a', icon: '📺' },
    ],
    loop: [
      { type: 'READ_IR', label: 'Read IR Sensor', sub: 'digitalRead(sensorPin)', color: '#ab47bc', icon: '👁' },
      { type: 'IF_VISITOR', label: 'If Visitor Enters', sub: 'LOW && lastState HIGH', color: '#26a69a', icon: '🚶' },
      { type: 'COUNT_UP', label: 'Count + 1', sub: 'count++', color: '#22c55e', icon: '➕' },
      { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ffd740', icon: '💡' },
      { type: 'LCD_SHOW', label: 'Show on LCD', sub: 'People Entered: count', color: '#26a69a', icon: '📺' },
      delayBlock('DELAY_500'),
      END_IF_BLOCK,
      { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      { type: 'UPDATE_LAST_STATE', label: 'Save lastState', sub: 'lastState = sensorState', color: '#94a3b8', icon: '💾' },
    ],
  },
  blocksToCode(s, l, _threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'PINMODE_IR') return '  pinMode(sensorPin, INPUT);';
      if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
      if (b.type === 'LCD_INIT') {
        return [
          '  lcd.init();',
          '  lcd.backlight();',
          '',
          '  lcd.setCursor(0, 0);',
          '  lcd.print("Entry Counter");',
          '  delay(2000);',
          '  lcd.clear();',
        ].join('\n');
      }
      return '';
    }).filter(Boolean);

    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_IR') return `${pad}sensorState = digitalRead(sensorPin);`;
      if (b.type === 'IF_VISITOR') return `${pad}if (sensorState == LOW && lastState == HIGH) {`;
      if (b.type === 'COUNT_UP') return `${pad}  count++;`;
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(ledPin, HIGH);`;
      if (b.type === 'LCD_SHOW') {
        return [
          `${pad}  lcd.clear();`,
          `${pad}  lcd.setCursor(0, 0);`,
          `${pad}  lcd.print("People Entered:");`,
          `${pad}  lcd.setCursor(0, 1);`,
          `${pad}  lcd.print(count);`,
        ];
      }
      if (b.type === 'LED_OFF') return `${pad}digitalWrite(ledPin, LOW);`;
      if (b.type === 'UPDATE_LAST_STATE') return `${pad}lastState = sensorState;`;
      return null;
    }, ['IF_VISITOR']);

    return assembleSketch(variables, setup, loop, s, l);
  },
});

// ── 7. Temperature Monitor (D2 DHT11, D8 Buzzer, LCD I2C) ───────────────────

const TEMP_VARS = [
  'INCLUDE_WIRE',
  'INCLUDE_LCD',
  'INCLUDE_DHT',
  'DEFINE_DHTPIN',
  'DEFINE_DHTTYPE',
  'DEFINE_BUZZER_PIN',
  'OBJ_DHT',
  'OBJ_LCD',
];
const TEMP_SETUP = ['SERIAL_BEGIN', 'DHT_BEGIN', 'PINMODE_BUZZER', 'LCD_INIT'];
const TEMP_LOOP = [
  'READ_TEMP',
  'LCD_SHOW_TEMP',
  'LCD_SHOW_HUMID',
  'IF_HOT',
  'BUZZER_ON',
  'ELSE',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_2000',
];

export const tempMonitorBlockConfig = buildConfig({
  title: 'Patient Room Temperature Monitoring System',
  wiringComment: 'D2 → DHT11 | D8 → Buzzer | A4/A5 → LCD I2C',
  themeAccent: '#29b6f6',
  defaultThreshold: 27,
  successMessage: '✅ Correct! Patient room temperature monitor program is complete.',
  hint: 'VARIABLES → READ_TEMP → LCD_SHOW_TEMP → LCD_SHOW_HUMID → IF_HOT → BUZZER_ON → ELSE → BUZZER_OFF → END_IF → DELAY_2000',
  previewMode: 'temperature',
  previewOptions: { buzzerPin: 'D8' },
  thresholdPanel: {
    label: 'Safe Limit',
    min: 24,
    max: 32,
    unit: '°C',
    helpText: (v) => `Buzzer when temperature > ${v}°C`,
  },
  previewSimSlider: { label: 'Room Temperature', min: 22, max: 35, lowLabel: 'Cool', highLabel: 'Hot', defaultValue: 29 },
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    return {
      hasRead: types.includes('READ_TEMP'),
      hasIfDry: types.includes('IF_HOT'),
      hasLedOn: false,
      hasBuzzerOn: types.includes('BUZZER_ON'),
    };
  },
  isSimEffective: (b) => Boolean(b.hasRead && b.hasIfDry && b.hasBuzzerOn),
  correctVariables: TEMP_VARS,
  correctSetup: TEMP_SETUP,
  correctLoop: TEMP_LOOP,
  indentedBlockTypes: ['BUZZER_ON', 'BUZZER_OFF'],
  palette: {
    variables: [
      varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
      varBlock('INCLUDE_LCD', '#include <LiquidCrystal_I2C.h>', 'LCD library'),
      varBlock('INCLUDE_DHT', '#include <DHT.h>', 'DHT library'),
      varBlock('DEFINE_DHTPIN', '#define DHTPIN 2', 'DHT data pin'),
      varBlock('DEFINE_DHTTYPE', '#define DHTTYPE DHT11', 'DHT sensor type'),
      varBlock('DEFINE_BUZZER_PIN', '#define BUZZER_PIN 8', 'Buzzer pin'),
      varBlock('OBJ_DHT', 'DHT dht(...)', 'DHT object'),
      varBlock('OBJ_LCD', 'LiquidCrystal_I2C lcd(...)', 'LCD object'),
    ],
    setup: [
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
      { type: 'DHT_BEGIN', label: 'dht.begin()', sub: 'DHT11 on D2', color: '#29b6f6', icon: '🌡' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(BUZZER_PIN, OUTPUT)', sub: 'Buzzer D8', color: '#fbbf24', icon: '🔔' },
      { type: 'LCD_INIT', label: 'LCD Init (I2C)', sub: 'lcd.init() + splash', color: '#26a69a', icon: '📺' },
    ],
    loop: [
      { type: 'READ_TEMP', label: 'Read DHT11', sub: 'temp + humidity + Serial', color: '#29b6f6', icon: '🌡' },
      { type: 'LCD_SHOW_TEMP', label: 'LCD: Temperature', sub: 'Temp: XX C', color: '#26a69a', icon: '📺' },
      { type: 'LCD_SHOW_HUMID', label: 'LCD: Humidity', sub: 'Humidity: XX%', color: '#38bdf8', icon: '💧' },
      { type: 'IF_HOT', label: 'If Temperature High', sub: 'temperature > threshold', color: '#ef4444', icon: '🔥' },
      { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(BUZZER_PIN, HIGH)', color: '#fbbf24', icon: '🔔' },
      elseBlock('Else — Safe Temp', '🙂'),
      { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(BUZZER_PIN, LOW)', color: '#475569', icon: '🔕' },
      END_IF_BLOCK,
      { type: 'DELAY_2000', label: 'Wait 2000 ms', sub: 'delay(2000)', color: '#38bdf8', icon: '⏱' },
    ],
  },
  blocksToCode(s, l, threshold, variables = []) {
    const setup = s.map((b) => {
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      if (b.type === 'DHT_BEGIN') return '  dht.begin();';
      if (b.type === 'PINMODE_BUZZER') {
        return '  pinMode(BUZZER_PIN, OUTPUT);\n  digitalWrite(BUZZER_PIN, LOW);';
      }
      if (b.type === 'LCD_INIT') {
        return [
          '  lcd.init();',
          '  lcd.backlight();',
          '  lcd.setCursor(0, 0);',
          '  lcd.print("System Starting");',
          '  lcd.setCursor(0, 1);',
          '  lcd.print("Please wait...");',
          '  delay(2000);',
          '  lcd.clear();',
        ].join('\n');
      }
      return '';
    }).filter(Boolean);

    const hotLimit = Number(threshold).toFixed(1);
    const loop = buildLoopLines(l, (b, pad) => {
      if (b.type === 'READ_TEMP') {
        return [
          `${pad}float humidity = dht.readHumidity();`,
          `${pad}float temperature = dht.readTemperature();`,
          '',
          `${pad}if (isnan(humidity) || isnan(temperature)) {`,
          `${pad}  Serial.println("DHT11 Read Error");`,
          `${pad}  lcd.clear();`,
          `${pad}  lcd.setCursor(0, 0);`,
          `${pad}  lcd.print("Sensor Error");`,
          `${pad}  delay(2000);`,
          `${pad}  return;`,
          `${pad}}`,
          '',
          `${pad}Serial.print("Temp: ");`,
          `${pad}Serial.print(temperature);`,
          `${pad}Serial.print(" C | Humidity: ");`,
          `${pad}Serial.print(humidity);`,
          `${pad}Serial.println(" %");`,
        ];
      }
      if (b.type === 'LCD_SHOW_TEMP') {
        return [
          `${pad}lcd.setCursor(0, 0);`,
          `${pad}lcd.print("Temp: ");`,
          `${pad}lcd.print(temperature);`,
          `${pad}lcd.print(" C");`,
        ];
      }
      if (b.type === 'LCD_SHOW_HUMID') {
        return [
          `${pad}lcd.setCursor(0, 1);`,
          `${pad}lcd.print("Humidity: ");`,
          `${pad}lcd.print(humidity);`,
          `${pad}lcd.print("%");`,
        ];
      }
      if (b.type === 'IF_HOT') return `${pad}if (temperature > ${hotLimit}) {`;
      if (b.type === 'BUZZER_ON') return `${pad}  digitalWrite(BUZZER_PIN, HIGH);`;
      if (b.type === 'BUZZER_OFF') return `${pad}  digitalWrite(BUZZER_PIN, LOW);`;
      if (b.type === 'DELAY_2000') return `${pad}delay(2000);`;
      return null;
    }, ['IF_HOT']);

    return assembleSketch(variables, setup, loop, s, l);
  },
});

