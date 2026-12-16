import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview } from '@/features/diy/shared/block-programming/CircuitPreview';
import { basicAlertBehavior, loopTypes } from '@/features/diy/shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay, validateSequence } from '@/features/diy/class-7/shared/blockHelpers';

const S0_PIN = 4;
const S1_PIN = 5;
const S2_PIN = 6;
const S3_PIN = 7;
const OUT_PIN = 8;
const LED_PIN = 9;
const RIPE_RED = 100;
const RIPE_GREEN = 50;
const RIPE_BLUE = 50;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#34d399', icon: '📦' };
}

export const CROP_RIPENESS_PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('VAR_INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Graphics library'),
    varBlock('VAR_INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('VAR_S0', `#define S0 ${S0_PIN}`, 'Color sensor S0'),
    varBlock('VAR_S1', `#define S1 ${S1_PIN}`, 'Color sensor S1'),
    varBlock('VAR_S2', `#define S2 ${S2_PIN}`, 'Color sensor S2'),
    varBlock('VAR_S3', `#define S3 ${S3_PIN}`, 'Color sensor S3'),
    varBlock('VAR_OUT', `#define SENSOR_OUT ${OUT_PIN}`, 'Color sensor OUT'),
    varBlock('VAR_LED_PIN', `#define LED_PIN ${LED_PIN}`, 'Ripe LED D9'),
    varBlock('VAR_SCREEN_W', '#define SCREEN_WIDTH 128', 'OLED width'),
    varBlock('VAR_SCREEN_H', '#define SCREEN_HEIGHT 64', 'OLED height'),
    varBlock('VAR_OLED_OBJ', 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1)', 'OLED object'),
    varBlock('VAR_RIPE_RED', `const int ripeRed = ${RIPE_RED}`, 'Ripe red threshold'),
    varBlock('VAR_RIPE_GREEN', `const int ripeGreen = ${RIPE_GREEN}`, 'Ripe green max'),
    varBlock('VAR_RIPE_BLUE', `const int ripeBlue = ${RIPE_BLUE}`, 'Ripe blue max'),
    varBlock('VAR_READ_COLOR', 'int readColor(bool s2, bool s3)', 'Read TCS3200 channel'),
    varBlock('VAR_IS_RIPE', 'bool isRipe(int red, int green, int blue)', 'Ripe check helper'),
  ],
  setup: [
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    { type: 'PINMODE_S0', label: 'pinMode(S0, OUTPUT)', sub: 'Color S0', color: '#69f0ae', icon: '🎨' },
    { type: 'PINMODE_S1', label: 'pinMode(S1, OUTPUT)', sub: 'Color S1', color: '#69f0ae', icon: '🎨' },
    { type: 'PINMODE_S2', label: 'pinMode(S2, OUTPUT)', sub: 'Color S2', color: '#69f0ae', icon: '🎨' },
    { type: 'PINMODE_S3', label: 'pinMode(S3, OUTPUT)', sub: 'Color S3', color: '#69f0ae', icon: '🎨' },
    { type: 'PINMODE_OUT', label: 'pinMode(SENSOR_OUT, INPUT)', sub: 'Color OUT', color: '#40c4ff', icon: '📥' },
    { type: 'PINMODE_LED', label: 'pinMode(LED_PIN, OUTPUT)', sub: 'Ripe LED D9', color: '#fbbf24', icon: '💡' },
    { type: 'SENSOR_SCALE', label: 'Scale 20%', sub: 'S0 HIGH, S1 LOW', color: '#22c55e', icon: '⚙️' },
    { type: 'OLED_BEGIN', label: 'display.begin(...)', sub: 'Init OLED 0x3C', color: '#80cbc4', icon: '📺' },
    { type: 'OLED_WELCOME', label: 'OLED: Crop Analyzer', sub: 'Welcome screen', color: '#80cbc4', icon: '📺' },
  ],
  loop: [
    { type: 'READ_RGB', label: 'Read RGB', sub: 'red / green / blue', color: '#22c55e', icon: '🎨' },
    { type: 'SERIAL_PRINT_RGB', label: 'Serial Print RGB', sub: 'R G B monitor', color: '#38bdf8', icon: '📡' },
    { type: 'CHECK_SENSOR', label: 'If Sensor Error', sub: 'red/green/blue == 0', color: '#f97316', icon: '⚠️' },
    { type: 'OLED_RGB', label: 'OLED: Show RGB', sub: 'Print R G B values', color: '#80cbc4', icon: '📺' },
    { type: 'IF_RIPE', label: 'If isRipe', sub: 'isRipe(red, green, blue)', color: '#ef4444', icon: '🍅' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite HIGH', color: '#fbbf24', icon: '💡' },
    { type: 'OLED_RIPE', label: 'OLED: RIPE CROP', sub: 'Show ripe result', color: '#f87171', icon: '📺' },
    { type: 'ELSE', label: 'Else — Not Ripe', sub: '} else {', color: '#38bdf8', icon: '🍅' },
    { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite LOW', color: '#64748b', icon: '💡' },
    { type: 'OLED_NOT_RIPE', label: 'OLED: NOT RIPE', sub: 'Show not ripe', color: '#86efac', icon: '📺' },
    { type: 'END_IF', label: 'End If / Else', sub: '} close branches', color: '#64748b', icon: '⬛' },
    { type: 'OLED_DISPLAY', label: 'display.display()', sub: 'Refresh OLED', color: '#80cbc4', icon: '📺' },
    ...TIMING_BLOCKS.filter((b) => b.type === 'DELAY_1000'),
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_WIRE',
  'VAR_INCLUDE_GFX',
  'VAR_INCLUDE_SSD1306',
  'VAR_S0',
  'VAR_S1',
  'VAR_S2',
  'VAR_S3',
  'VAR_OUT',
  'VAR_LED_PIN',
  'VAR_SCREEN_W',
  'VAR_SCREEN_H',
  'VAR_OLED_OBJ',
  'VAR_RIPE_RED',
  'VAR_RIPE_GREEN',
  'VAR_RIPE_BLUE',
  'VAR_READ_COLOR',
  'VAR_IS_RIPE',
];

const CORRECT_SETUP = [
  'SERIAL_BEGIN',
  'PINMODE_S0',
  'PINMODE_S1',
  'PINMODE_S2',
  'PINMODE_S3',
  'PINMODE_OUT',
  'PINMODE_LED',
  'SENSOR_SCALE',
  'OLED_BEGIN',
  'OLED_WELCOME',
];

const CORRECT_LOOP = [
  'READ_RGB',
  'SERIAL_PRINT_RGB',
  'CHECK_SENSOR',
  'OLED_RGB',
  'IF_RIPE',
  'LED_ON',
  'OLED_RIPE',
  'ELSE',
  'LED_OFF',
  'OLED_NOT_RIPE',
  'END_IF',
  'OLED_DISPLAY',
  'DELAY_1000',
];

const READ_COLOR_FN = [
  'int readColor(bool s2, bool s3)',
  '{',
  '  digitalWrite(S2, s2);',
  '  digitalWrite(S3, s3);',
  '  delay(50);',
  '  unsigned long duration = pulseIn(SENSOR_OUT, LOW, 100000);',
  '  if (duration == 0)',
  '  {',
  '    return 0;',
  '  }',
  '  return duration;',
  '}',
].join('\n');

const IS_RIPE_FN = [
  'bool isRipe(int red, int green, int blue)',
  '{',
  '  if (red >= ripeRed &&',
  '      green <= ripeGreen &&',
  '      blue <= ripeBlue)',
  '  {',
  '    return true;',
  '  }',
  '  return false;',
  '}',
].join('\n');

function emitVariableBlock(type: string, label: string): string {
  if (type === 'VAR_READ_COLOR') return READ_COLOR_FN;
  if (type === 'VAR_IS_RIPE') return IS_RIPE_FN;
  if (
    type.startsWith('VAR_INCLUDE_') ||
    label.startsWith('#include') ||
    label.startsWith('#define')
  ) {
    return label;
  }
  return `${label};`;
}

function emitVariables(variables: PlacedBlock[]): string[] {
  const byType = new Map(CROP_RIPENESS_PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      const label = byType.get(b.type);
      return label ? emitVariableBlock(b.type, label) : '';
    })
    .filter(Boolean);
}

function buildLoopLines(blocks: PlacedBlock[]): string[] {
  let indent = 1;
  const lines: string[] = [];

  for (const b of blocks) {
    const pad = '  '.repeat(indent);

    if (b.type === 'READ_RGB') {
      lines.push(`${pad}int red = readColor(LOW, LOW);`);
      lines.push(`${pad}int green = readColor(HIGH, HIGH);`);
      lines.push(`${pad}int blue = readColor(LOW, HIGH);`);
      continue;
    }
    if (b.type === 'SERIAL_PRINT_RGB') {
      lines.push(`${pad}Serial.print("R: ");`);
      lines.push(`${pad}Serial.print(red);`);
      lines.push(`${pad}Serial.print("  G: ");`);
      lines.push(`${pad}Serial.print(green);`);
      lines.push(`${pad}Serial.print("  B: ");`);
      lines.push(`${pad}Serial.println(blue);`);
      continue;
    }
    if (b.type === 'CHECK_SENSOR') {
      lines.push(`${pad}if (red == 0 || green == 0 || blue == 0)`);
      lines.push(`${pad}{`);
      lines.push(`${pad}  digitalWrite(LED_PIN, LOW);`);
      lines.push(`${pad}  display.clearDisplay();`);
      lines.push(`${pad}  display.setTextSize(1);`);
      lines.push(`${pad}  display.setCursor(0, 0);`);
      lines.push(`${pad}  display.println("CROP RIPENESS");`);
      lines.push(`${pad}  display.setTextSize(2);`);
      lines.push(`${pad}  display.setCursor(10, 25);`);
      lines.push(`${pad}  display.println("Sensor");`);
      lines.push(`${pad}  display.println("Error");`);
      lines.push(`${pad}  display.display();`);
      lines.push(`${pad}  delay(1000);`);
      lines.push(`${pad}  return;`);
      lines.push(`${pad}}`);
      continue;
    }
    if (b.type === 'OLED_RGB') {
      lines.push(`${pad}display.clearDisplay();`);
      lines.push(`${pad}display.setTextColor(SSD1306_WHITE);`);
      lines.push(`${pad}display.setTextSize(1);`);
      lines.push(`${pad}display.setCursor(0, 0);`);
      lines.push(`${pad}display.println("CROP RIPENESS");`);
      lines.push(`${pad}display.setCursor(0, 15);`);
      lines.push(`${pad}display.print("R: ");`);
      lines.push(`${pad}display.println(red);`);
      lines.push(`${pad}display.setCursor(0, 27);`);
      lines.push(`${pad}display.print("G: ");`);
      lines.push(`${pad}display.println(green);`);
      lines.push(`${pad}display.setCursor(0, 39);`);
      lines.push(`${pad}display.print("B: ");`);
      lines.push(`${pad}display.println(blue);`);
      continue;
    }
    if (b.type === 'IF_RIPE') {
      lines.push(`${pad}if (isRipe(red, green, blue))`);
      lines.push(`${pad}{`);
      indent++;
      continue;
    }
    if (b.type === 'LED_ON') {
      lines.push(`${pad}digitalWrite(LED_PIN, HIGH);`);
      continue;
    }
    if (b.type === 'OLED_RIPE') {
      lines.push(`${pad}display.setCursor(0, 54);`);
      lines.push(`${pad}display.print("RIPE CROP");`);
      lines.push(`${pad}Serial.println("RIPE CROP");`);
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
    if (b.type === 'LED_OFF') {
      lines.push(`${pad}digitalWrite(LED_PIN, LOW);`);
      continue;
    }
    if (b.type === 'OLED_NOT_RIPE') {
      lines.push(`${pad}display.setCursor(0, 54);`);
      lines.push(`${pad}display.print("NOT RIPE");`);
      lines.push(`${pad}Serial.println("NOT RIPE");`);
      continue;
    }
    if (b.type === 'END_IF') {
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      continue;
    }
    if (b.type === 'OLED_DISPLAY') {
      lines.push(`${pad}display.display();`);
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
      if (b.type === 'PINMODE_S0') return '  pinMode(S0, OUTPUT);';
      if (b.type === 'PINMODE_S1') return '  pinMode(S1, OUTPUT);';
      if (b.type === 'PINMODE_S2') return '  pinMode(S2, OUTPUT);';
      if (b.type === 'PINMODE_S3') return '  pinMode(S3, OUTPUT);';
      if (b.type === 'PINMODE_OUT') return '  pinMode(SENSOR_OUT, INPUT);';
      if (b.type === 'PINMODE_LED') return '  pinMode(LED_PIN, OUTPUT);';
      if (b.type === 'SENSOR_SCALE') {
        return ['  digitalWrite(S0, HIGH);', '  digitalWrite(S1, LOW);'].join('\n');
      }
      if (b.type === 'OLED_BEGIN') {
        return [
          '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C))',
          '  {',
          '    while (true);',
          '  }',
        ].join('\n');
      }
      if (b.type === 'OLED_WELCOME') {
        return [
          '  display.clearDisplay();',
          '  display.setTextColor(SSD1306_WHITE);',
          '  display.setTextSize(2);',
          '  display.setCursor(10, 10);',
          '  display.println("Crop");',
          '  display.println("Analyzer");',
          '  display.display();',
          '  delay(2000);',
        ].join('\n');
      }
      return '';
    })
    .filter(Boolean);
}

export function buildCropRipenessBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: CROP_RIPENESS_PALETTE,
    defaultThreshold: RIPE_RED,
    themeAccent: '#34d399',
    loopZoneColor: '#34d399',
    successMessage: options.successMessage,
    directCodeWrite: true,
    hint: 'READ_RGB → Serial → Sensor Error → OLED RGB → isRipe → RIPE CROP / NOT RIPE',
    PreviewComponent: createCircuitPreview('visitor-lcd', { ledPin: 'D9', sensorLabel: 'Color' }),
    thresholdPanel: {
      label: 'Ripe Red Threshold',
      min: 60,
      max: 140,
      unit: '',
      helpText: (v) => `Ripe when red ≥ ${v} and green/blue stay low`,
    },
    previewSimSlider: {
      label: 'Tomato Color (red)',
      min: 0,
      max: 160,
      lowLabel: 'Green',
      highLabel: 'Red',
      defaultValue: 80,
    },
    indentedBlockTypes: ['LED_ON', 'OLED_RIPE', 'LED_OFF', 'OLED_NOT_RIPE'],
    getSimBehavior: (blocks) => {
      const types = loopTypes(blocks);
      return basicAlertBehavior(types, {
        read: 'READ_RGB',
        condition: 'IF_RIPE',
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
      threshold: RIPE_RED,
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
          threshold: parsed.threshold ?? RIPE_RED,
          variableBlocks: Array.isArray(parsed.variableBlocks) ? parsed.variableBlocks : [],
          setupBlocks: Array.isArray(parsed.setupBlocks) ? parsed.setupBlocks : [],
        };
      } catch {
        return null;
      }
    },
  };
}

export const CROP_RIPENESS_CORRECT_LOOP = CORRECT_LOOP;
export const CROP_RIPENESS_RIPE_RED = RIPE_RED;
