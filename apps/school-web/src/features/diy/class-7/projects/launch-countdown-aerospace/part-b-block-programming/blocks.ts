import type { BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { validateSequence } from '../../../shared/blockHelpers';
import { clearLaunchProgram, loadLaunchProgram, saveLaunchProgram } from '../programStorage';

/** Pins match the Aircraft Launch Countdown coding section. */
const LED_PIN = 4;
const BUZZER_PIN = 5;
const SERVO_PIN = 9;
const CLK_PIN = 2;
const DIO_PIN = 3;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#f59e0b', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_TM1637', '#include <TM1637Display.h>', 'TM1637 display library'),
    varBlock('VAR_INCLUDE_SERVO', '#include <Servo.h>', 'Servo library'),
    varBlock('VAR_DEFINE_CLK', `#define CLK ${CLK_PIN}`, 'TM1637 clock pin'),
    varBlock('VAR_DEFINE_DIO', `#define DIO ${DIO_PIN}`, 'TM1637 data pin'),
    varBlock('VAR_DISPLAY', 'TM1637Display display(CLK, DIO)', 'Create display object'),
    varBlock('VAR_SERVO_OBJ', 'Servo launchServo', 'Create servo object'),
    varBlock('VAR_LED_PIN', `const int ledPin = ${LED_PIN}`, 'Launch LED on D4'),
    varBlock('VAR_BUZZER_PIN', `const int buzzerPin = ${BUZZER_PIN}`, 'Buzzer on D5'),
    varBlock('VAR_SERVO_PIN', `const int servoPin = ${SERVO_PIN}`, 'Servo on D9'),
  ],
  setup: [
    { type: 'PINMODE_LED', label: 'pinMode(ledPin, OUTPUT)', sub: 'Launch LED pin', color: '#ef4444', icon: '🔴' },
    { type: 'PINMODE_BUZZER', label: 'pinMode(buzzerPin, OUTPUT)', sub: 'Buzzer pin + init LOW', color: '#fbbf24', icon: '🔔' },
    { type: 'SERVO_ATTACH', label: 'launchServo.attach(servoPin)', sub: 'Attach servo · write(0)', color: '#69f0ae', icon: '⚙️' },
    { type: 'TM1637_INIT', label: 'TM1637 Display Init', sub: 'setBrightness(7) · clear()', color: '#3b82f6', icon: '🔢' },
  ],
  loop: [
    { type: 'COUNTDOWN_LOOP', label: 'Countdown 9 → 0', sub: 'showNumberDec + delay(5000)', color: '#3b82f6', icon: '⏱' },
    { type: 'LED_ON', label: 'LED ON', sub: 'digitalWrite(ledPin, HIGH)', color: '#ef4444', icon: '🔴' },
    { type: 'BUZZER_ON', label: 'Buzzer ON', sub: 'digitalWrite(buzzerPin, HIGH)', color: '#fbbf24', icon: '🔔' },
    { type: 'SERVO_SWEEP', label: 'Servo Sweep 0→90°', sub: 'delay(15) each step', color: '#69f0ae', icon: '🚀' },
    { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: 'digitalWrite(buzzerPin, LOW)', color: '#475569', icon: '🔕' },
    { type: 'SHOW_ZERO', label: 'Show 0 on Display', sub: 'display.showNumberDec(0)', color: '#3b82f6', icon: '0️⃣' },
    { type: 'HOLD_FOREVER', label: 'Hold at Launch', sub: 'while(true) { }', color: '#64748b', icon: '⏸' },
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_TM1637',
  'VAR_INCLUDE_SERVO',
  'VAR_DEFINE_CLK',
  'VAR_DEFINE_DIO',
  'VAR_DISPLAY',
  'VAR_SERVO_OBJ',
  'VAR_LED_PIN',
  'VAR_BUZZER_PIN',
  'VAR_SERVO_PIN',
];

const CORRECT_SETUP = ['PINMODE_LED', 'PINMODE_BUZZER', 'SERVO_ATTACH', 'TM1637_INIT'];
const CORRECT_LOOP = ['COUNTDOWN_LOOP', 'LED_ON', 'BUZZER_ON', 'SERVO_SWEEP', 'BUZZER_OFF', 'SHOW_ZERO', 'HOLD_FOREVER'];

