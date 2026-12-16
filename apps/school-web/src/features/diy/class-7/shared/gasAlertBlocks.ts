import type { BlockPaletteConfig, BlockProgrammingConfig, PlacedBlock } from '../../shared/block-programming/types';
import { createCircuitPreview } from '../../shared/block-programming/CircuitPreview';
import { basicAlertBehavior, isBasicAlertEffective, loopTypes } from '../../shared/block-programming/simBehaviorHelpers';
import { TIMING_BLOCKS, emitDelay, validateSequence } from './blockHelpers';

export function createGasAlertBlockConfig(options: {
  projectTitle: string;
  sensorName: string;
  themeAccent: string;
  ledPin: number;
  buzzerPin: number;
}): BlockProgrammingConfig {
  const { sensorName, themeAccent, ledPin, buzzerPin } = options;

  const palette: BlockPaletteConfig = {
    setup: [
      { type: 'PINMODE_LED', label: `pinMode(${ledPin}, OUTPUT)`, sub: 'Alert LED', color: '#ef4444', icon: '🔴' },
      { type: 'PINMODE_BUZZER', label: `pinMode(${buzzerPin}, OUTPUT)`, sub: 'Buzzer pin', color: '#fbbf24', icon: '🔔' },
      { type: 'SERIAL_BEGIN', label: 'Serial.begin(9600)', sub: 'Enable serial log', color: '#38bdf8', icon: '📡' },
    ],
    loop: [
      { type: 'READ_SENSOR', label: `Read ${sensorName}`, sub: 'analogRead(A0) → gasVal', color: '#22c55e', icon: '📡' },
      { type: 'IF_DETECTED', label: 'If Gas Detected', sub: 'gasVal > threshold', color: '#f97316', icon: '⚠️' },
      { type: 'LED_ON', label: 'LED ON', sub: `digitalWrite(${ledPin}, HIGH)`, color: '#ef4444', icon: '🔴' },
      { type: 'BUZZER_ON', label: 'Buzzer ON', sub: `digitalWrite(${buzzerPin}, HIGH)`, color: '#fbbf24', icon: '🔔' },
      { type: 'END_IF', label: 'End If', sub: '} close if block', color: '#64748b', icon: '⬛' },
      { type: 'LED_OFF', label: 'LED OFF', sub: `digitalWrite(${ledPin}, LOW)`, color: '#475569', icon: '⚫' },
      { type: 'BUZZER_OFF', label: 'Buzzer OFF', sub: `digitalWrite(${buzzerPin}, LOW)`, color: '#475569', icon: '🔕' },
      ...TIMING_BLOCKS,
    ],
  };

  const CORRECT_SETUP = ['PINMODE_LED', 'PINMODE_BUZZER', 'SERIAL_BEGIN'];
  const CORRECT_LOOP = ['READ_SENSOR', 'IF_DETECTED', 'LED_ON', 'BUZZER_ON', 'END_IF', 'LED_OFF', 'BUZZER_OFF', 'DELAY_500'];

  function blocksToCode(setupBlocks: PlacedBlock[], loopBlocks: PlacedBlock[], threshold: number): string {
    const setupLines = setupBlocks.map((b) => {
      if (b.type === 'PINMODE_LED') return `  pinMode(${ledPin}, OUTPUT);`;
      if (b.type === 'PINMODE_BUZZER') return `  pinMode(${buzzerPin}, OUTPUT);`;
      if (b.type === 'SERIAL_BEGIN') return '  Serial.begin(9600);';
      return '';
    }).filter(Boolean);

    let indent = 1;
    const loopLines = loopBlocks.map((b) => {
      const pad = '  '.repeat(indent);
      if (b.type === 'READ_SENSOR') return `${pad}int gasVal = analogRead(A0);`;
      if (b.type === 'IF_DETECTED') { indent++; return `${pad}if (gasVal > ${threshold}) {`; }
      if (b.type === 'LED_ON') return `${pad}  digitalWrite(${ledPin}, HIGH);`;
      if (b.type === 'BUZZER_ON') return `${pad}  digitalWrite(${buzzerPin}, HIGH);`;
      if (b.type === 'END_IF') { indent = Math.max(1, indent - 1); return `${pad}}`; }
      if (b.type === 'LED_OFF') return `${pad}digitalWrite(${ledPin}, LOW);`;
      if (b.type === 'BUZZER_OFF') return `${pad}digitalWrite(${buzzerPin}, LOW);`;
      return emitDelay(b.type, pad) ?? '';
    }).filter(Boolean);

    return `const int LED_PIN    = ${ledPin};
const int BUZZER_PIN = ${buzzerPin};
const int SENSOR_PIN = A0;
const int THRESHOLD  = ${threshold};

void setup() {
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop() {
${loopLines.length ? loopLines.join('\n') : ''}
}`;
  }

  return {
    palette,
    defaultThreshold: 400,
    themeAccent,
    loopZoneColor: themeAccent,
    PreviewComponent: createCircuitPreview('gas-alert', { ledPin: `D${ledPin}`, buzzerPin: `D${buzzerPin}` }),
    thresholdPanel: {
      label: 'Alert Threshold',
      min: 100,
      max: 900,
      helpText: (v) => `Alert when sensor value > ${v}`,
    },
    previewSimSlider: { label: 'Sensor A0', min: 0, max: 1023, lowLabel: 'Safe', highLabel: 'Detected', defaultValue: 650 },
    getSimBehavior: (blocks) => basicAlertBehavior(loopTypes(blocks), {
      read: 'READ_SENSOR',
      condition: 'IF_DETECTED',
      needsBuzzer: true,
    }),
    isSimEffective: (b) => isBasicAlertEffective(b, { needsBuzzer: true }),
    blocksToCode,
    validate: (s: PlacedBlock[], l: PlacedBlock[]) => validateSequence(s, l, CORRECT_SETUP, CORRECT_LOOP),
    successMessage: `✅ Correct! ${sensorName} alert program is complete.`,
    hint: 'READ_SENSOR → IF_DETECTED → LED_ON + BUZZER_ON → END_IF → LED_OFF + BUZZER_OFF → DELAY_500',
  };
}
