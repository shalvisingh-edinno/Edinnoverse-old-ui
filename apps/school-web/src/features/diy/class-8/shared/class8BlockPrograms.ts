/**
 * Class 8 block programs — same Block Programming UI as Class 6 / 7
 * (preview + threshold + sim slider + zone blocks).
 * Rainwater VARIABLES / setup / loop match Grade 8 PDF coding screenshots.
 */
import type {
  BlockDef,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview, type CircuitPreviewMode } from '@/features/diy/shared/block-programming/CircuitPreview';
import {
  basicAlertBehavior,
  isBasicAlertEffective,
  loopTypes,
} from '@/features/diy/shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay } from '@/features/diy/class-7/shared/blockHelpers';
import type { Class8LabRoute } from '@/lib/class8-diy-projects';

/** Setup + variables: same blocks any order. Loop: exact order. */
function validateClass8Sequence(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  correctSetup: string[],
  correctLoop: string[],
  variableBlocks?: PlacedBlock[],
  correctVariables?: string[],
  exactZoneOrder = false,
  functionBlocks?: PlacedBlock[],
  correctFunctions?: string[],
) {
  const setupTypes = setupBlocks.map((b) => b.type);
  const setupOk = exactZoneOrder
    ? setupTypes.join(',') === correctSetup.join(',')
    : correctSetup.every((t) => setupTypes.includes(t)) &&
      setupTypes.every((t) => correctSetup.includes(t));

  const loopOk = loopBlocks.map((b) => b.type).join(',') === correctLoop.join(',');

  const functionsOk = correctFunctions?.length
    ? (functionBlocks ?? []).map((b) => b.type).join(',') === correctFunctions.join(',')
    : undefined;
  const functionsPerfect = functionsOk ?? true;

  if (!correctVariables?.length) {
    return { setupOk, loopOk, functionsOk, perfect: setupOk && loopOk && functionsPerfect };
  }

  const variableTypes = exactZoneOrder
    ? (variableBlocks ?? []).map((b) => b.type)
    : [...(variableBlocks ?? []).map((b) => b.type)].sort();
  const expectedVars = exactZoneOrder ? [...correctVariables] : [...correctVariables].sort();
  const variablesOk = variableTypes.join(',') === expectedVars.join(',');

  return {
    setupOk,
    loopOk,
    variablesOk,
    functionsOk,
    perfect: setupOk && loopOk && variablesOk && functionsPerfect,
  };
}

function varBlock(type: string, label: string, sub: string): BlockDef {
  return { type, label, sub, color: '#a78bfa', icon: '📦' };
}

function delayBlock(type: 'DELAY_200' | 'DELAY_500' | 'DELAY_1000') {
  const block = TIMING_BLOCKS.find((b) => b.type === type);
  if (!block) throw new Error(`Unknown delay: ${type}`);
  return { ...block };
}

const END_IF_BLOCK: BlockDef = {
  type: 'END_IF',
  label: 'End If / Else',
  sub: '} — close if-else',
  color: '#64748b',
  icon: '⬛',
};

function elseBlock(label: string, icon = '↔️'): BlockDef {
  return { type: 'ELSE', label, sub: '} else {', color: '#38bdf8', icon };
}

/** PDF / sketch emitters for Class 8 variable blocks. */
const VAR_CODE: Record<string, string | string[]> = {
  INCLUDE_WIRE: '#include <Wire.h>',
  INCLUDE_GFX: '#include <Adafruit_GFX.h>',
  INCLUDE_SSD1306: '#include <Adafruit_SSD1306.h>',
  INCLUDE_DHT: '#include <DHT.h>',
  INCLUDE_SERVO: '#include <Servo.h>',
  DEFINE_TRIG_PIN: '#define TRIG_PIN 9',
  DEFINE_ECHO_PIN: '#define ECHO_PIN 10',
  DEFINE_LED_PIN_6: '#define LED_PIN 6',
  DEFINE_LED_PIN_13: '#define LED_PIN 13',
  DEFINE_LED_PIN_5: '#define LED_PIN 5',
  DEFINE_LED_RED: '#define LED_PIN_RED 3',
  DEFINE_LED_YELLOW: '#define LED_PIN_YELLOW 4',
  DEFINE_LED_GREEN: '#define LED_PIN_GREEN 5',
  DEFINE_BUZZER_PIN_7: '#define BUZZER_PIN 7',
  DEFINE_BUZZER_PIN_4: '#define BUZZER_PIN 4',
  DEFINE_RAIN_PIN: '#define RAIN_PIN A0',
  DEFINE_DHTPIN: '#define DHTPIN 9',
  DEFINE_DHTTYPE: '#define DHTTYPE DHT11',
  DEFINE_SERVO_PIN_6: '#define SERVO_PIN 6',
  DEFINE_SERVO_PIN_9: '#define SERVO_PIN 9',
  DEFINE_COLOR_OUT: '#define COLOR_OUT 8',
  DEFINE_COLOR_S0: '#define COLOR_S0 4',
  DEFINE_COLOR_S1: '#define COLOR_S1 5',
  DEFINE_COLOR_S2: '#define COLOR_S2 6',
  DEFINE_COLOR_S3: '#define COLOR_S3 7',
  DEFINE_SCREEN_WIDTH: '#define SCREEN_WIDTH 128',
  DEFINE_SCREEN_HEIGHT: '#define SCREEN_HEIGHT 64',
  DEFINE_OLED_RESET: '#define OLED_RESET -1',
  OBJ_OLED: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);',
  OBJ_OLED_DIRECT: 'Adafruit_SSD1306 display(128, 64, &Wire, -1);',
  OBJ_DHT: 'DHT dht(DHTPIN, DHTTYPE);',
  OBJ_SERVO: 'Servo myServo;',
  VAR_WARNING_LEVEL: 'const int warningLevel = 20;',
  VAR_FULL_LEVEL: 'const int fullLevel = 10;',
  VAR_WARNING_LEVEL_CM: 'const int warningLevel = 20;',
  VAR_FULL_LEVEL_CM: 'const int fullLevel = 10;',
  VAR_TEMP_LIMIT: 'const int tempLimit = 40;',
  VAR_SAFE_LEVEL: 'const int safeLevel = 30;',
  // Class 6-style ints used by other Class 8 labs
  VAR_TRIG_PIN: 'int trigPin = 9;',
  VAR_ECHO_PIN: 'int echoPin = 10;',
  VAR_LED_PIN_6: 'int ledPin = 6;',
  VAR_LED_PIN_5: 'int ledPin = 5;',
  VAR_LED_PIN_3: 'int ledPin = 3;',
  VAR_LED_PIN_9: 'int ledPin = 9;',
  VAR_BUZZER_PIN_7: 'int buzzerPin = 7;',
  VAR_BUZZER_PIN_4: 'int buzzerPin = 4;',
  VAR_RAIN_PIN: 'int rainPin = A0;',
  VAR_DURATION: 'long duration;',
  VAR_DISTANCE: 'int distance;',
  VAR_RAIN_VALUE: 'int rainValue = 0;',
  VAR_TEMP: 'float temperature;',
};

function emitVariableBlocks(blocks: PlacedBlock[], threshold?: number): string[] {
  const lines: string[] = [];
  for (const b of blocks) {
    if (b.type === 'VAR_TEMP_LIMIT' && threshold !== undefined) {
      lines.push(`const int tempLimit = ${threshold};`);
      continue;
    }
    const code = VAR_CODE[b.type];
    if (!code) continue;
    lines.push(...(Array.isArray(code) ? code : [code]));
  }
  return lines;
}

/** Drop duplicate identical lines (e.g. student dragged DEFINE_DHTTYPE twice). */
function dedupeLines(lines: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of lines) {
    const key = line.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(line);
  }
  return out;
}

/**
 * Ensure DHT pin/type defines exist before `DHT dht(DHTPIN, DHTTYPE)` so a missing
 * DEFINE_DHTPIN block cannot produce an uncompilable sketch.
 */
function ensureDhtDefines(lines: string[], types: Set<string>): string[] {
  const needsDht =
    types.has('OBJ_DHT') || types.has('DEFINE_DHTPIN') || types.has('DEFINE_DHTTYPE') || types.has('DHT_BEGIN');
  if (!needsDht) return lines;

  const hasPin = lines.some((l) => l.includes('#define DHTPIN'));
  const hasType = lines.some((l) => l.includes('#define DHTTYPE'));
  const inject: string[] = [];
  if (!hasPin) inject.push(VAR_CODE.DEFINE_DHTPIN as string);
  if (!hasType) inject.push(VAR_CODE.DEFINE_DHTTYPE as string);
  if (!inject.length) return lines;

  // Insert after includes / before first DHT object or at start of defines.
  const objIdx = lines.findIndex((l) => l.includes('DHT dht('));
  if (objIdx >= 0) {
    return [...lines.slice(0, objIdx), ...inject, ...lines.slice(objIdx)];
  }
  const firstDefine = lines.findIndex((l) => l.startsWith('#define') || l.startsWith('const ') || l.startsWith('int '));
  if (firstDefine >= 0) {
    return [...lines.slice(0, firstDefine), ...inject, ...lines.slice(firstDefine)];
  }
  return [...inject, ...lines];
}

function resolveIncludes(variableBlocks: PlacedBlock[], setup: PlacedBlock[], loop: PlacedBlock[]): string[] {
  const types = new Set([...variableBlocks, ...setup, ...loop].map((b) => b.type));
  const includes: string[] = [];
  const hasManualOled =
    types.has('INCLUDE_WIRE') || types.has('INCLUDE_GFX') || types.has('INCLUDE_SSD1306');
  if (!hasManualOled && (types.has('OBJ_OLED') || types.has('OBJ_OLED_DIRECT') || types.has('OLED_BEGIN') || types.has('OLED_SHOW') || types.has('TANK_ALERTS'))) {
    includes.push('#include <Wire.h>', '#include <Adafruit_GFX.h>', '#include <Adafruit_SSD1306.h>');
  }
  if (!types.has('INCLUDE_DHT') && (types.has('OBJ_DHT') || types.has('DEFINE_DHTPIN') || types.has('DHT_BEGIN'))) {
    includes.push('#include <DHT.h>');
  }
  if (!types.has('INCLUDE_SERVO') && (types.has('OBJ_SERVO') || types.has('SERVO_ATTACH') || types.has('SERVO_SWEEP') || types.has('SERVO_SORT'))) {
    includes.push('#include <Servo.h>');
  }
  return includes;
}

