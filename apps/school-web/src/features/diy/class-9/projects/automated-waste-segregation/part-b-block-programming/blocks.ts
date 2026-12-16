import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview } from '@/features/diy/shared/block-programming/CircuitPreview';
import { basicAlertBehavior, loopTypes } from '@/features/diy/shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay, validateSequence } from '@/features/diy/class-7/shared/blockHelpers';

const TRIG_PIN = 12;
const ECHO_PIN = 11;
const SOIL_PIN = 'A0';
const SERVO_PIN = 8;
const MAX_DRY = 30;
const ULTRA_DISTANCE = 15;
const WET_POS = 170;
const DRY_POS = 10;
const CENTER_POS = 90;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#34d399', icon: '📦' };
}

export const WASTE_SEG_PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_SERVO', '#include <Servo.h>', 'Servo library'),
    varBlock('VAR_INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('VAR_INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
    varBlock('VAR_INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('VAR_TRIG_PIN', `const int trigPin = ${TRIG_PIN}`, 'Ultrasonic TRIG'),
    varBlock('VAR_ECHO_PIN', `const int echoPin = ${ECHO_PIN}`, 'Ultrasonic ECHO'),
    varBlock('VAR_SOIL_PIN', `const int soilPin = ${SOIL_PIN}`, 'Soil moisture pin'),
    varBlock('VAR_SERVO_PIN', `const int servoPin = ${SERVO_PIN}`, 'Servo signal pin'),
    varBlock('VAR_DURATION', 'long duration', 'Pulse duration'),
    varBlock('VAR_DISTANCE', 'int distance = 0', 'Distance in cm'),
    varBlock('VAR_FSOIL', 'int fsoil = 0', 'Moisture percentage'),
    varBlock('VAR_MAX_DRY', `const int maxDryValue = ${MAX_DRY}`, 'Dry threshold %'),
    varBlock('VAR_ULTRA_DIST', `const int Ultra_Distance = ${ULTRA_DISTANCE}`, 'Detection distance cm'),
    varBlock('VAR_WET_POS', `const int wetPosition = ${WET_POS}`, 'Wet bin servo angle'),
    varBlock('VAR_DRY_POS', `const int dryPosition = ${DRY_POS}`, 'Dry bin servo angle'),
    varBlock('VAR_CENTER_POS', `const int centerPosition = ${CENTER_POS}`, 'Center servo angle'),
    varBlock('VAR_SERVO_OBJ', 'Servo servo1', 'Servo object'),
    varBlock('VAR_OLED_OBJ', 'Adafruit_SSD1306 display(128, 64, &Wire, -1)', 'OLED object'),
  ],
  setup: [
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    { type: 'PINMODE_TRIG', label: 'pinMode(trigPin, OUTPUT)', sub: 'Ultrasonic TRIG', color: '#69f0ae', icon: '📡' },
    { type: 'PINMODE_ECHO', label: 'pinMode(echoPin, INPUT)', sub: 'Ultrasonic ECHO', color: '#40c4ff', icon: '📥' },
    { type: 'PINMODE_SOIL', label: 'pinMode(soilPin, INPUT)', sub: 'Soil sensor A0', color: '#22c55e', icon: '🌱' },
    { type: 'SERVO_ATTACH', label: 'servo1.attach(servoPin)', sub: 'Attach servo D8', color: '#ce93d8', icon: '⚙️' },
    { type: 'SERVO_CENTER', label: 'servo1.write(centerPosition)', sub: 'Start at center', color: '#a78bfa', icon: '↔️' },
    { type: 'OLED_BEGIN', label: 'display.begin(...)', sub: 'Init OLED 0x3C', color: '#80cbc4', icon: '📺' },
  ],
  loop: [
    { type: 'READ_DISTANCE', label: 'Read Distance', sub: 'getDistance() → cm', color: '#22c55e', icon: '📏' },
    { type: 'IF_WASTE', label: 'If Waste Present', sub: 'distance < Ultra_Distance', color: '#f97316', icon: '🗑️' },
    { type: 'OLED_CHECKING', label: 'OLED: Checking...', sub: 'Show checking message', color: '#80cbc4', icon: '📺' },
    { type: 'READ_MOISTURE', label: 'Read Moisture', sub: 'getMoisture() → %', color: '#34d399', icon: '💧' },
    { type: 'IF_WET', label: 'If Wet Waste', sub: 'fsoil > maxDryValue', color: '#0ea5e9', icon: '💧' },
    { type: 'OLED_WET', label: 'OLED: WET WASTE', sub: 'Display wet result', color: '#38bdf8', icon: '📺' },
    { type: 'SERVO_WET', label: 'Guide to Wet Bin', sub: `servo1.write(${WET_POS})`, color: '#69f0ae', icon: '♻️' },
    { type: 'ELSE', label: 'Else — Dry Waste', sub: '} else {', color: '#38bdf8', icon: '📦' },
    { type: 'OLED_DRY', label: 'OLED: DRY WASTE', sub: 'Display dry result', color: '#fbbf24', icon: '📺' },
    { type: 'SERVO_DRY', label: 'Guide to Dry Bin', sub: `servo1.write(${DRY_POS})`, color: '#f97316', icon: '📦' },
    { type: 'END_IF', label: 'End If / Else', sub: '} close if-else', color: '#64748b', icon: '⬛' },
    { type: 'SERVO_RETURN', label: 'Return Servo Center', sub: 'servo1.write(centerPosition)', color: '#a78bfa', icon: '↔️' },
    ...TIMING_BLOCKS.filter((b) => b.type === 'DELAY_500'),
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_SERVO',
  'VAR_INCLUDE_WIRE',
  'VAR_INCLUDE_GFX',
  'VAR_INCLUDE_SSD1306',
  'VAR_TRIG_PIN',
  'VAR_ECHO_PIN',
  'VAR_SOIL_PIN',
  'VAR_SERVO_PIN',
  'VAR_DURATION',
  'VAR_DISTANCE',
  'VAR_FSOIL',
  'VAR_MAX_DRY',
  'VAR_ULTRA_DIST',
  'VAR_WET_POS',
  'VAR_DRY_POS',
  'VAR_CENTER_POS',
  'VAR_SERVO_OBJ',
  'VAR_OLED_OBJ',
];

const CORRECT_SETUP = [
  'SERIAL_BEGIN',
  'PINMODE_TRIG',
  'PINMODE_ECHO',
  'PINMODE_SOIL',
  'SERVO_ATTACH',
  'SERVO_CENTER',
  'OLED_BEGIN',
];

const CORRECT_LOOP = [
  'READ_DISTANCE',
  'IF_WASTE',
  'OLED_CHECKING',
  'READ_MOISTURE',
  'IF_WET',
  'OLED_WET',
  'SERVO_WET',
  'ELSE',
  'OLED_DRY',
  'SERVO_DRY',
  'END_IF',
  'SERVO_RETURN',
  'DELAY_500',
];

function emitVariables(variables: PlacedBlock[]): string[] {
  const byType = new Map(WASTE_SEG_PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      if (b.type.startsWith('VAR_INCLUDE_')) {
        const label = byType.get(b.type);
        return label ?? '';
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

    if (b.type === 'READ_DISTANCE') {
      lines.push(`${pad}distance = getDistance();`);
      continue;
    }
    if (b.type === 'IF_WASTE') {
      lines.push(`${pad}if (distance < Ultra_Distance && distance > 1) {`);
      indent++;
      continue;
    }
    if (b.type === 'OLED_CHECKING') {
      lines.push(`${pad}display.clearDisplay();`);
      lines.push(`${pad}display.setCursor(10, 20);`);
      lines.push(`${pad}display.println("Checking Waste...");`);
      lines.push(`${pad}display.display();`);
      continue;
    }
    if (b.type === 'READ_MOISTURE') {
      lines.push(`${pad}fsoil = getMoisture();`);
      continue;
    }
    if (b.type === 'IF_WET') {
      lines.push(`${pad}if (fsoil > maxDryValue) {`);
      indent++;
      continue;
    }
    if (b.type === 'OLED_WET') {
      lines.push(`${pad}display.clearDisplay();`);
      lines.push(`${pad}display.setTextSize(2);`);
      lines.push(`${pad}display.setCursor(15, 15);`);
      lines.push(`${pad}display.println("WET");`);
      lines.push(`${pad}display.setCursor(5, 40);`);
      lines.push(`${pad}display.println("WASTE");`);
      lines.push(`${pad}display.display();`);
      continue;
    }
    if (b.type === 'SERVO_WET') {
      lines.push(`${pad}servo1.write(wetPosition);`);
      continue;
    }
    if (b.type === 'ELSE') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}} else {`);
      indent++;
      continue;
    }
    if (b.type === 'OLED_DRY') {
      lines.push(`${pad}display.clearDisplay();`);
      lines.push(`${pad}display.setTextSize(2);`);
      lines.push(`${pad}display.setCursor(15, 15);`);
      lines.push(`${pad}display.println("DRY");`);
      lines.push(`${pad}display.setCursor(5, 40);`);
      lines.push(`${pad}display.println("WASTE");`);
      lines.push(`${pad}display.display();`);
      continue;
    }
    if (b.type === 'SERVO_DRY') {
      lines.push(`${pad}servo1.write(dryPosition);`);
      continue;
    }
    if (b.type === 'END_IF') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      continue;
    }
    if (b.type === 'SERVO_RETURN') {
      lines.push(`${pad}servo1.write(centerPosition);`);
      continue;
    }
    const delayLine = emitDelay(b.type, pad);
    if (delayLine) lines.push(delayLine);
  }

  return lines;
}

function emitSetup(blocks: PlacedBlock[]): string[] {
  return blocks
    .map((b) => {
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      if (b.type === 'PINMODE_TRIG') return '  pinMode(trigPin, OUTPUT);';
      if (b.type === 'PINMODE_ECHO') return '  pinMode(echoPin, INPUT);';
      if (b.type === 'PINMODE_SOIL') return '  pinMode(soilPin, INPUT);';
      if (b.type === 'SERVO_ATTACH') return '  servo1.attach(servoPin);';
      if (b.type === 'SERVO_CENTER') return '  servo1.write(centerPosition);';
      if (b.type === 'OLED_BEGIN') {
        return [
          '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {',
          '    while (true) { }',
          '  }',
        ].join('\n');
      }
      return '';
    })
    .filter(Boolean);
}

export function buildWasteSegBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: WASTE_SEG_PALETTE,
    defaultThreshold: ULTRA_DISTANCE,
    themeAccent: '#34d399',
    loopZoneColor: '#34d399',
    successMessage: options.successMessage,
    /** Drag/click writes C++ on the side — no VARIABLES/SETUP/LOOP drop boxes. */
    directCodeWrite: true,
    hint: 'READ_DISTANCE → IF_WASTE → READ_MOISTURE → IF_WET → OLED + SERVO → RETURN',
    PreviewComponent: createCircuitPreview('visitor-lcd'),
    thresholdPanel: {
      label: 'Detection Distance',
      min: 5,
      max: 30,
      unit: ' cm',
      helpText: (v) => `Detect waste when distance < ${v} cm`,
    },
    previewSimSlider: {
      label: 'Moisture Level',
      min: 0,
      max: 100,
      lowLabel: 'Dry',
      highLabel: 'Wet',
      defaultValue: 55,
    },
    indentedBlockTypes: [
      'OLED_CHECKING',
      'READ_MOISTURE',
      'IF_WET',
      'OLED_WET',
      'SERVO_WET',
      'OLED_DRY',
      'SERVO_DRY',
    ],
    getSimBehavior: (blocks) => {
      const types = loopTypes(blocks);
      return basicAlertBehavior(types, {
        read: 'READ_MOISTURE',
        condition: 'IF_WET',
        needsBuzzer: false,
        needsElse: true,
      });
    },
    isSimEffective: (b) => Boolean(b.hasRead && b.hasIfDry && b.hasElseWet),
    blocksToCode: (setupBlocks, loopBlocks, _threshold, variableBlocks = []) => {
      const vars = emitVariables(variableBlocks);
      const setup = emitSetup(setupBlocks);
      const loop = buildLoopLines(loopBlocks);
      return [
        ...(vars.length ? [...vars, ''] : []),
        'void setup() {',
        ...setup,
        '}',
        '',
        'void loop() {',
        ...loop,
        '}',
      ].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks) =>
      validateSequence(setupBlocks, loopBlocks, CORRECT_SETUP, CORRECT_LOOP, variableBlocks, CORRECT_VARIABLES),
    completedSolution: {
      variables: CORRECT_VARIABLES,
      setup: CORRECT_SETUP,
      loop: CORRECT_LOOP,
      threshold: ULTRA_DISTANCE,
    },
    persistProgram: (loopBlocks, threshold, variableBlocks = [], setupBlocks = []) => {
      if (typeof window === 'undefined') return;
      try {
        if (loopBlocks.length === 0 && variableBlocks.length === 0 && setupBlocks.length === 0) {
          window.sessionStorage.removeItem(options.storageKey);
          return;
        }
        window.sessionStorage.setItem(
          options.storageKey,
          JSON.stringify({ loopBlocks, threshold, variableBlocks, setupBlocks }),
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
        };
        if (!Array.isArray(parsed.loopBlocks)) return null;
        return {
          loopBlocks: parsed.loopBlocks,
          threshold: parsed.threshold ?? ULTRA_DISTANCE,
          variableBlocks: Array.isArray(parsed.variableBlocks) ? parsed.variableBlocks : [],
          setupBlocks: Array.isArray(parsed.setupBlocks) ? parsed.setupBlocks : [],
        };
      } catch {
        return null;
      }
    },
  };
}

export const WASTE_SEG_CORRECT_LOOP = CORRECT_LOOP;
export const WASTE_SEG_ULTRA_DISTANCE = ULTRA_DISTANCE;
export const WASTE_SEG_MAX_DRY = MAX_DRY;
