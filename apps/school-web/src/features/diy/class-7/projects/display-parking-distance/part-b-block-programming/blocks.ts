import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { emitDelay, validateSequence } from '../../../shared/blockHelpers';
import { clearParkingDistanceProgram, loadParkingDistanceProgram, saveParkingDistanceProgram } from '../programStorage';

/**
 * Display Parking Distance — Variables / Setup / Loop match the curriculum sketch.
 */
function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('VAR_INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'GFX library'),
    varBlock('VAR_INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'OLED library'),
    varBlock('VAR_DEFINE_TRIG', '#define TRIG_PIN 9', 'Ultrasonic Trig'),
    varBlock('VAR_DEFINE_ECHO', '#define ECHO_PIN 10', 'Ultrasonic Echo'),
    varBlock('VAR_DEFINE_RED', '#define RED_LED_PIN 3', 'Danger LED'),
    varBlock('VAR_DEFINE_GREEN', '#define GREEN_LED_PIN 4', 'Safe LED'),
    varBlock('VAR_DEFINE_BLUE', '#define BLUE_LED_PIN 5', 'Caution LED'),
    varBlock('VAR_DEFINE_BUZZER', '#define BUZZER_PIN 6', 'Buzzer'),
    varBlock('VAR_DEFINE_WIDTH', '#define SCREEN_WIDTH 128', 'OLED width'),
    varBlock('VAR_DEFINE_HEIGHT', '#define SCREEN_HEIGHT 64', 'OLED height'),
    varBlock(
      'VAR_OLED_OBJ',
      'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1)',
      'OLED object',
    ),
  ],
  setup: [
    { type: 'PINMODE_TRIG', label: 'pinMode(TRIG_PIN, OUTPUT)', sub: 'Trig on D9', color: '#ab47bc', icon: '📡' },
    { type: 'PINMODE_ECHO', label: 'pinMode(ECHO_PIN, INPUT)', sub: 'Echo on D10', color: '#1e88e5', icon: '📥' },
    { type: 'PINMODE_RED', label: 'pinMode(RED_LED_PIN, OUTPUT)', sub: 'Red LED D3', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_GREEN', label: 'pinMode(GREEN_LED_PIN, OUTPUT)', sub: 'Green LED D4', color: '#22c55e', icon: '🟢' },
    { type: 'PINMODE_BLUE', label: 'pinMode(BLUE_LED_PIN, OUTPUT)', sub: 'Blue LED D5', color: '#3b82f6', icon: '🔵' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(BUZZER_PIN, OUTPUT)', sub: 'Buzzer D6', color: '#fbbf24', icon: '🔔' },
    { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Serial monitor', color: '#38bdf8', icon: '📟' },
    { type: 'OLED_INIT', label: 'OLED Display Init', sub: 'begin + splash clear', color: '#38bdf8', icon: '📺' },
  ],
  loop: [
    { type: 'READ_DISTANCE', label: 'Read Distance', sub: 'TRIG → duration → distance cm', color: '#1e88e5', icon: '📏' },
    { type: 'SERIAL_PRINT', label: 'Print Distance', sub: 'Serial.print Distance cm', color: '#38bdf8', icon: '📟' },
    { type: 'OLED_SHOW_DISTANCE', label: 'OLED Show Distance', sub: 'display distance in cm', color: '#38bdf8', icon: '📺' },
    { type: 'IF_DANGER', label: 'If Very Close', sub: 'distance <= 10', color: '#ef4444', icon: '🛑' },
    { type: 'RED_ON', label: 'Red LED ON', sub: 'RED HIGH · GREEN/BLUE LOW', color: '#ef4444', icon: '🔴' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(BUZZER_PIN, HIGH)', color: '#fbbf24', icon: '🔔' },
    { type: 'ELSE_IF_CAUTION', label: 'Else If Getting Close', sub: '} else if (distance < 20) {', color: '#3b82f6', icon: '🔵' },
    { type: 'BLUE_ON', label: 'Blue LED ON', sub: 'BLUE HIGH · RED/GREEN LOW · buzzer off', color: '#3b82f6', icon: '🔵' },
    { type: 'ELSE_SAFE', label: 'Else — Safe Distance', sub: '} else {', color: '#22c55e', icon: '🟢' },
    { type: 'GREEN_ON', label: 'Green LED ON', sub: 'GREEN HIGH · RED/BLUE LOW', color: '#22c55e', icon: '🟢' },
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(BUZZER_PIN, LOW)', color: '#475569', icon: '🔕' },
    { type: 'END_IF', label: 'End If', sub: '} close if block', color: '#64748b', icon: '⬛' },
    { type: 'DELAY_500', label: 'Wait 500 ms', sub: 'delay(500)', color: '#38bdf8', icon: '⏱' },
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_WIRE',
  'VAR_INCLUDE_GFX',
  'VAR_INCLUDE_SSD1306',
  'VAR_DEFINE_TRIG',
  'VAR_DEFINE_ECHO',
  'VAR_DEFINE_RED',
  'VAR_DEFINE_GREEN',
  'VAR_DEFINE_BLUE',
  'VAR_DEFINE_BUZZER',
  'VAR_DEFINE_WIDTH',
  'VAR_DEFINE_HEIGHT',
  'VAR_OLED_OBJ',
];

const CORRECT_SETUP = [
  'PINMODE_TRIG',
  'PINMODE_ECHO',
  'PINMODE_RED',
  'PINMODE_GREEN',
  'PINMODE_BLUE',
  'PINMODE_BUZZER',
  'SERIAL_BEGIN',
  'OLED_INIT',
];

/** Caution branch buzzer-off is inside Blue LED ON. Safe branch still uses Buzzer OFF. */
const CORRECT_LOOP = [
  'READ_DISTANCE',
  'SERIAL_PRINT',
  'OLED_SHOW_DISTANCE',
  'IF_DANGER',
  'RED_ON',
  'BUZZER_ON',
  'ELSE_IF_CAUTION',
  'BLUE_ON',
  'ELSE_SAFE',
  'GREEN_ON',
  'BUZZER_OFF',
  'END_IF',
  'DELAY_500',
];

const VAR_CODE: Record<string, string> = {
  VAR_INCLUDE_WIRE: '#include <Wire.h>',
  VAR_INCLUDE_GFX: '#include <Adafruit_GFX.h>',
  VAR_INCLUDE_SSD1306: '#include <Adafruit_SSD1306.h>',
  VAR_DEFINE_TRIG: '#define TRIG_PIN 9',
  VAR_DEFINE_ECHO: '#define ECHO_PIN 10',
  VAR_DEFINE_RED: '#define RED_LED_PIN 3',
  VAR_DEFINE_GREEN: '#define GREEN_LED_PIN 4',
  VAR_DEFINE_BLUE: '#define BLUE_LED_PIN 5',
  VAR_DEFINE_BUZZER: '#define BUZZER_PIN 6',
  VAR_DEFINE_WIDTH: '#define SCREEN_WIDTH 128',
  VAR_DEFINE_HEIGHT: '#define SCREEN_HEIGHT 64',
  VAR_OLED_OBJ: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);',
};

function emitVariables(variables: PlacedBlock[]): string[] {
  return variables.map((b) => VAR_CODE[b.type] ?? '').filter(Boolean);
}

export function blocksToCode(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  threshold: number,
  variables: PlacedBlock[] = [],
): string {
  const danger = threshold;
  // Curriculum: danger 10 cm → caution band under 20 cm
  const caution = danger * 2;

  const setupLines = setupBlocks
    .map((b) => {
      if (b.type === 'PINMODE_TRIG') return '  pinMode(TRIG_PIN, OUTPUT);';
      if (b.type === 'PINMODE_ECHO') return '  pinMode(ECHO_PIN, INPUT);';
      if (b.type === 'PINMODE_RED') return '  pinMode(RED_LED_PIN, OUTPUT);';
      if (b.type === 'PINMODE_GREEN') return '  pinMode(GREEN_LED_PIN, OUTPUT);';
      if (b.type === 'PINMODE_BLUE') return '  pinMode(BLUE_LED_PIN, OUTPUT);';
      if (b.type === 'PINMODE_BUZZER') return '  pinMode(BUZZER_PIN, OUTPUT);';
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      if (b.type === 'OLED_INIT') {
        return [
          '  if (!display.begin(SSD1306_I2C_ADDRESS, 0x3C)) {',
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

  let indent = 1;
  const loopLines = loopBlocks
    .map((b) => {
      const pad = '  '.repeat(indent);
      if (b.type === 'READ_DISTANCE') {
        return [
          `${pad}long duration, distance;`,
          `${pad}digitalWrite(TRIG_PIN, LOW);`,
          `${pad}delayMicroseconds(2);`,
          `${pad}digitalWrite(TRIG_PIN, HIGH);`,
          `${pad}delayMicroseconds(10);`,
          `${pad}digitalWrite(TRIG_PIN, LOW);`,
          `${pad}duration = pulseIn(ECHO_PIN, HIGH);`,
          `${pad}distance = (duration / 2) / 29.1;`,
        ].join('\n');
      }
      if (b.type === 'SERIAL_PRINT') {
        return [
          `${pad}Serial.print("Distance: ");`,
          `${pad}Serial.print(distance);`,
          `${pad}Serial.println(" cm");`,
        ].join('\n');
      }
      if (b.type === 'OLED_SHOW_DISTANCE') {
        return [
          `${pad}display.clearDisplay();`,
          `${pad}display.setTextSize(2);`,
          `${pad}display.setTextColor(SSD1306_WHITE);`,
          `${pad}display.setCursor(0, 10);`,
          `${pad}display.print(distance);`,
          `${pad}display.println(" cm");`,
          `${pad}display.display();`,
        ].join('\n');
      }
      if (b.type === 'IF_DANGER') {
        const line = `${pad}if (distance <= ${danger}) {`;
        indent += 1;
        return line;
      }
      if (b.type === 'ELSE_IF_CAUTION') {
        indent = Math.max(1, indent - 1);
        const line = `${'  '.repeat(indent)}} else if (distance < ${caution}) {`;
        indent += 1;
        return line;
      }
      if (b.type === 'ELSE_SAFE') {
        indent = Math.max(1, indent - 1);
        const line = `${'  '.repeat(indent)}} else {`;
        indent += 1;
        return line;
      }
      if (b.type === 'END_IF') {
        indent = Math.max(1, indent - 1);
        return `${'  '.repeat(indent)}}`;
      }
      if (b.type === 'RED_ON') {
        return [
          `${pad}digitalWrite(RED_LED_PIN, HIGH);`,
          `${pad}digitalWrite(GREEN_LED_PIN, LOW);`,
          `${pad}digitalWrite(BLUE_LED_PIN, LOW);`,
        ].join('\n');
      }
      if (b.type === 'BLUE_ON') {
        return [
          `${pad}digitalWrite(RED_LED_PIN, LOW);`,
          `${pad}digitalWrite(GREEN_LED_PIN, LOW);`,
          `${pad}digitalWrite(BLUE_LED_PIN, HIGH);`,
          `${pad}digitalWrite(BUZZER_PIN, LOW);`,
        ].join('\n');
      }
      if (b.type === 'GREEN_ON') {
        return [
          `${pad}digitalWrite(RED_LED_PIN, LOW);`,
          `${pad}digitalWrite(BLUE_LED_PIN, LOW);`,
          `${pad}digitalWrite(GREEN_LED_PIN, HIGH);`,
        ].join('\n');
      }
      if (b.type === 'BUZZER_ON') return `${pad}digitalWrite(BUZZER_PIN, HIGH);`;
      if (b.type === 'BUZZER_OFF') return `${pad}digitalWrite(BUZZER_PIN, LOW);`;
      return emitDelay(b.type, pad) ?? '';
    })
    .filter(Boolean);

  const variableLines = emitVariables(variables);

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup() {
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop() {
${loopLines.length ? loopLines.join('\n') : ''}
}`;
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: PALETTE,
  defaultThreshold: 10,
  themeAccent: '#f97316',
  loopZoneColor: '#f97316',
  PreviewComponent: createCircuitPreview('distance-alert', { ledPin: 'D3', buzzerPin: 'D6' }),
  thresholdPanel: {
    label: 'Danger Distance',
    min: 5,
    max: 40,
    unit: ' cm',
    helpText: (v) => `Red LED + buzzer when distance ≤ ${v} cm · blue under ${v * 2} cm`,
  },
  previewSimSlider: {
    label: 'Distance',
    min: 2,
    max: 100,
    lowLabel: 'Close',
    highLabel: 'Far',
    defaultValue: 8,
  },
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    return {
      hasRead: types.includes('READ_DISTANCE'),
      hasIfDry: types.includes('IF_DANGER'),
      hasLedOn: types.includes('RED_ON'),
      hasLedOff: types.includes('GREEN_ON'),
      hasBuzzerOn: types.includes('BUZZER_ON'),
      hasBuzzerOff: types.includes('BUZZER_OFF'),
      hasOledOk: types.includes('OLED_SHOW_DISTANCE'),
    };
  },
  isSimEffective: (b) => Boolean(b.hasRead && b.hasIfDry && b.hasLedOn && b.hasLedOff),
  blocksToCode,
  validate: (s, l, v) => validateSequence(s, l, CORRECT_SETUP, CORRECT_LOOP, v, CORRECT_VARIABLES),
  successMessage: '✅ Correct! Your parking distance program is complete.',
  hint: 'Loop order: Read Distance → Print Distance → OLED Show Distance → If Very Close → Red LED ON → Buzzer ON → Else If Getting Close → Blue LED ON → Else — Safe Distance → Green LED ON → Buzzer OFF → End If → Wait 500 ms',
  completedSolution: {
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    variables: CORRECT_VARIABLES,
    threshold: 10,
  },
  indentedBlockTypes: ['RED_ON', 'BUZZER_ON', 'BLUE_ON', 'GREEN_ON', 'BUZZER_OFF'],
  persistProgram: saveParkingDistanceProgram,
  clearProgram: clearParkingDistanceProgram,
  loadProgram: () => {
    const saved = loadParkingDistanceProgram();
    return saved;
  },
};