export function assembleClass8Sketch(
  _title: string,
  variableBlocks: PlacedBlock[],
  setupLines: string[],
  loopLines: string[],
  setupBlocks: PlacedBlock[] = [],
  loopBlocks: PlacedBlock[] = [],
  threshold?: number,
): string {
  const types = new Set(
    [...variableBlocks, ...setupBlocks, ...loopBlocks].map((b) => b.type),
  );
  const top = dedupeLines(
    ensureDhtDefines(
      [
        ...resolveIncludes(variableBlocks, setupBlocks, loopBlocks),
        ...emitVariableBlocks(variableBlocks, threshold),
      ],
      types,
    ),
  );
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
    if (b.type === 'ELSE') {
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

export interface Class8BlockProgramSpec {
  variables: BlockDef[];
  setup: BlockDef[];
  loop: BlockDef[];
  /** Helper functions placed after loop(), one block per sketch line. */
  functions?: BlockDef[];
  correctVariables: string[];
  correctSetup: string[];
  correctLoop: string[];
  correctFunctions?: string[];
  /** Workspace indent depth for nested if/for lines. */
  indentDepths?: Record<string, number>;
  hint: string;
  defaultThreshold: number;
  themeAccent: string;
  previewMode: CircuitPreviewMode;
  previewOptions?: { ledPin?: string; buzzerPin?: string };
  thresholdPanel: BlockProgrammingConfig['thresholdPanel'];
  previewSimSlider?: BlockProgrammingConfig['previewSimSlider'];
  simRead?: string;
  simCondition?: string;
  simNeedsBuzzer?: boolean;
  /** When true, preview does not require LED on/off (buzzer-only labs). */
  buzzerOnlyAlert?: boolean;
  /** Rainwater-style: IF_WARNING_LED / IF_FULL_BUZZER compound alert blocks. */
  compoundDistanceAlerts?: boolean;
  /** Loop block that turns the buzzer on (used when it is not IF_FULL_BUZZER). */
  simFullBlock?: string;
  indentedBlockTypes?: string[];
  /** Variables and setup must match the sketch line order, same as loop. */
  exactZoneOrder?: boolean;
  /** Keep sketch comments in the C++ output panel. */
  preserveComments?: boolean;
  blocksToCode: (
    setup: PlacedBlock[],
    loop: PlacedBlock[],
    threshold: number,
    variables?: PlacedBlock[],
    functions?: PlacedBlock[],
  ) => string;
}

function toBlockConfig(program: Class8BlockProgramSpec): BlockProgrammingConfig {
  const getSimBehavior = (loopBlocks: PlacedBlock[]) => {
    const types = loopTypes(loopBlocks);
    if (program.compoundDistanceAlerts) {
      const read = program.simRead ?? 'READ_DISTANCE';
      const condition = program.simCondition ?? 'IF_WARNING_LED';
      return {
        hasRead: types.includes(read),
        hasIfDry: types.includes(condition),
        hasLedOn:
          types.includes('IF_WARNING_LED') ||
          types.includes('UPDATE_LEDS') ||
          types.includes(condition),
        hasLedOff: true,
        hasBuzzerOn:
          types.includes('IF_FULL_BUZZER') ||
          types.includes('IF_CRITICAL_BUZZER') ||
          types.includes('IF_CLOSE_BUZZER') ||
          types.includes('BUZZER_ON') ||
          (program.simFullBlock ? types.includes(program.simFullBlock) : false) ||
          program.simNeedsBuzzer === false,
      };
    }
    const base = basicAlertBehavior(types, {
      read: program.simRead ?? 'READ_DISTANCE',
      condition: program.simCondition ?? 'IF_WARNING',
      needsBuzzer: program.simNeedsBuzzer ?? true,
      needsElse: true,
    });
    if (program.buzzerOnlyAlert) {
      return {
        ...base,
        hasLedOn: types.includes('BUZZER_ON'),
        hasLedOff: types.includes('BUZZER_OFF'),
      };
    }
    return base;
  };

  return {
    palette: {
      variables: program.variables,
      setup: program.setup,
      loop: program.loop,
      functions: program.functions,
    },
    defaultThreshold: program.defaultThreshold,
    themeAccent: program.themeAccent,
    loopZoneColor: program.themeAccent,
    PreviewComponent: createCircuitPreview(program.previewMode, program.previewOptions),
    thresholdPanel: program.thresholdPanel,
    previewSimSlider: program.previewSimSlider,
    getSimBehavior,
    isSimEffective: (b) => {
      if (program.compoundDistanceAlerts) {
        return Boolean(b.hasRead && b.hasIfDry && b.hasLedOn && b.hasBuzzerOn);
      }
      if (program.buzzerOnlyAlert) {
        return Boolean(b.hasRead && b.hasIfDry && b.hasBuzzerOn && b.hasLedOff);
      }
      return isBasicAlertEffective(b, { needsBuzzer: program.simNeedsBuzzer ?? true });
    },
    hint: program.hint,
    indentedBlockTypes: program.indentedBlockTypes,
    indentDepths: program.indentDepths,
    preserveComments: program.preserveComments,
    blocksToCode: program.blocksToCode,
    validate: (s, l, v, f) =>
      validateClass8Sequence(
        s,
        l,
        program.correctSetup,
        program.correctLoop,
        v,
        program.correctVariables,
        program.exactZoneOrder,
        f,
        program.correctFunctions,
      ),
    completedSolution: {
      setup: program.correctSetup,
      loop: program.correctLoop,
      variables: program.correctVariables,
      functions: program.correctFunctions,
      threshold: program.defaultThreshold,
    },
  };
}

// ── OLED + ultrasonic level monitor (smart drip keeps this sketch) ────────

const RAIN_VARS = [
  'INCLUDE_WIRE',
  'INCLUDE_GFX',
  'INCLUDE_SSD1306',
  'DEFINE_TRIG_PIN',
  'DEFINE_ECHO_PIN',
  'DEFINE_LED_PIN_6',
  'DEFINE_BUZZER_PIN_7',
  'DEFINE_SCREEN_WIDTH',
  'DEFINE_SCREEN_HEIGHT',
  'DEFINE_OLED_RESET',
  'OBJ_OLED',
  'VAR_WARNING_LEVEL',
  'VAR_FULL_LEVEL',
];

const RAIN_SETUP = [
  'PINMODE_TRIG',
  'PINMODE_ECHO',
  'PINMODE_LED',
  'PINMODE_BUZZER',
  'SERIAL_BEGIN',
  'OLED_BEGIN',
];

const RAIN_LOOP = [
  'READ_DISTANCE',
  'OLED_SHOW',
  'IF_WARNING_LED',
  'IF_FULL_BUZZER',
  'DELAY_1000',
];

const oledLevelMonitorProgram: Class8BlockProgramSpec = {
  themeAccent: '#34d399',
  defaultThreshold: 20,
  previewMode: 'distance-alert',
  previewOptions: { ledPin: 'D6', buzzerPin: 'D7' },
  thresholdPanel: {
    label: 'Warning Level',
    min: 5,
    max: 80,
    unit: ' cm',
    helpText: (v) => `LED when distance ≤ ${v} cm (buzzer uses fullLevel = 10 cm)`,
  },
  previewSimSlider: {
    label: 'Tank Distance',
    min: 5,
    max: 100,
    lowLabel: 'Full',
    highLabel: 'Empty',
    defaultValue: 15,
  },
  simRead: 'READ_DISTANCE',
  simCondition: 'IF_WARNING_LED',
  simNeedsBuzzer: true,
  compoundDistanceAlerts: true,
  indentedBlockTypes: [],
  hint: 'READ_DISTANCE → OLED_SHOW → IF_WARNING_LED → IF_FULL_BUZZER → DELAY_1000',
  correctVariables: RAIN_VARS,
  correctSetup: RAIN_SETUP,
  correctLoop: RAIN_LOOP,
  variables: [
    varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
    varBlock('INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('DEFINE_TRIG_PIN', '#define TRIG_PIN 9', 'Ultrasonic Trig'),
    varBlock('DEFINE_ECHO_PIN', '#define ECHO_PIN 10', 'Ultrasonic Echo'),
    varBlock('DEFINE_LED_PIN_6', '#define LED_PIN 6', 'Warning LED'),
    varBlock('DEFINE_BUZZER_PIN_7', '#define BUZZER_PIN 7', 'Buzzer'),
    varBlock('DEFINE_SCREEN_WIDTH', '#define SCREEN_WIDTH 128', 'OLED width'),
    varBlock('DEFINE_SCREEN_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED height'),
    varBlock('DEFINE_OLED_RESET', '#define OLED_RESET -1', 'OLED reset'),
    varBlock('OBJ_OLED', 'Adafruit_SSD1306 display(...)', 'OLED object'),
    varBlock('VAR_WARNING_LEVEL', 'const int warningLevel = 20', 'Warning distance cm'),
    varBlock('VAR_FULL_LEVEL', 'const int fullLevel = 10', 'Full distance cm'),
  ],
  setup: [
    { type: 'PINMODE_TRIG', label: 'pinMode(TRIG_PIN, OUTPUT)', sub: 'HC-SR04 Trig D9', color: '#ab47bc', icon: '📡' },
    { type: 'PINMODE_ECHO', label: 'pinMode(ECHO_PIN, INPUT)', sub: 'HC-SR04 Echo D10', color: '#1e88e5', icon: '📥' },
    { type: 'PINMODE_LED', label: 'pinMode(LED_PIN, OUTPUT)', sub: 'LED on D6', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(BUZZER_PIN, OUTPUT)', sub: 'Buzzer on D7', color: '#fbbf24', icon: '🔔' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    { type: 'OLED_BEGIN', label: 'display.begin(...)', sub: 'Init OLED + splash', color: '#80cbc4', icon: '📺' },
  ],
  loop: [
    { type: 'READ_DISTANCE', label: 'Read Distance', sub: 'TRIG pulse → distance cm', color: '#1e88e5', icon: '📏' },
    { type: 'OLED_SHOW', label: 'OLED: Distance', sub: 'Distance: XX cm', color: '#80cbc4', icon: '📺' },
    {
      type: 'IF_WARNING_LED',
      label: 'If Warning → LED',
      sub: 'if (distance <= warningLevel) LED on/off',
      color: '#f97316',
      icon: '⚠️',
    },
    {
      type: 'IF_FULL_BUZZER',
      label: 'If Full → Buzzer',
      sub: 'if (distance <= fullLevel) buzzer on/off',
      color: '#ef4444',
      icon: '🚨',
    },
    delayBlock('DELAY_1000'),
  ],
  blocksToCode(s, l, _threshold, variables = []) {
    const setup = s
      .map((b) => {
        if (b.type === 'PINMODE_TRIG') return '  pinMode(TRIG_PIN, OUTPUT);';
        if (b.type === 'PINMODE_ECHO') return '  pinMode(ECHO_PIN, INPUT);';
        if (b.type === 'PINMODE_LED') return '  pinMode(LED_PIN, OUTPUT);';
        if (b.type === 'PINMODE_BUZZER') return '  pinMode(BUZZER_PIN, OUTPUT);';
        if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
        if (b.type === 'OLED_BEGIN') {
          return [
            '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {',
            '    Serial.println(F("SSD1306 allocation failed"));',
            '    for (;;);',
            '  }',
            '  display.display();',
            '  delay(2000);',
            '  display.clearDisplay();',
          ].join('\n');
        }
        return '';
      })
      .filter(Boolean);

    const loop = buildLoopLines(
      l,
      (b, pad) => {
        if (b.type === 'READ_DISTANCE') {
          return [
            `${pad}long duration, distance;`,
            ``,
            `${pad}digitalWrite(TRIG_PIN, LOW);`,
            `${pad}delayMicroseconds(2);`,
            `${pad}digitalWrite(TRIG_PIN, HIGH);`,
            `${pad}delayMicroseconds(10);`,
            `${pad}digitalWrite(TRIG_PIN, LOW);`,
            ``,
            `${pad}duration = pulseIn(ECHO_PIN, HIGH);`,
            `${pad}distance = duration * 0.034 / 2;`,
          ];
        }
        if (b.type === 'OLED_SHOW') {
          return [
            `${pad}display.clearDisplay();`,
            `${pad}display.setTextSize(1);`,
            `${pad}display.setTextColor(SSD1306_WHITE);`,
            `${pad}display.setCursor(0, 0);`,
            `${pad}display.print("Distance: ");`,
            `${pad}display.print(distance);`,
            `${pad}display.println(" cm");`,
            `${pad}display.display();`,
          ];
        }
        // Exact PDF if/else pairs — one block each so nesting cannot break
        if (b.type === 'IF_WARNING_LED') {
          return [
            `${pad}if (distance <= warningLevel) {`,
            `${pad}  digitalWrite(LED_PIN, HIGH);`,
            `${pad}} else {`,
            `${pad}  digitalWrite(LED_PIN, LOW);`,
            `${pad}}`,
          ];
        }
        if (b.type === 'IF_FULL_BUZZER') {
          return [
            `${pad}if (distance <= fullLevel) {`,
            `${pad}  digitalWrite(BUZZER_PIN, HIGH);`,
            `${pad}} else {`,
            `${pad}  digitalWrite(BUZZER_PIN, LOW);`,
            `${pad}}`,
          ];
        }
        return null;
      },
      [],
    );

    return assembleClass8Sketch(
      'Rainwater Tank Monitoring System',
      variables,
      setup,
      loop,
      s,
      l,
    );
  },
};

/** Shared ultrasonic + LED + buzzer (Class 6 obstacle UI) for other tank-like labs. */
function usDistanceProgram(options: {
  title: string;
  accent: string;
  ledPin: number;
  buzzerPin: number;
  ledDefineType: string;
  buzzDefineType: string;
  ledDefineLabel: string;
  buzzDefineLabel: string;
  extraVars?: BlockDef[];
  extraVarTypes?: string[];
  defaultThreshold: number;
}): Class8BlockProgramSpec {
  const ledType = options.ledDefineType;
  const buzzType = options.buzzDefineType;
  const vars = [
    varBlock('VAR_TRIG_PIN', 'int trigPin = 9', 'HC-SR04 Trig'),
    varBlock('VAR_ECHO_PIN', 'int echoPin = 10', 'HC-SR04 Echo'),
    varBlock(ledType, options.ledDefineLabel, 'Alert LED pin'),
    varBlock(buzzType, options.buzzDefineLabel, 'Buzzer pin'),
    varBlock('VAR_DURATION', 'long duration', 'Echo pulse time'),
    varBlock('VAR_DISTANCE', 'int distance', 'Distance in cm'),
    ...(options.extraVars ?? []),
  ];
  const varTypes = [
    'VAR_TRIG_PIN',
    'VAR_ECHO_PIN',
    ledType,
    buzzType,
    'VAR_DURATION',
    'VAR_DISTANCE',
    ...(options.extraVarTypes ?? []),
  ];
  const setupTypes = ['PINMODE_TRIG', 'PINMODE_ECHO', 'PINMODE_LED', 'PINMODE_BUZZER', 'SERIAL_BEGIN'];
  const loopTypesCorrect = [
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

  return {
    themeAccent: options.accent,
    defaultThreshold: options.defaultThreshold,
    previewMode: 'distance-alert',
    previewOptions: { ledPin: `D${options.ledPin}`, buzzerPin: `D${options.buzzerPin}` },
    thresholdPanel: {
      label: 'Distance Limit',
      min: 5,
      max: 80,
      unit: ' cm',
      helpText: (v) => `Alert when distance < ${v} cm`,
    },
    previewSimSlider: {
      label: 'Distance',
      min: 5,
      max: 100,
      lowLabel: 'Near',
      highLabel: 'Far',
      defaultValue: 12,
    },
    simRead: 'READ_DISTANCE',
    simCondition: 'IF_CLOSE',
    simNeedsBuzzer: true,
    indentedBlockTypes: ['LED_ON', 'BUZZER_ON', 'LED_OFF', 'BUZZER_OFF'],
    hint: 'VARIABLES → READ_DISTANCE → SERIAL_PRINT → IF_CLOSE → LED_ON + BUZZER_ON → ELSE → LED_OFF + BUZZER_OFF → END_IF → DELAY_200',
    correctVariables: varTypes,
    correctSetup: setupTypes,
    correctLoop: loopTypesCorrect,
    variables: vars,
    setup: [
      { type: 'PINMODE_TRIG', label: 'pinMode(trigPin, OUTPUT)', sub: 'HC-SR04 Trig D9', color: '#ab47bc', icon: '📡' },
      { type: 'PINMODE_ECHO', label: 'pinMode(echoPin, INPUT)', sub: 'HC-SR04 Echo D10', color: '#1e88e5', icon: '📥' },
      { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: `Alert LED D${options.ledPin}`, color: '#ef4444', icon: '🔴' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: `Buzzer D${options.buzzerPin}`, color: '#fbbf24', icon: '🔔' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    ],
    loop: [
      { type: 'READ_DISTANCE', label: 'Read Distance', sub: 'TRIG pulse → distance cm', color: '#1e88e5', icon: '📏' },
      { type: 'SERIAL_PRINT', label: 'Print Distance', sub: 'Serial.println(distance)', color: '#38bdf8', icon: '📟' },
      { type: 'IF_CLOSE', label: 'If Level Alert', sub: 'distance < threshold', color: '#ef4444', icon: '⚠️' },
      { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
      { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
      elseBlock('Else — Level OK', '✅'),
      { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
      { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
      END_IF_BLOCK,
      delayBlock('DELAY_200'),
    ],
    blocksToCode(s, l, threshold, variables = []) {
      const setup = s
        .map((b) => {
          if (b.type === 'PINMODE_TRIG') return '  pinMode(trigPin, OUTPUT);';
          if (b.type === 'PINMODE_ECHO') return '  pinMode(echoPin, INPUT);';
          if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
          if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
          if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
          return '';
        })
        .filter(Boolean);
      const loop = buildLoopLines(
        l,
        (b, pad) => {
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
          if (b.type === 'LED_ON') return `${pad}digitalWrite(ledPin, HIGH);`;
          if (b.type === 'BUZZER_ON') return `${pad}digitalWrite(buzzerPin, HIGH);`;
          if (b.type === 'LED_OFF') return `${pad}digitalWrite(ledPin, LOW);`;
          if (b.type === 'BUZZER_OFF') return `${pad}digitalWrite(buzzerPin, LOW);`;
          return null;
        },
        ['IF_CLOSE'],
      );
      return assembleClass8Sketch(options.title, variables, setup, loop, s, l);
    },
  };
}

const drainageProgram: Class8BlockProgramSpec = {
  themeAccent: '#38bdf8',
  defaultThreshold: 30,
  previewMode: 'distance-alert',
  previewOptions: { ledPin: 'D7', buzzerPin: 'D7' },
  thresholdPanel: {
    label: 'Drain Level Limit',
    min: 5,
    max: 80,
    unit: ' cm',
    helpText: (v) => `Alert when rain + distance < ${v} cm`,
  },
  previewSimSlider: {
    label: 'Water Distance',
    min: 5,
    max: 100,
    lowLabel: 'High',
    highLabel: 'Low',
    defaultValue: 20,
  },
  simRead: 'READ_DISTANCE',
  simCondition: 'IF_CLOSE',
  simNeedsBuzzer: true,
  buzzerOnlyAlert: true,
  indentedBlockTypes: ['BUZZER_ON', 'BUZZER_OFF'],
  hint: 'VARIABLES → pinModes → READ_RAIN → READ_DISTANCE → IF_CLOSE → BUZZER_ON → ELSE → BUZZER_OFF → END_IF → DELAY_200',
  correctVariables: [
    'VAR_RAIN_PIN',
    'VAR_TRIG_PIN',
    'VAR_ECHO_PIN',
    'VAR_BUZZER_PIN_7',
    'VAR_RAIN_VALUE',
    'VAR_DURATION',
    'VAR_DISTANCE',
  ],
  correctSetup: ['PINMODE_RAIN', 'PINMODE_TRIG', 'PINMODE_ECHO', 'PINMODE_BUZZER', 'SERIAL_BEGIN'],
  correctLoop: ['READ_RAIN', 'READ_DISTANCE', 'IF_CLOSE', 'BUZZER_ON', 'ELSE', 'BUZZER_OFF', 'END_IF', 'DELAY_200'],
  variables: [
    varBlock('VAR_RAIN_PIN', 'int rainPin = A0', 'Rain sensor pin'),
    varBlock('VAR_TRIG_PIN', 'int trigPin = 9', 'HC-SR04 Trig'),
    varBlock('VAR_ECHO_PIN', 'int echoPin = 10', 'HC-SR04 Echo'),
    varBlock('VAR_BUZZER_PIN_7', 'int buzzerPin = 7', 'Buzzer pin'),
    varBlock('VAR_RAIN_VALUE', 'int rainValue = 0', 'Rain analog reading'),
    varBlock('VAR_DURATION', 'long duration', 'Echo pulse time'),
    varBlock('VAR_DISTANCE', 'int distance', 'Distance in cm'),
  ],
  setup: [
    { type: 'PINMODE_RAIN', label: 'pinMode(rainPin, INPUT)', sub: 'Rain AO', color: '#40c4ff', icon: '🌧️' },
    { type: 'PINMODE_TRIG', label: 'pinMode(trigPin, OUTPUT)', sub: 'HC-SR04 Trig', color: '#ab47bc', icon: '📡' },
    { type: 'PINMODE_ECHO', label: 'pinMode(echoPin, INPUT)', sub: 'HC-SR04 Echo', color: '#1e88e5', icon: '📥' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer D7', color: '#fbbf24', icon: '🔔' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
  ],
  loop: [
    { type: 'READ_RAIN', label: 'Read Rain Sensor', sub: 'analogRead(rainPin)', color: '#40c4ff', icon: '🌧️' },
    { type: 'READ_DISTANCE', label: 'Read Water Level', sub: 'TRIG → distance cm', color: '#1e88e5', icon: '📏' },
    { type: 'IF_CLOSE', label: 'If Drain Rising', sub: 'rain + distance < limit', color: '#ef4444', icon: '⚠️' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
    elseBlock('Else — Safe', '✅'),
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
    END_IF_BLOCK,
    delayBlock('DELAY_200'),
  ],
  blocksToCode(s, l, threshold, variables = []) {
    const setup = s
      .map((b) => {
        if (b.type === 'PINMODE_RAIN') return '  pinMode(rainPin, INPUT);';
        if (b.type === 'PINMODE_TRIG') return '  pinMode(trigPin, OUTPUT);';
        if (b.type === 'PINMODE_ECHO') return '  pinMode(echoPin, INPUT);';
        if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
        if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
        return '';
      })
      .filter(Boolean);
    const loop = buildLoopLines(
      l,
      (b, pad) => {
        if (b.type === 'READ_RAIN') return `${pad}rainValue = analogRead(rainPin);`;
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
        if (b.type === 'IF_CLOSE') return `${pad}if (rainValue < 500 && distance < ${threshold}) {`;
        if (b.type === 'BUZZER_ON') return `${pad}digitalWrite(buzzerPin, HIGH);`;
        if (b.type === 'BUZZER_OFF') return `${pad}digitalWrite(buzzerPin, LOW);`;
        return null;
      },
      ['IF_CLOSE'],
    );
    return assembleClass8Sketch('Smart Drainage Monitoring System', variables, setup, loop, s, l);
  },
};

const engineProgram: Class8BlockProgramSpec = {
  themeAccent: '#f97316',
  defaultThreshold: 40,
  previewMode: 'temperature',
  previewOptions: { buzzerPin: 'D7', ledPin: 'D6' },
  thresholdPanel: {
    label: 'Temp Limit',
    min: 30,
    max: 60,
    unit: '°C',
    helpText: (v) => `Alert when temperature > ${v}°C`,
  },
  previewSimSlider: {
    label: 'Engine Temperature',
    min: 20,
    max: 70,
    lowLabel: 'Cool',
    highLabel: 'Hot',
    defaultValue: 45,
  },
  simRead: 'READ_TEMP',
  simCondition: 'IF_HOT',
  simNeedsBuzzer: true,
  indentedBlockTypes: ['LED_ON', 'BUZZER_ON', 'LED_OFF', 'BUZZER_OFF'],
  hint: 'VARIABLES → DHT/OLED begin → READ_TEMP → IF_HOT → alerts → ELSE → END_IF → DELAY_1000',
  correctVariables: [
    'INCLUDE_WIRE',
    'INCLUDE_GFX',
    'INCLUDE_SSD1306',
    'INCLUDE_DHT',
    'DEFINE_DHTPIN',
    'DEFINE_DHTTYPE',
    'DEFINE_BUZZER_PIN_7',
    'VAR_LED_PIN_6',
    'OBJ_DHT',
    'DEFINE_SCREEN_WIDTH',
    'DEFINE_SCREEN_HEIGHT',
    'DEFINE_OLED_RESET',
    'OBJ_OLED',
    'VAR_TEMP_LIMIT',
  ],
  correctSetup: ['SERIAL_BEGIN', 'DHT_BEGIN', 'PINMODE_LED', 'PINMODE_BUZZER', 'OLED_BEGIN'],
  correctLoop: ['READ_TEMP', 'OLED_SHOW', 'IF_HOT', 'LED_ON', 'BUZZER_ON', 'ELSE', 'LED_OFF', 'BUZZER_OFF', 'END_IF', 'DELAY_1000'],
  variables: [
    varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
    varBlock('INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('INCLUDE_DHT', '#include <DHT.h>', 'DHT library'),
    varBlock('DEFINE_DHTPIN', '#define DHTPIN 9', 'DHT data pin'),
    varBlock('DEFINE_DHTTYPE', '#define DHTTYPE DHT11', 'DHT sensor type'),
    varBlock('DEFINE_BUZZER_PIN_7', '#define BUZZER_PIN 7', 'Buzzer pin'),
    varBlock('VAR_LED_PIN_6', 'int ledPin = 6', 'Warning LED'),
    varBlock('OBJ_DHT', 'DHT dht(...)', 'DHT object'),
    varBlock('DEFINE_SCREEN_WIDTH', '#define SCREEN_WIDTH 128', 'OLED width'),
    varBlock('DEFINE_SCREEN_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED height'),
    varBlock('DEFINE_OLED_RESET', '#define OLED_RESET -1', 'OLED reset'),
    varBlock('OBJ_OLED', 'Adafruit_SSD1306 display(...)', 'OLED object'),
    varBlock('VAR_TEMP_LIMIT', 'const int tempLimit = 40', 'Overheat °C'),
  ],
  setup: [
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    { type: 'DHT_BEGIN', label: 'dht.begin()', sub: 'DHT11 on D9', color: '#29b6f6', icon: '🌡️' },
    { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'LED D6', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(BUZZER_PIN, OUTPUT)', sub: 'Buzzer D7', color: '#fbbf24', icon: '🔔' },
    { type: 'OLED_BEGIN', label: 'display.begin(...)', sub: 'Init OLED', color: '#80cbc4', icon: '📺' },
  ],
  loop: [
    { type: 'READ_TEMP', label: 'Read DHT11', sub: 'temperature = dht.readTemperature()', color: '#29b6f6', icon: '🌡️' },
    { type: 'OLED_SHOW', label: 'OLED: Temperature', sub: 'Show °C on screen', color: '#80cbc4', icon: '📺' },
    { type: 'IF_HOT', label: 'If Overheating', sub: 'temperature > tempLimit', color: '#ef4444', icon: '🔥' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(BUZZER_PIN, HIGH)', color: '#fbbf24', icon: '🔔' },
    elseBlock('Else — Safe Temp', '🙂'),
    { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(ledPin, LOW)', color: '#475569', icon: '⚫' },
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(BUZZER_PIN, LOW)', color: '#475569', icon: '🔕' },
    END_IF_BLOCK,
    delayBlock('DELAY_1000'),
  ],
  blocksToCode(s, l, threshold, variables = []) {
    const setup = s
      .map((b) => {
        if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
        if (b.type === 'DHT_BEGIN') return '  dht.begin();';
        if (b.type === 'PINMODE_LED') return '  pinMode(ledPin, OUTPUT);';
        if (b.type === 'PINMODE_BUZZER') return '  pinMode(BUZZER_PIN, OUTPUT);';
        if (b.type === 'OLED_BEGIN') {
          return [
            '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {',
            '    Serial.println(F("SSD1306 allocation failed"));',
            '    for (;;);',
            '  }',
            '  display.clearDisplay();',
          ].join('\n');
        }
        return '';
      })
      .filter(Boolean);
    const loop = buildLoopLines(
      l,
      (b, pad) => {
        if (b.type === 'READ_TEMP') return `${pad}float temperature = dht.readTemperature();`;
        if (b.type === 'OLED_SHOW') {
          return [
            `${pad}display.clearDisplay();`,
            `${pad}display.setCursor(0, 0);`,
            `${pad}display.print("Temp: ");`,
            `${pad}display.print(temperature);`,
            `${pad}display.println(" C");`,
            `${pad}display.display();`,
          ];
        }
        // Use named tempLimit (synced from threshold slider) — matches VARIABLES block.
        if (b.type === 'IF_HOT') return `${pad}if (temperature > tempLimit) {`;
        if (b.type === 'LED_ON') return `${pad}digitalWrite(ledPin, HIGH);`;
        if (b.type === 'BUZZER_ON') return `${pad}digitalWrite(BUZZER_PIN, HIGH);`;
        if (b.type === 'LED_OFF') return `${pad}digitalWrite(ledPin, LOW);`;
        if (b.type === 'BUZZER_OFF') return `${pad}digitalWrite(BUZZER_PIN, LOW);`;
        return null;
      },
      ['IF_HOT'],
    );
    return assembleClass8Sketch(
      'Engine Overheating Warning System',
      variables,
      setup,
      loop,
      s,
      l,
      threshold,
    );
  },
};

const RAIN_TANK_VARS = [
  'INCLUDE_WIRE',
  'INCLUDE_GFX',
  'INCLUDE_SSD1306',
  'DEFINE_TRIG_PIN',
  'DEFINE_ECHO_PIN',
  'DEFINE_LED_PIN_13',
  'DEFINE_BUZZER_PIN_7',
  'OBJ_OLED_DIRECT',
  'VAR_WARNING_LEVEL_CM',
  'VAR_FULL_LEVEL_CM',
];

const RAIN_TANK_SETUP = [
  'PINMODE_TRIG',
  'PINMODE_ECHO',
  'PINMODE_LED',
  'PINMODE_BUZZER',
  'OLED_BEGIN',
  'OLED_COLOR',
  'OLED_SIZE',
];

/** One block per sketch line. A line that starts with `}` is a single block. */
const RAIN_TANK_LOOP = [
  'TRIG_LOW',
  'DELAY_US_2',
  'TRIG_HIGH',
  'DELAY_US_10',
  'TRIG_LOW_2',
  'READ_DURATION',
  'DIST_CM',
  'OLED_CLEAR',
  'OLED_CURSOR',
  'IF_NO_ECHO',
  'PRINT_SENSOR_ERROR',
  'LED_OFF_ERR',
  'BUZZ_OFF_ERR',
  'ELSE_IF_FULL',
  'PRINT_FULL',
  'LED_OFF_FULL',
  'BUZZ_HIGH',
  'OLED_SHOW_BEEP',
  'DELAY_250_ON',
  'BUZZ_LOW',
  'DELAY_250_OFF',
  'RETURN_LOOP',
  'ELSE_IF_WARN',
  'PRINT_WARN',
  'LED_ON_WARN',
  'BUZZ_OFF_WARN',
  'ELSE_NORMAL',
  'PRINT_DIST',
  'PRINT_CM',
  'LED_OFF_OK',
  'BUZZ_OFF_OK',
  'END_IF',
  'OLED_SHOW',
  'DELAY_500',
];

const RAIN_SETUP_LINE: Record<string, string> = {
  PINMODE_TRIG: '  pinMode(TRIG_PIN, OUTPUT);',
  PINMODE_ECHO: '  pinMode(ECHO_PIN, INPUT);',
  PINMODE_LED: '  pinMode(LED_PIN, OUTPUT);',
  PINMODE_BUZZER: '  pinMode(BUZZER_PIN, OUTPUT);',
  OLED_BEGIN: '  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);',
  OLED_COLOR: '  display.setTextColor(SSD1306_WHITE);',
  OLED_SIZE: '  display.setTextSize(2);',
};

const RAIN_LOOP_LINE: Record<string, string> = {
  TRIG_LOW: 'digitalWrite(TRIG_PIN, LOW);',
  DELAY_US_2: 'delayMicroseconds(2);',
  TRIG_HIGH: 'digitalWrite(TRIG_PIN, HIGH);',
  DELAY_US_10: 'delayMicroseconds(10);',
  TRIG_LOW_2: 'digitalWrite(TRIG_PIN, LOW);',
  READ_DURATION: 'long duration = pulseIn(ECHO_PIN, HIGH, 30000);',
  DIST_CM: 'int distance = duration * 0.0343 / 2;',
  OLED_CLEAR: 'display.clearDisplay();',
  OLED_CURSOR: 'display.setCursor(0, 0);',
  IF_NO_ECHO: 'if (duration == 0) {',
  PRINT_SENSOR_ERROR: 'display.print("Sensor error");',
  LED_OFF_ERR: 'digitalWrite(LED_PIN, LOW);',
  BUZZ_OFF_ERR: 'digitalWrite(BUZZER_PIN, LOW);',
  ELSE_IF_FULL: '} else if (distance <= fullLevel) {',
  PRINT_FULL: 'display.print("FULL LEVEL");',
  LED_OFF_FULL: 'digitalWrite(LED_PIN, LOW);',
  BUZZ_HIGH: 'digitalWrite(BUZZER_PIN, HIGH);',
  OLED_SHOW_BEEP: 'display.display();',
  DELAY_250_ON: 'delay(250);',
  BUZZ_LOW: 'digitalWrite(BUZZER_PIN, LOW);',
  DELAY_250_OFF: 'delay(250);',
  RETURN_LOOP: 'return;',
  ELSE_IF_WARN: '} else if (distance <= warningLevel) {',
  PRINT_WARN: 'display.print("WARNING LEVEL");',
  LED_ON_WARN: 'digitalWrite(LED_PIN, HIGH);',
  BUZZ_OFF_WARN: 'digitalWrite(BUZZER_PIN, LOW);',
  ELSE_NORMAL: '} else {',
  PRINT_DIST: 'display.print(distance);',
  PRINT_CM: 'display.print(" cm");',
  LED_OFF_OK: 'digitalWrite(LED_PIN, LOW);',
  BUZZ_OFF_OK: 'digitalWrite(BUZZER_PIN, LOW);',
  END_IF: '}',
  OLED_SHOW: 'display.display();',
  DELAY_500: 'delay(500);',
};

/** Lines that close the previous branch before they open the next one. */
const RAIN_CLOSES_BRANCH = new Set(['ELSE_IF_FULL', 'ELSE_IF_WARN', 'ELSE_NORMAL', 'END_IF']);
const RAIN_OPENS_BRANCH = new Set(['IF_NO_ECHO', 'ELSE_IF_FULL', 'ELSE_IF_WARN', 'ELSE_NORMAL']);

function rainLine(type: string, code: string, color: string, icon: string): BlockDef {
  return { type, label: code, sub: code, color, icon };
}

/** Class 8 Rainwater Tank — matches the student Arduino sketch. */
const rainwaterProgram: Class8BlockProgramSpec = {
  themeAccent: '#34d399',
  defaultThreshold: 20,
  previewMode: 'tank-monitor',
  previewOptions: { ledPin: 'D13', buzzerPin: 'D7' },
  thresholdPanel: {
    label: 'Warning Level',
    min: 5,
    max: 80,
    unit: ' cm',
    helpText: (v) =>
      `LED on from 10 cm to ${v} cm. At or below 10 cm the buzzer beeps and the LED stays off.`,
  },
  previewSimSlider: {
    label: 'Tank Distance',
    min: 5,
    max: 100,
    lowLabel: 'Full',
    highLabel: 'Empty',
    defaultValue: 15,
  },
  simRead: 'DIST_CM',
  simCondition: 'ELSE_IF_WARN',
  simFullBlock: 'ELSE_IF_FULL',
  simNeedsBuzzer: true,
  compoundDistanceAlerts: true,
  preserveComments: true,
  indentedBlockTypes: [
    'PRINT_SENSOR_ERROR',
    'LED_OFF_ERR',
    'BUZZ_OFF_ERR',
    'PRINT_FULL',
    'LED_OFF_FULL',
    'BUZZ_HIGH',
    'OLED_SHOW_BEEP',
    'DELAY_250_ON',
    'BUZZ_LOW',
    'DELAY_250_OFF',
    'RETURN_LOOP',
    'PRINT_WARN',
    'LED_ON_WARN',
    'BUZZ_OFF_WARN',
    'PRINT_DIST',
    'PRINT_CM',
    'LED_OFF_OK',
    'BUZZ_OFF_OK',
  ],
  hint: 'Add each line in order. } else if, } else, and } are each one block.',
  correctVariables: RAIN_TANK_VARS,
  correctSetup: RAIN_TANK_SETUP,
  correctLoop: RAIN_TANK_LOOP,
  variables: [
    varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
    varBlock('INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('DEFINE_TRIG_PIN', '#define TRIG_PIN 9', 'Ultrasonic Trig'),
    varBlock('DEFINE_ECHO_PIN', '#define ECHO_PIN 10', 'Ultrasonic Echo'),
    varBlock('DEFINE_LED_PIN_13', '#define LED_PIN 13', 'Warning LED'),
    varBlock('DEFINE_BUZZER_PIN_7', '#define BUZZER_PIN 7', 'Buzzer'),
    varBlock('OBJ_OLED_DIRECT', 'Adafruit_SSD1306 display(128, 64, &Wire, -1);', 'OLED object'),
    varBlock('VAR_WARNING_LEVEL_CM', 'const int warningLevel = 20;', 'Warning distance cm'),
    varBlock('VAR_FULL_LEVEL_CM', 'const int fullLevel = 10;', 'Full distance cm'),
  ],
  setup: [
    rainLine('PINMODE_TRIG', 'pinMode(TRIG_PIN, OUTPUT);', '#ab47bc', '📡'),
    rainLine('PINMODE_ECHO', 'pinMode(ECHO_PIN, INPUT);', '#1e88e5', '📥'),
    rainLine('PINMODE_LED', 'pinMode(LED_PIN, OUTPUT);', '#ef4444', '🔴'),
    rainLine('PINMODE_BUZZER', 'pinMode(BUZZER_PIN, OUTPUT);', '#fbbf24', '🔔'),
    rainLine('OLED_BEGIN', 'display.begin(SSD1306_SWITCHCAPVCC, 0x3C);', '#80cbc4', '📺'),
    rainLine('OLED_COLOR', 'display.setTextColor(SSD1306_WHITE);', '#80cbc4', '📺'),
    rainLine('OLED_SIZE', 'display.setTextSize(2);', '#80cbc4', '📺'),
  ],
  loop: [
    rainLine('TRIG_LOW', 'digitalWrite(TRIG_PIN, LOW);', '#ab47bc', '📡'),
    rainLine('DELAY_US_2', 'delayMicroseconds(2);', '#38bdf8', '⏱'),
    rainLine('TRIG_HIGH', 'digitalWrite(TRIG_PIN, HIGH);', '#ab47bc', '📡'),
    rainLine('DELAY_US_10', 'delayMicroseconds(10);', '#38bdf8', '⏱'),
    rainLine('TRIG_LOW_2', 'digitalWrite(TRIG_PIN, LOW);', '#ab47bc', '📡'),
    rainLine('READ_DURATION', 'long duration = pulseIn(ECHO_PIN, HIGH, 30000);', '#1e88e5', '📏'),
    rainLine('DIST_CM', 'int distance = duration * 0.0343 / 2;', '#1e88e5', '📏'),
    rainLine('OLED_CLEAR', 'display.clearDisplay();', '#80cbc4', '📺'),
    rainLine('OLED_CURSOR', 'display.setCursor(0, 0);', '#80cbc4', '📺'),
    rainLine('IF_NO_ECHO', 'if (duration == 0) {', '#f97316', '❓'),
    rainLine('PRINT_SENSOR_ERROR', 'display.print("Sensor error");', '#80cbc4', '📺'),
    rainLine('LED_OFF_ERR', 'digitalWrite(LED_PIN, LOW);', '#475569', '🔴'),
    rainLine('BUZZ_OFF_ERR', 'digitalWrite(BUZZER_PIN, LOW);', '#475569', '🔕'),
    rainLine('ELSE_IF_FULL', '} else if (distance <= fullLevel) {', '#ef4444', '🚨'),
    rainLine('PRINT_FULL', 'display.print("FULL LEVEL");', '#80cbc4', '📺'),
    rainLine('LED_OFF_FULL', 'digitalWrite(LED_PIN, LOW);', '#475569', '🔴'),
    rainLine('BUZZ_HIGH', 'digitalWrite(BUZZER_PIN, HIGH);', '#fbbf24', '🔔'),
    rainLine('OLED_SHOW_BEEP', 'display.display();', '#80cbc4', '📺'),
    rainLine('DELAY_250_ON', 'delay(250);', '#38bdf8', '⏱'),
    rainLine('BUZZ_LOW', 'digitalWrite(BUZZER_PIN, LOW);', '#475569', '🔕'),
    rainLine('DELAY_250_OFF', 'delay(250);', '#38bdf8', '⏱'),
    rainLine('RETURN_LOOP', 'return;', '#64748b', '↩'),
    rainLine('ELSE_IF_WARN', '} else if (distance <= warningLevel) {', '#f59e0b', '⚠️'),
    rainLine('PRINT_WARN', 'display.print("WARNING LEVEL");', '#80cbc4', '📺'),
    rainLine('LED_ON_WARN', 'digitalWrite(LED_PIN, HIGH);', '#ef4444', '🔴'),
    rainLine('BUZZ_OFF_WARN', 'digitalWrite(BUZZER_PIN, LOW);', '#475569', '🔕'),
    rainLine('ELSE_NORMAL', '} else {', '#22c55e', '✅'),
    rainLine('PRINT_DIST', 'display.print(distance);', '#80cbc4', '📺'),
    rainLine('PRINT_CM', 'display.print(" cm");', '#80cbc4', '📺'),
    rainLine('LED_OFF_OK', 'digitalWrite(LED_PIN, LOW);', '#475569', '🔴'),
    rainLine('BUZZ_OFF_OK', 'digitalWrite(BUZZER_PIN, LOW);', '#475569', '🔕'),
    rainLine('END_IF', '}', '#64748b', '⬛'),
    rainLine('OLED_SHOW', 'display.display();', '#80cbc4', '📺'),
    rainLine('DELAY_500', 'delay(500);', '#38bdf8', '⏱'),
  ],
  blocksToCode(s, l, _threshold, variables = []) {
    const setup = s.map((b) => RAIN_SETUP_LINE[b.type] ?? '').filter(Boolean);

    let indent = 1;
    const loop: string[] = [];
    for (const b of l) {
      if (RAIN_CLOSES_BRANCH.has(b.type)) indent = Math.max(1, indent - 1);
      const line = RAIN_LOOP_LINE[b.type];
      if (line) loop.push(`${'  '.repeat(indent)}${line}`);
      if (RAIN_OPENS_BRANCH.has(b.type)) indent += 1;
    }

    return assembleClass8Sketch(
      'Rainwater Tank Monitoring System',
      variables,
      setup,
      loop,
      s,
      l,
    );
  },
};

type RadarSketchLine = {
  type: string;
  code: string;
  group: string;
  color: string;
  icon: string;
  indent?: boolean;
  opens?: boolean;
  closes?: boolean;
};

function radarLine(
  type: string,
  code: string,
  group: string,
  color: string,
  icon: string,
  flags: { indent?: boolean; opens?: boolean; closes?: boolean } = {},
): RadarSketchLine {
  return { type, code, group, color, icon, ...flags };
}

function radarBlock(line: RadarSketchLine): BlockDef {
  return { type: line.type, label: line.code, sub: line.group, color: line.color, icon: line.icon };
}

type RadarNote = {
  lead?: string[];
  before?: string[];
  trail?: string;
  blankBefore?: boolean;
};

/** Comments from the student sketch. They are written with the line, not as their own blocks. */
const RADAR_NOTES: Record<string, RadarNote> = {
  DEFINE_SCREEN_WIDTH: { blankBefore: true, before: ['// Define OLED width and height'] },
  DEFINE_OLED_RESET: { blankBefore: true, before: ['// Define I2C address for the OLED'] },
  DEFINE_TRIG_PIN: { blankBefore: true, before: ['// Define pins for the ultrasonic sensor'] },
  OBJ_SERVO_RADAR: { blankBefore: true, before: ['// Create a Servo object'] },
  SET_ATTACH: { before: ['// Initialize the servo motor'], trail: '// Attach the servo to pin 6' },
  SET_TRIG: { blankBefore: true, before: ['// Initialize the ultrasonic sensor pins'] },
  SET_BEGIN_IF: { blankBefore: true, before: ['// Initialize the display'] },
  SET_CLEAR: { blankBefore: true, before: ['// Clear the buffer'] },
  SET_AXES: { blankBefore: true, before: ['// Draw the axes and labels'] },
  SET_SERIAL: { blankBefore: true, before: ['// Initialize serial communication for debugging'] },
  LP_CLEAR: { before: ['// Erase the previous scan'] },
  LP_AXES: { blankBefore: true, before: ['// Draw the axes and labels'] },
  LP_FOR: { blankBefore: true, before: ['// Sweep the servo from 0 to 180 degrees in 30 degree increments'] },
  LP_DELAY: { trail: '// Wait for the servo to reach the position' },
  LP_DIST: { blankBefore: true, before: ['// Get the distance from the ultrasonic sensor'] },
  LP_PLOT: { blankBefore: true, before: ['// Plot the point on the OLED'] },
  LP_SHOW: { blankBefore: true, before: ['// Display the changes on the screen'] },
  AX_XLINE: { blankBefore: true, before: ['// Draw x-axis (0 to 180)'], trail: '// X-axis line' },
  AX_FOR_X: { blankBefore: true, before: ['// Draw x-axis tick marks'] },
  AX_CUR0: { blankBefore: true, before: ['// Label origin and maximum for x-axis'] },
  AX_YLINE: { blankBefore: true, before: ['// Draw y-axis (0 to 50)'], trail: '// Y-axis line' },
  AX_FOR_Y: { blankBefore: true, before: ['// Draw y-axis tick marks'] },
  AX_CURY0: { blankBefore: true, before: ['// Label origin and maximum for y-axis'] },
  GD_SIG: { blankBefore: true },
  GD_LOW: { before: ['// Send a 10us pulse to trigger the ultrasonic sensor'] },
  GD_DUR: { blankBefore: true, before: ['// Measure the duration of the echo pulse'] },
  GD_DIST: { blankBefore: true, before: ['// Calculate the distance (cm) based on the duration'] },
  GD_CAP: { blankBefore: true, before: ['// Cap the distance at 50 cm'] },
  GD_RET: { blankBefore: true },
  PP_SIG: { blankBefore: true },
  PP_X: { before: ['// Map angle to x-axis (0 to 180)'] },
  PP_Y: { blankBefore: true, before: ['// Map distance to y-axis (0 to 50)'] },
  PP_RECT: { blankBefore: true, before: ['// Draw a small box at the specified coordinate'] },
};

function emitRadarZone(blocks: PlacedBlock[], catalog: RadarSketchLine[], baseIndent: number): string[] {
  const byType = new Map(catalog.map((line) => [line.type, line]));
  let indent = baseIndent;
  const out: string[] = [];
  for (const block of blocks) {
    const line = byType.get(block.type);
    if (!line) continue;
    if (line.closes) indent = Math.max(baseIndent, indent - 1);
    const note = RADAR_NOTES[line.type];
    const pad = '  '.repeat(indent);
    if (note?.blankBefore) out.push('');
    if (note?.lead) out.push(...note.lead);
    if (note?.before) out.push(...note.before.map((comment) => `${pad}${comment}`));
    out.push(`${pad}${line.code}${note?.trail ? ` ${note.trail}` : ''}`);
    if (line.opens) indent += 1;
  }
  return out;
}

const RADAR_VARIABLE_LINES: RadarSketchLine[] = [
  radarLine('INCLUDE_WIRE', '#include <Wire.h>', 'Library', '#a78bfa', '📦'),
  radarLine('INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Library', '#a78bfa', '📦'),
  radarLine('INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'Library', '#a78bfa', '📦'),
  radarLine('INCLUDE_SERVO', '#include <Servo.h>', 'Library', '#a78bfa', '📦'),
  radarLine('DEFINE_SCREEN_WIDTH', '#define SCREEN_WIDTH 128', 'OLED', '#80cbc4', '📺'),
  radarLine('DEFINE_SCREEN_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED', '#80cbc4', '📺'),
  radarLine('DEFINE_OLED_RESET', '#define OLED_RESET -1', 'OLED', '#80cbc4', '📺'),
  radarLine(
    'OBJ_OLED',
    'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);',
    'OLED',
    '#80cbc4',
    '📺',
  ),
  radarLine('DEFINE_TRIG_PIN', '#define TRIG_PIN 9', 'Pin', '#ab47bc', '📡'),
  radarLine('DEFINE_ECHO_PIN', '#define ECHO_PIN 10', 'Pin', '#ab47bc', '📡'),
  radarLine('OBJ_SERVO_RADAR', 'Servo myservo;', 'Servo', '#ce93d8', '⚙️'),
];

const RADAR_FUNCTION_LINES: RadarSketchLine[] = [
  radarLine('AX_SIG', 'void drawAxes() {', 'drawAxes', '#80cbc4', '📺', { opens: true }),
  radarLine('AX_SIZE', 'display.setTextSize(1);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_COLOR', 'display.setTextColor(SSD1306_WHITE);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_XLINE', 'display.drawLine(20, 50, 120, 50, SSD1306_WHITE);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_FOR_X', 'for (int i = 30; i <= 180; i += 30) {', 'drawAxes', '#38bdf8', '🔁', { indent: true, opens: true }),
  radarLine('AX_XMAP', 'int x = map(i, 0, 180, 20, 120);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_XTICK', 'display.drawLine(x, 48, x, 52, SSD1306_WHITE);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_FOR_X_END', '}', 'drawAxes', '#64748b', '⬛', { indent: true, closes: true }),
  radarLine('AX_CUR0', 'display.setCursor(15, 52);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_PRINT0', 'display.print(F("0"));', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_CUR180', 'display.setCursor(110, 52);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_PRINT180', 'display.print(F("180"));', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_YLINE', 'display.drawLine(20, 10, 20, 50, SSD1306_WHITE);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_FOR_Y', 'for (int i = 10; i <= 50; i += 10) {', 'drawAxes', '#38bdf8', '🔁', { indent: true, opens: true }),
  radarLine('AX_YMAP', 'int y = map(i, 0, 50, 50, 10);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_YTICK', 'display.drawLine(18, y, 22, y, SSD1306_WHITE);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_FOR_Y_END', '}', 'drawAxes', '#64748b', '⬛', { indent: true, closes: true }),
  radarLine('AX_CURY0', 'display.setCursor(2, 45);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_PRINTY0', 'display.print(F("0"));', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_CUR50', 'display.setCursor(2, 5);', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_PRINT50', 'display.print(F("50"));', 'drawAxes', '#80cbc4', '📺', { indent: true }),
  radarLine('AX_END', '}', 'drawAxes', '#64748b', '⬛', { closes: true }),
  radarLine('GD_SIG', 'long getDistance() {', 'getDistance', '#1e88e5', '📏', { opens: true }),
  radarLine('GD_LOW', 'digitalWrite(TRIG_PIN, LOW);', 'getDistance', '#ab47bc', '📡', { indent: true }),
  radarLine('GD_US2', 'delayMicroseconds(2);', 'getDistance', '#38bdf8', '⏱', { indent: true }),
  radarLine('GD_HIGH', 'digitalWrite(TRIG_PIN, HIGH);', 'getDistance', '#ab47bc', '📡', { indent: true }),
  radarLine('GD_US10', 'delayMicroseconds(10);', 'getDistance', '#38bdf8', '⏱', { indent: true }),
  radarLine('GD_LOW2', 'digitalWrite(TRIG_PIN, LOW);', 'getDistance', '#ab47bc', '📡', { indent: true }),
  radarLine('GD_DUR', 'long duration = pulseIn(ECHO_PIN, HIGH);', 'getDistance', '#1e88e5', '📏', { indent: true }),
  radarLine('GD_DIST', 'long distance = duration * 0.034 / 2;', 'getDistance', '#1e88e5', '📏', { indent: true }),
  radarLine('GD_CAP', 'distance = min(distance, 50);', 'getDistance', '#1e88e5', '📏', { indent: true }),
  radarLine('GD_RET', 'return distance;', 'getDistance', '#1e88e5', '📏', { indent: true }),
  radarLine('GD_END', '}', 'getDistance', '#64748b', '⬛', { closes: true }),
  radarLine('PP_SIG', 'void plotPoint(int angle, long distance) {', 'plotPoint', '#22c55e', '📍', { opens: true }),
  radarLine('PP_X', 'int x = map(angle, 0, 180, 20, 120);', 'plotPoint', '#22c55e', '📍', { indent: true }),
  radarLine('PP_Y', 'int y = map(distance, 0, 50, 50, 10);', 'plotPoint', '#22c55e', '📍', { indent: true }),
  radarLine('PP_RECT', 'display.fillRect(x - 1, y - 1, 3, 3, SSD1306_WHITE);', 'plotPoint', '#22c55e', '📍', { indent: true }),
  radarLine('PP_END', '}', 'plotPoint', '#64748b', '⬛', { closes: true }),
];

const RADAR_SETUP_LINES: RadarSketchLine[] = [
  radarLine('SET_ATTACH', 'myservo.attach(6);', 'Setup', '#ce93d8', '⚙️'),
  radarLine('SET_TRIG', 'pinMode(TRIG_PIN, OUTPUT);', 'Setup', '#ab47bc', '📡'),
  radarLine('SET_ECHO', 'pinMode(ECHO_PIN, INPUT);', 'Setup', '#1e88e5', '📥'),
  radarLine('SET_BEGIN_IF', 'if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {', 'Setup', '#f97316', '❓', { opens: true }),
  radarLine('SET_FAIL', 'Serial.println(F("SSD1306 allocation failed"));', 'Setup', '#80cbc4', '📺', { indent: true }),
  radarLine('SET_HALT', 'for (;;);', 'Setup', '#64748b', '⏹', { indent: true }),
  radarLine('SET_BEGIN_END', '}', 'Setup', '#64748b', '⬛', { closes: true }),
  radarLine('SET_CLEAR', 'display.clearDisplay();', 'Setup', '#80cbc4', '📺'),
  radarLine('SET_AXES', 'drawAxes();', 'Setup', '#80cbc4', '📺'),
  radarLine('SET_SERIAL', 'Serial.begin(9600);', 'Setup', '#38bdf8', '📡'),
];

function radarIndentDepths(lines: RadarSketchLine[]): Record<string, number> {
  let depth = 0;
  const depths: Record<string, number> = {};
  for (const line of lines) {
    if (line.closes) depth = Math.max(0, depth - 1);
    depths[line.type] = depth;
    if (line.opens) depth += 1;
  }
  return depths;
}

const RADAR_LOOP_LINES: RadarSketchLine[] = [
  radarLine('LP_CLEAR', 'display.clearDisplay();', 'Loop', '#80cbc4', '📺'),
  radarLine('LP_AXES', 'drawAxes();', 'Loop', '#80cbc4', '📺'),
  radarLine('LP_FOR', 'for (int angle = 0; angle <= 180; angle += 30) {', 'Loop', '#38bdf8', '🔁', { opens: true }),
  radarLine('LP_WRITE', 'myservo.write(angle);', 'Loop', '#ce93d8', '⚙️', { indent: true }),
  radarLine('LP_DELAY', 'delay(500);', 'Loop', '#38bdf8', '⏱', { indent: true }),
  radarLine('LP_DIST', 'long distance = getDistance();', 'Loop', '#1e88e5', '📏', { indent: true }),
  radarLine('LP_PLOT', 'plotPoint(angle, distance);', 'Loop', '#22c55e', '📍', { indent: true }),
  radarLine('LP_SHOW', 'display.display();', 'Loop', '#80cbc4', '📺', { indent: true }),
  radarLine('LP_FOR_END', '}', 'Loop', '#64748b', '⬛', { closes: true }),
];

const RADAR_ALL_LINES = [
  ...RADAR_VARIABLE_LINES,
  ...RADAR_SETUP_LINES,
  ...RADAR_LOOP_LINES,
  ...RADAR_FUNCTION_LINES,
];

const RADAR_INDENT_DEPTHS: Record<string, number> = {
  ...radarIndentDepths(RADAR_SETUP_LINES),
  ...radarIndentDepths(RADAR_LOOP_LINES),
  ...radarIndentDepths(RADAR_FUNCTION_LINES),
};

export const CLASS8_BLOCK_PROGRAMS: Record<Class8LabRoute, Class8BlockProgramSpec> = {
  class8agritech: rainwaterProgram,
  class8smartinfra: drainageProgram,
  class8mobility: engineProgram,

  // Flood: ultrasonic + RGB stage LEDs + buzzer
  class8defence: {
    themeAccent: '#60a5fa',
    defaultThreshold: 30,
    previewMode: 'distance-alert',
    previewOptions: { ledPin: 'D3', buzzerPin: 'D7' },
    thresholdPanel: {
      label: 'Critical Level',
      min: 10,
      max: 80,
      unit: ' cm',
      helpText: (v) => `Red + buzzer when distance < ${v} cm`,
    },
    previewSimSlider: {
      label: 'Water Distance',
      min: 5,
      max: 100,
      lowLabel: 'High water',
      highLabel: 'Low water',
      defaultValue: 25,
    },
    simRead: 'READ_DISTANCE',
    simCondition: 'UPDATE_LEDS',
    simNeedsBuzzer: true,
    compoundDistanceAlerts: true,
    hint: 'READ_DISTANCE → UPDATE_LEDS → IF_CRITICAL_BUZZER → DELAY_200',
    correctVariables: [
      'VAR_TRIG_PIN',
      'VAR_ECHO_PIN',
      'DEFINE_LED_RED',
      'DEFINE_LED_YELLOW',
      'DEFINE_LED_GREEN',
      'VAR_BUZZER_PIN_7',
      'VAR_DURATION',
      'VAR_DISTANCE',
    ],
    correctSetup: [
      'PINMODE_TRIG',
      'PINMODE_ECHO',
      'PINMODE_LED_RED',
      'PINMODE_LED_YELLOW',
      'PINMODE_LED_GREEN',
      'PINMODE_BUZZER',
      'SERIAL_BEGIN',
    ],
    correctLoop: ['READ_DISTANCE', 'UPDATE_LEDS', 'IF_CRITICAL_BUZZER', 'DELAY_200'],
    variables: [
      varBlock('VAR_TRIG_PIN', 'int trigPin = 9', 'HC-SR04 Trig'),
      varBlock('VAR_ECHO_PIN', 'int echoPin = 10', 'HC-SR04 Echo'),
      varBlock('DEFINE_LED_RED', '#define LED_PIN_RED 3', 'Red LED'),
      varBlock('DEFINE_LED_YELLOW', '#define LED_PIN_YELLOW 4', 'Yellow LED'),
      varBlock('DEFINE_LED_GREEN', '#define LED_PIN_GREEN 5', 'Green LED'),
      varBlock('VAR_BUZZER_PIN_7', 'int buzzerPin = 7', 'Buzzer pin'),
      varBlock('VAR_DURATION', 'long duration', 'Echo pulse time'),
      varBlock('VAR_DISTANCE', 'int distance', 'Distance in cm'),
    ],
    setup: [
      { type: 'PINMODE_TRIG', label: 'pinMode(trigPin, OUTPUT)', sub: 'Trig D9', color: '#ab47bc', icon: '📡' },
      { type: 'PINMODE_ECHO', label: 'pinMode(echoPin, INPUT)', sub: 'Echo D10', color: '#1e88e5', icon: '📥' },
      { type: 'PINMODE_LED_RED', label: 'pinMode(LED_PIN_RED, OUTPUT)', sub: 'Red D3', color: '#ef5350', icon: '🔴' },
      { type: 'PINMODE_LED_YELLOW', label: 'pinMode(LED_PIN_YELLOW, OUTPUT)', sub: 'Yellow D4', color: '#ffee58', icon: '🟡' },
      { type: 'PINMODE_LED_GREEN', label: 'pinMode(LED_PIN_GREEN, OUTPUT)', sub: 'Green D5', color: '#66bb6a', icon: '🟢' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer D7', color: '#fbbf24', icon: '🔔' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial', color: '#38bdf8', icon: '📡' },
    ],
    loop: [
      { type: 'READ_DISTANCE', label: 'Read Water Level', sub: 'TRIG → distance cm', color: '#1e88e5', icon: '📏' },
      {
        type: 'UPDATE_LEDS',
        label: 'Update Stage LEDs',
        sub: 'Green / Yellow / Red by level',
        color: '#66bb6a',
        icon: '🚦',
      },
      {
        type: 'IF_CRITICAL_BUZZER',
        label: 'If Critical → Buzzer',
        sub: 'distance < threshold → buzzer',
        color: '#ef4444',
        icon: '🚨',
      },
      delayBlock('DELAY_200'),
    ],
    blocksToCode(s, l, threshold, variables = []) {
      const setup = s
        .map((b) => {
          if (b.type === 'PINMODE_TRIG') return '  pinMode(trigPin, OUTPUT);';
          if (b.type === 'PINMODE_ECHO') return '  pinMode(echoPin, INPUT);';
          if (b.type === 'PINMODE_LED_RED') return '  pinMode(LED_PIN_RED, OUTPUT);';
          if (b.type === 'PINMODE_LED_YELLOW') return '  pinMode(LED_PIN_YELLOW, OUTPUT);';
          if (b.type === 'PINMODE_LED_GREEN') return '  pinMode(LED_PIN_GREEN, OUTPUT);';
          if (b.type === 'PINMODE_BUZZER') return '  pinMode(buzzerPin, OUTPUT);';
          if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
          return '';
        })
        .filter(Boolean);
      const loop = buildLoopLines(
        l,
        (b, pad) => {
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
          if (b.type === 'UPDATE_LEDS') {
            return [
              `${pad}digitalWrite(LED_PIN_GREEN, distance >= ${threshold + 20} ? HIGH : LOW);`,
              `${pad}digitalWrite(LED_PIN_YELLOW, distance >= ${threshold} && distance < ${threshold + 20} ? HIGH : LOW);`,
              `${pad}digitalWrite(LED_PIN_RED, distance < ${threshold} ? HIGH : LOW);`,
            ];
          }
          if (b.type === 'IF_CRITICAL_BUZZER') {
            return [
              `${pad}if (distance < ${threshold}) {`,
              `${pad}  digitalWrite(buzzerPin, HIGH);`,
              `${pad}} else {`,
              `${pad}  digitalWrite(buzzerPin, LOW);`,
              `${pad}}`,
            ];
          }
          return null;
        },
        [],
      );
      return assembleClass8Sketch('Flood Level Monitoring System', variables, setup, loop, s, l);
    },
  },

  // Radar: one block per sketch line. if/for headers include the opening brace.
  class8aerospace: {
    themeAccent: '#a78bfa',
    defaultThreshold: 30,
    previewMode: 'distance-alert',
    previewOptions: { ledPin: 'D6', buzzerPin: 'D7' },
    thresholdPanel: {
      label: 'Close Range',
      min: 10,
      max: 80,
      unit: ' cm',
      helpText: (v) => `Airfield sim warns when an object is closer than ${v} cm`,
    },
    previewSimSlider: {
      label: 'Object Distance',
      min: 5,
      max: 100,
      lowLabel: 'Near',
      highLabel: 'Far',
      defaultValue: 20,
    },
    simRead: 'LP_DIST',
    simCondition: 'LP_PLOT',
    simNeedsBuzzer: false,
    compoundDistanceAlerts: true,
    exactZoneOrder: true,
    preserveComments: true,
    indentedBlockTypes: RADAR_ALL_LINES.filter((line) => line.indent).map((line) => line.type),
    indentDepths: RADAR_INDENT_DEPTHS,
    hint: 'Add each line in order. After loop(), add drawAxes(), getDistance(), and plotPoint().',
    correctVariables: RADAR_VARIABLE_LINES.map((line) => line.type),
    correctSetup: RADAR_SETUP_LINES.map((line) => line.type),
    correctLoop: RADAR_LOOP_LINES.map((line) => line.type),
    correctFunctions: RADAR_FUNCTION_LINES.map((line) => line.type),
    variables: RADAR_VARIABLE_LINES.map(radarBlock),
    setup: RADAR_SETUP_LINES.map(radarBlock),
    loop: RADAR_LOOP_LINES.map(radarBlock),
    functions: RADAR_FUNCTION_LINES.map(radarBlock),
    blocksToCode(s, l, _threshold, variables = [], functions = []) {
      const top = emitRadarZone(variables, RADAR_VARIABLE_LINES, 0);
      const setup = emitRadarZone(s, RADAR_SETUP_LINES, 1);
      const loop = emitRadarZone(l, RADAR_LOOP_LINES, 1);
      const helpers = emitRadarZone(functions, RADAR_FUNCTION_LINES, 0);
      return [
        ...(top.length ? [...top, ''] : []),
        'void setup() {',
        ...setup,
        '}',
        '',
        'void loop() {',
        ...loop,
        '}',
        ...(helpers.length ? ['', ...helpers] : []),
      ].join('\n');
    },
  },

  // Color sorting: TCS3200-style pins + servo + OLED
  class8it: {
    themeAccent: '#f472b6',
    defaultThreshold: 50,
    previewMode: 'visitor-lcd',
    thresholdPanel: null,
    previewSimSlider: {
      label: 'Package Color',
      min: 0,
      max: 100,
      lowLabel: 'Red',
      highLabel: 'Blue',
      defaultValue: 40,
    },
    simRead: 'READ_COLOR',
    simCondition: 'SERVO_SORT',
    simNeedsBuzzer: false,
    compoundDistanceAlerts: true,
    hint: 'READ_COLOR → OLED_SHOW → SERVO_SORT → DELAY_500',
    correctVariables: [
      'INCLUDE_WIRE',
      'INCLUDE_GFX',
      'INCLUDE_SSD1306',
      'INCLUDE_SERVO',
      'VAR_COLOR_OUT',
      'VAR_COLOR_S0',
      'VAR_COLOR_S1',
      'VAR_COLOR_S2',
      'VAR_COLOR_S3',
      'VAR_SERVO_PIN_9',
      'DEFINE_SCREEN_WIDTH',
      'DEFINE_SCREEN_HEIGHT',
      'DEFINE_OLED_RESET',
      'OBJ_OLED',
      'OBJ_SERVO',
    ],
    correctSetup: ['SERIAL_BEGIN', 'OLED_BEGIN', 'INIT_COLOR', 'SERVO_ATTACH'],
    correctLoop: ['READ_COLOR', 'OLED_SHOW', 'SERVO_SORT', 'DELAY_500'],
    variables: [
      varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
      varBlock('INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
      varBlock('INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
      varBlock('INCLUDE_SERVO', '#include <Servo.h>', 'Servo library'),
      varBlock('VAR_COLOR_OUT', 'int colorOut = 8', 'Color OUT'),
      varBlock('VAR_COLOR_S0', 'int colorS0 = 4', 'Color S0'),
      varBlock('VAR_COLOR_S1', 'int colorS1 = 5', 'Color S1'),
      varBlock('VAR_COLOR_S2', 'int colorS2 = 6', 'Color S2'),
      varBlock('VAR_COLOR_S3', 'int colorS3 = 7', 'Color S3'),
      varBlock('VAR_SERVO_PIN_9', 'int servoPin = 9', 'Servo pin'),
      varBlock('DEFINE_SCREEN_WIDTH', '#define SCREEN_WIDTH 128', 'OLED width'),
      varBlock('DEFINE_SCREEN_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED height'),
      varBlock('DEFINE_OLED_RESET', '#define OLED_RESET -1', 'OLED reset'),
      varBlock('OBJ_OLED', 'Adafruit_SSD1306 display(...)', 'OLED object'),
      varBlock('OBJ_SERVO', 'Servo myServo', 'Servo object'),
    ],
    setup: [
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial', color: '#38bdf8', icon: '📡' },
      { type: 'OLED_BEGIN', label: 'display.begin(...)', sub: 'Init OLED', color: '#80cbc4', icon: '📺' },
      { type: 'INIT_COLOR', label: 'Init color pins', sub: 'S0–S3 + OUT', color: '#f472b6', icon: '🎨' },
      { type: 'SERVO_ATTACH', label: 'myServo.attach(servoPin)', sub: 'Servo D9', color: '#ce93d8', icon: '⚙️' },
    ],
    loop: [
      { type: 'READ_COLOR', label: 'Read Color', sub: 'Detect R/G/B package', color: '#f472b6', icon: '🎨' },
      { type: 'OLED_SHOW', label: 'OLED: Color', sub: 'Show detected color', color: '#80cbc4', icon: '📺' },
      { type: 'SERVO_SORT', label: 'Servo Sort', sub: 'Move to matching bin', color: '#ce93d8', icon: '📦' },
      delayBlock('DELAY_500'),
    ],
    blocksToCode(s, l, _threshold, variables = []) {
      const setup = s
        .map((b) => {
          if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
          if (b.type === 'INIT_COLOR') {
            return [
              '  pinMode(colorS0, OUTPUT);',
              '  pinMode(colorS1, OUTPUT);',
              '  pinMode(colorS2, OUTPUT);',
              '  pinMode(colorS3, OUTPUT);',
              '  pinMode(colorOut, INPUT);',
            ].join('\n');
          }
          if (b.type === 'SERVO_ATTACH') return '  myServo.attach(servoPin);';
          if (b.type === 'OLED_BEGIN') {
            return [
              '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {',
              '    Serial.println(F("SSD1306 allocation failed"));',
              '    for (;;);',
              '  }',
              '  display.clearDisplay();',
            ].join('\n');
          }
          return '';
        })
        .filter(Boolean);
      const loop = buildLoopLines(
        l,
        (b, pad) => {
          if (b.type === 'READ_COLOR') {
            return [
              `${pad}digitalWrite(colorS2, LOW);`,
              `${pad}digitalWrite(colorS3, LOW);`,
              `${pad}int redFreq = pulseIn(colorOut, LOW);`,
              `${pad}digitalWrite(colorS2, HIGH);`,
              `${pad}digitalWrite(colorS3, HIGH);`,
              `${pad}int blueFreq = pulseIn(colorOut, LOW);`,
              `${pad}digitalWrite(colorS2, LOW);`,
              `${pad}digitalWrite(colorS3, HIGH);`,
              `${pad}int greenFreq = pulseIn(colorOut, LOW);`,
            ];
          }
          if (b.type === 'OLED_SHOW') {
            return [
              `${pad}display.clearDisplay();`,
              `${pad}display.setCursor(0, 0);`,
              `${pad}display.println("Color detected");`,
              `${pad}display.display();`,
            ];
          }
          if (b.type === 'SERVO_SORT') return `${pad}myServo.write(binAngle);`;
          return null;
        },
        [],
      );
      return assembleClass8Sketch('Color Sorting Machine', variables, setup, loop, s, l);
    },
  },

  // Smart drip: like rainwater (OLED + LED + buzzer) with D5 LED / D4 buzzer
  class8health: {
    ...oledLevelMonitorProgram,
    themeAccent: '#34d399',
    defaultThreshold: 20,
    previewOptions: { ledPin: 'D5', buzzerPin: 'D4' },
    hint: 'READ_DISTANCE → OLED_SHOW → IF_WARNING_LED → IF_FULL_BUZZER → DELAY_1000',
    correctVariables: [
      'INCLUDE_WIRE',
      'INCLUDE_GFX',
      'INCLUDE_SSD1306',
      'DEFINE_TRIG_PIN',
      'DEFINE_ECHO_PIN',
      'DEFINE_LED_PIN_5',
      'DEFINE_BUZZER_PIN_4',
      'DEFINE_SCREEN_WIDTH',
      'DEFINE_SCREEN_HEIGHT',
      'DEFINE_OLED_RESET',
      'OBJ_OLED',
      'VAR_WARNING_LEVEL',
      'VAR_FULL_LEVEL',
    ],
    variables: [
      varBlock('INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
      varBlock('INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
      varBlock('INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
      varBlock('DEFINE_TRIG_PIN', '#define TRIG_PIN 9', 'Ultrasonic Trig'),
      varBlock('DEFINE_ECHO_PIN', '#define ECHO_PIN 10', 'Ultrasonic Echo'),
      varBlock('DEFINE_LED_PIN_5', '#define LED_PIN 5', 'Warning LED'),
      varBlock('DEFINE_BUZZER_PIN_4', '#define BUZZER_PIN 4', 'Buzzer'),
      varBlock('DEFINE_SCREEN_WIDTH', '#define SCREEN_WIDTH 128', 'OLED width'),
      varBlock('DEFINE_SCREEN_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED height'),
      varBlock('DEFINE_OLED_RESET', '#define OLED_RESET -1', 'OLED reset'),
      varBlock('OBJ_OLED', 'Adafruit_SSD1306 display(...)', 'OLED object'),
      varBlock('VAR_WARNING_LEVEL', 'const int warningLevel = 20', 'Near-empty cm'),
      varBlock('VAR_FULL_LEVEL', 'const int fullLevel = 10', 'Critical empty cm'),
    ],
    setup: [
      { type: 'PINMODE_TRIG', label: 'pinMode(TRIG_PIN, OUTPUT)', sub: 'Trig D9', color: '#ab47bc', icon: '📡' },
      { type: 'PINMODE_ECHO', label: 'pinMode(ECHO_PIN, INPUT)', sub: 'Echo D10', color: '#1e88e5', icon: '📥' },
      { type: 'PINMODE_LED', label: 'pinMode(LED_PIN, OUTPUT)', sub: 'LED on D5', color: '#ef4444', icon: '🔴' },
      { type: 'PINMODE_BUZZER', label: 'pinMode(BUZZER_PIN, OUTPUT)', sub: 'Buzzer on D4', color: '#fbbf24', icon: '🔔' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
      { type: 'OLED_BEGIN', label: 'display.begin(...)', sub: 'Init OLED + splash', color: '#80cbc4', icon: '📺' },
    ],
    blocksToCode(s, l, threshold, variables = []) {
      return oledLevelMonitorProgram.blocksToCode(s, l, threshold, variables).replace(
        'Rainwater Tank Monitoring System',
        'Smart Drip Level Monitoring System',
      );
    },
  },
};

export function buildClass8BlockProgrammingConfig(
  program: Class8BlockProgramSpec,
  options: { storageKey: string; successMessage: string },
): BlockProgrammingConfig {
  const base = toBlockConfig(program);
  return {
    ...base,
    successMessage: options.successMessage,
    persistProgram: (loopBlocks, threshold, variableBlocks = [], setupBlocks = [], functionBlocks = []) => {
      if (typeof window === 'undefined') return;
      try {
        if (
          loopBlocks.length === 0 &&
          variableBlocks.length === 0 &&
          setupBlocks.length === 0 &&
          functionBlocks.length === 0
        ) {
          window.sessionStorage.removeItem(options.storageKey);
          return;
        }
        window.sessionStorage.setItem(
          options.storageKey,
          JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks }),
        );
      } catch {
        /* ignore */
      }
    },
    clearProgram: () => {
      if (typeof window === 'undefined') return;
      try {
        window.sessionStorage.removeItem(options.storageKey);
      } catch {
        /* ignore */
      }
    },
    loadProgram: () => {
      if (typeof window === 'undefined') return null;
      try {
        const raw = window.sessionStorage.getItem(options.storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as {
          loopBlocks?: PlacedBlock[];
          threshold?: number;
          variableBlocks?: PlacedBlock[];
          setupBlocks?: PlacedBlock[];
          functionBlocks?: PlacedBlock[];
        };
        if (!Array.isArray(parsed.loopBlocks)) return null;
        const keep = (blocks: PlacedBlock[] | undefined, allowed: { type: string }[]) => {
          const known = new Set(allowed.map((block) => block.type));
          return (blocks ?? []).filter((block) => known.has(block.type));
        };
        return {
          loopBlocks: keep(parsed.loopBlocks, program.loop),
          threshold: parsed.threshold ?? program.defaultThreshold ?? 40,
          variableBlocks: keep(parsed.variableBlocks, program.variables),
          setupBlocks: keep(parsed.setupBlocks, program.setup),
          functionBlocks: keep(parsed.functionBlocks, program.functions ?? []),
        };
      } catch {
        return null;
      }
    },
  };
}