const NO_SEMICOLON = new Set([
  'VAR_INCLUDE_TM1637',
  'VAR_INCLUDE_SERVO',
  'VAR_DEFINE_CLK',
  'VAR_DEFINE_DIO',
]);

function emitVariables(variables: PlacedBlock[]): string[] {
  const byType = new Map(PALETTE.variables?.map((b) => [b.type, b.label]) ?? []);
  return variables
    .map((b) => {
      const label = byType.get(b.type);
      if (!label) return '';
      if (NO_SEMICOLON.has(b.type)) return label;
      return `${label};`;
    })
    .filter(Boolean);
}

export function blocksToCode(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  _threshold: number,
  variableBlocks: PlacedBlock[] = [],
): string {
  const setupLines: string[] = [];
  for (const b of setupBlocks) {
    if (b.type === 'PINMODE_LED') setupLines.push('  pinMode(ledPin, OUTPUT);');
    if (b.type === 'PINMODE_BUZZER') {
      setupLines.push('  pinMode(buzzerPin, OUTPUT);');
      setupLines.push('');
      setupLines.push('  digitalWrite(ledPin, LOW);');
      setupLines.push('  digitalWrite(buzzerPin, LOW);');
    }
    if (b.type === 'SERVO_ATTACH') {
      setupLines.push('');
      setupLines.push('  launchServo.attach(servoPin);');
      setupLines.push('  launchServo.write(0);');
    }
    if (b.type === 'TM1637_INIT') {
      setupLines.push('');
      setupLines.push('  display.setBrightness(7);');
      setupLines.push('  display.clear();');
    }
  }

  const loopLines = loopBlocks
    .map((b) => {
      if (b.type === 'COUNTDOWN_LOOP') {
        return [
          '  for (int count = 9; count >= 0; count--)',
          '  {',
          '    display.showNumberDec(count);',
          '    delay(5000);',
          '  }',
        ].join('\n');
      }
      if (b.type === 'LED_ON') return '  digitalWrite(ledPin, HIGH);';
      if (b.type === 'BUZZER_ON') return '  digitalWrite(buzzerPin, HIGH);';
      if (b.type === 'SERVO_SWEEP') {
        return [
          '  for (int angle = 0; angle <= 90; angle++)',
          '  {',
          '    launchServo.write(angle);',
          '    delay(15);',
          '  }',
        ].join('\n');
      }
      if (b.type === 'BUZZER_OFF') return '  digitalWrite(buzzerPin, LOW);';
      if (b.type === 'SHOW_ZERO') return '  display.showNumberDec(0);';
      if (b.type === 'HOLD_FOREVER') {
        return ['  while (true)', '  {', '  }'].join('\n');
      }
      return '';
    })
    .filter(Boolean);

  const variableLines = emitVariables(variableBlocks);

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup()
{
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop()
{
${loopLines.length ? loopLines.join('\n\n') : ''}
}`;
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: PALETTE,
  themeAccent: '#3b82f6',
  loopZoneColor: '#3b82f6',
  PreviewComponent: createCircuitPreview('launch-countdown'),
  thresholdPanel: null,
  previewSimSlider: { label: 'Countdown', min: 0, max: 100, lowLabel: '9', highLabel: '0', defaultValue: 50 },
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    return {
      hasRead: types.includes('COUNTDOWN_LOOP'),
      hasIfDry: types.includes('SERVO_SWEEP'),
      hasLedOn: types.includes('LED_ON'),
      hasLedOff: false,
      hasBuzzerOn: types.includes('BUZZER_ON'),
    };
  },
  isSimEffective: (b) => Boolean(b.hasRead && b.hasIfDry && b.hasLedOn && b.hasBuzzerOn),
  blocksToCode,
  validate: (s, l, v) => validateSequence(s, l, CORRECT_SETUP, CORRECT_LOOP, v, CORRECT_VARIABLES),
  successMessage: '✅ Correct! Your launch countdown program matches the reference code.',
  hint: 'VARIABLES → LED + Buzzer + Servo + TM1637 → COUNTDOWN 9→0 → LED + BUZZER → SERVO SWEEP → BUZZER OFF → SHOW 0 → HOLD',
  completedSolution: {
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
    variables: CORRECT_VARIABLES,
  },
  persistProgram: saveLaunchProgram,
  clearProgram: clearLaunchProgram,
  loadProgram: () => {
    const saved = loadLaunchProgram();
    return saved;
  },
};
