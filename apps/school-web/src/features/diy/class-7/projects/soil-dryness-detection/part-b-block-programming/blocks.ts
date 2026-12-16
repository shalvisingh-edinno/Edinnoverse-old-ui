import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
  SimBehavior,
} from '../../../../shared/block-programming/types';
import { validateSequence } from '../../../shared/blockHelpers';
import { clearSoilProgram, loadSoilProgram, saveSoilProgram } from '../programStorage';

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const SOIL_DRYNESS_PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('VAR_INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'GFX library'),
    varBlock('VAR_INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('VAR_DEFINE_WIDTH', '#define SCREEN_WIDTH 128', 'OLED width'),
    varBlock('VAR_DEFINE_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED height'),
    varBlock('VAR_OLED_OBJ', 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1)', 'OLED object'),
    varBlock('VAR_LED_PIN', 'const int LED_PIN = 7', 'Status LED pin'),
    varBlock('VAR_SENSOR_PIN', 'const int SENSOR_PIN = A0', 'Moisture sensor pin'),
    varBlock('VAR_THRESHOLD', 'const int THRESHOLD = 40', 'Dry threshold %'),
  ],
  setup: [
    { type: 'PINMODE_LED', label: 'pinMode(LED_PIN, OUTPUT)', sub: 'Status LED on D7', color: '#ef4444', icon: '🔴' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📡' },
    { type: 'OLED_INIT', label: 'OLED Display Init', sub: 'SSD1306 (A4/A5)', color: '#ce93d8', icon: '📺' },
  ],
  loop: [
    { type: 'READ_SENSOR', label: 'Read Moisture Sensor', sub: 'analogRead(SENSOR_PIN) → moistureVal', color: '#22c55e', icon: '🌱' },
    { type: 'IF_DRY', label: 'If Soil is DRY', sub: 'if (moistureVal < THRESHOLD)', color: '#f97316', icon: '🌵' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(LED_PIN, HIGH)', color: '#ef4444', icon: '🔴' },
    { type: 'OLED_SHOW_DRY', label: 'OLED Show DRY', sub: 'display "Soil Dry!"', color: '#ce93d8', icon: '📺' },
    { type: 'ELSE_WET', label: 'Else — Soil is WET', sub: '} else {', color: '#38bdf8', icon: '💧' },
    { type: 'LED_OFF', label: 'LED OFF', sub: 'digitalWrite(LED_PIN, LOW)', color: '#475569', icon: '⚫' },
    { type: 'OLED_SHOW_WET', label: 'OLED Show WET', sub: 'display "Soil Wet"', color: '#86efac', icon: '✅' },
    { type: 'END_IF', label: 'End If / Else', sub: '} — close if-else', color: '#64748b', icon: '⬛' },
    { type: 'DELAY_2000', label: 'Wait 2000 ms', sub: 'delay(2000)', color: '#38bdf8', icon: '⏱' },
  ],
};

export const CORRECT_VARIABLES = [
  'VAR_INCLUDE_WIRE',
  'VAR_INCLUDE_GFX',
  'VAR_INCLUDE_SSD1306',
  'VAR_DEFINE_WIDTH',
  'VAR_DEFINE_HEIGHT',
  'VAR_OLED_OBJ',
  'VAR_LED_PIN',
  'VAR_SENSOR_PIN',
  'VAR_THRESHOLD',
];
export const CORRECT_SETUP = ['PINMODE_LED', 'SERIAL_BEGIN', 'OLED_INIT'];
export const CORRECT_LOOP = [
  'READ_SENSOR', 'IF_DRY', 'LED_ON', 'OLED_SHOW_DRY',
  'ELSE_WET', 'LED_OFF', 'OLED_SHOW_WET', 'END_IF', 'DELAY_2000',
];

function emitVariables(variables: PlacedBlock[], threshold: number): string[] {
  const byType = new Map(SOIL_DRYNESS_PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      if (b.type === 'VAR_INCLUDE_WIRE') return '#include <Wire.h>';
      if (b.type === 'VAR_INCLUDE_GFX') return '#include <Adafruit_GFX.h>';
      if (b.type === 'VAR_INCLUDE_SSD1306') return '#include <Adafruit_SSD1306.h>';
      if (b.type === 'VAR_DEFINE_WIDTH') return '#define SCREEN_WIDTH 128';
      if (b.type === 'VAR_DEFINE_HEIGHT') return '#define SCREEN_HEIGHT 64';
      if (b.type === 'VAR_THRESHOLD') return `const int THRESHOLD  = ${threshold};`;
      const label = byType.get(b.type);
      if (!label) return '';
      if (b.type.startsWith('VAR_DEFINE_') || b.type.startsWith('VAR_INCLUDE_')) return label;
      return `${label};`;
    })
    .filter(Boolean);
}

function oledLines(message: string, indent: number): string[] {
  const pad = '  '.repeat(indent);
  return [
    `${pad}display.clearDisplay();`,
    `${pad}display.setTextSize(1);`,
    `${pad}display.println("${message}");`,
    `${pad}display.display();`,
  ];
}

export function blocksToCode(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  threshold: number,
  variableBlocks: PlacedBlock[] = [],
): string {
  const setupLines = setupBlocks.map((b) => {
    if (b.type === 'PINMODE_LED') return '  pinMode(LED_PIN, OUTPUT);';
    if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
    if (b.type === 'OLED_INIT') {
      return '  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);\n  display.clearDisplay();';
    }
    return '';
  }).filter(Boolean);

  let indent = 2;
  const loopLines: string[] = [];

  for (const b of loopBlocks) {
    const pad = '  '.repeat(indent);
    if (b.type === 'READ_SENSOR') {
      loopLines.push(`${pad}int moistureVal = analogRead(SENSOR_PIN);`);
      loopLines.push(`${pad}moistureVal = map(moistureVal, 0, 1023, 0, 100);`);
    } else if (b.type === 'IF_DRY') {
      loopLines.push(`${pad}if (moistureVal < THRESHOLD) {`);
      indent += 1;
    } else if (b.type === 'LED_ON') {
      loopLines.push(`${pad}digitalWrite(LED_PIN, HIGH);`);
    } else if (b.type === 'OLED_SHOW_DRY') {
      loopLines.push(...oledLines('Soil Dry!', indent));
    } else if (b.type === 'ELSE_WET') {
      indent = Math.max(2, indent - 1);
      loopLines.push(`${'  '.repeat(indent)}} else {`);
      indent += 1;
    } else if (b.type === 'LED_OFF') {
      loopLines.push(`${pad}digitalWrite(LED_PIN, LOW);`);
    } else if (b.type === 'OLED_SHOW_WET') {
      loopLines.push(...oledLines('Soil Wet', indent));
    } else if (b.type === 'END_IF') {
      indent = Math.max(2, indent - 1);
      loopLines.push(`${'  '.repeat(indent)}}`);
    } else if (b.type.startsWith('DELAY_')) {
      const ms = parseInt(b.type.replace('DELAY_', ''), 10);
      loopLines.push(`${pad}delay(${ms});`);
    }
  }

  const variableLines = emitVariables(variableBlocks, threshold);

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup() {
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop() {
${loopLines.length ? loopLines.join('\n') : ''}
}`;
}

export function validateBlocks(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  variableBlocks?: PlacedBlock[],
) {
  return validateSequence(
    setupBlocks,
    loopBlocks,
    CORRECT_SETUP,
    CORRECT_LOOP,
    variableBlocks,
    CORRECT_VARIABLES,
  );
}

export function getSimBehavior(loopBlocks: PlacedBlock[]): SimBehavior {
  const types = loopBlocks.map((b) => b.type);
  return {
    hasRead: types.includes('READ_SENSOR'),
    hasIfDry: types.includes('IF_DRY'),
    hasLedOn: types.includes('LED_ON'),
    hasOledDry: types.includes('OLED_SHOW_DRY'),
    hasOledOk: types.includes('OLED_SHOW_WET'),
    hasElseWet: types.includes('ELSE_WET'),
    hasLedOff: types.includes('LED_OFF'),
  };
}

export function isSimEffective(behavior: SimBehavior): boolean {
  return Boolean(
    behavior.hasRead
    && behavior.hasIfDry
    && behavior.hasLedOn
    && behavior.hasElseWet
    && behavior.hasLedOff,
  );
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: SOIL_DRYNESS_PALETTE,
  defaultThreshold: 40,
  themeAccent: '#ab47bc',
  loopZoneColor: '#ab47bc',
  thresholdPanel: {
    label: 'Dry Threshold',
    min: 10,
    max: 90,
    unit: '%',
    helpText: (v) => `Alert when moisture < ${v}%`,
  },
  previewSimSlider: { label: 'Simulated Moisture', min: 0, max: 100, lowLabel: 'Dry', highLabel: 'Wet', defaultValue: 30 },
  blocksToCode,
  validate: validateBlocks,
  getSimBehavior,
  isSimEffective,
  indentedBlockTypes: ['LED_ON', 'OLED_SHOW_DRY', 'LED_OFF', 'OLED_SHOW_WET'],
  successMessage: '✅ Correct! Soil dryness if/else program is complete.',
  hint: 'VARIABLES → READ_SENSOR → IF_DRY → LED_ON + OLED DRY → ELSE_WET → LED_OFF + OLED WET → END_IF → DELAY_2000',
  completedSolution: {
    variables: CORRECT_VARIABLES,
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    threshold: 40,
  },
  persistProgram: saveSoilProgram,
  clearProgram: clearSoilProgram,
  loadProgram: () => {
    const saved = loadSoilProgram();
    return saved;
  },
};
