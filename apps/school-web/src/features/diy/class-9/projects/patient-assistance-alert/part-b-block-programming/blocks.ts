import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview } from '@/features/diy/shared/block-programming/CircuitPreview';
import { validateSequence } from '@/features/diy/class-7/shared/blockHelpers';

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#38bdf8', icon: '📦' };
}

/** One palette block = one line of the Patient Assistance Alert sketch. */
const VARIABLE_LINES: { type: string; code: string; group: string }[] = [
  { type: 'VAR_INCLUDE_WIRE', code: '#include <Wire.h>', group: 'Library' },
  { type: 'VAR_INCLUDE_GFX', code: '#include <Adafruit_GFX.h>', group: 'Library' },
  { type: 'VAR_INCLUDE_SSD1306', code: '#include <Adafruit_SSD1306.h>', group: 'Library' },
  { type: 'VAR_SCREEN_W', code: '#define SCREEN_WIDTH 128', group: 'OLED' },
  { type: 'VAR_SCREEN_H', code: '#define SCREEN_HEIGHT 64', group: 'OLED' },
  {
    type: 'VAR_OLED_OBJ',
    code: 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);',
    group: 'OLED',
  },
  { type: 'VAR_TOUCH', code: 'const int TOUCH_SENSOR_PIN = 2;', group: 'Pin' },
  { type: 'VAR_LED', code: 'const int LED_PIN = 7;', group: 'Pin' },
  { type: 'VAR_BUZZER', code: 'const int BUZZER_PIN = 8;', group: 'Pin' },
  { type: 'VAR_SAFE_SIG', code: 'void showPatientSafe()', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_OPEN', code: '{', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_CLEAR', code: '  display.clearDisplay();', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_SIZE1', code: '  display.setTextSize(1);', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_CUR0', code: '  display.setCursor(0, 0);', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_TITLE', code: '  display.println("PATIENT ASSISTANCE");', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_SIZE2', code: '  display.setTextSize(2);', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_CUR22', code: '  display.setCursor(0, 22);', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_PATIENT', code: '  display.println("Patient");', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_CUR44', code: '  display.setCursor(0, 44);', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_WORD', code: '  display.println("Safe");', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_SHOW', code: '  display.display();', group: 'showPatientSafe' },
  { type: 'VAR_SAFE_CLOSE', code: '}', group: 'showPatientSafe' },
  { type: 'VAR_HELP_SIG', code: 'void showAssistanceRequired()', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_OPEN', code: '{', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_CLEAR', code: '  display.clearDisplay();', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_SIZE1', code: '  display.setTextSize(1);', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_CUR0', code: '  display.setCursor(0, 0);', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_TITLE', code: '  display.println("PATIENT ASSISTANCE");', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_SIZE2', code: '  display.setTextSize(2);', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_CUR20', code: '  display.setCursor(0, 20);', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_WORD', code: '  display.println("Assistance");', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_CUR43', code: '  display.setCursor(0, 43);', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_REQ', code: '  display.println("Required");', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_SHOW', code: '  display.display();', group: 'showAssistanceRequired' },
  { type: 'VAR_HELP_CLOSE', code: '}', group: 'showAssistanceRequired' },
];

type SketchLine = { type: string; code: string; group: string; color: string; icon: string };

const SETUP_LINES: SketchLine[] = [
  { type: 'SET_SERIAL', code: '  Serial.begin(9600);', group: 'Setup', color: '#38bdf8', icon: '📡' },
  { type: 'SET_TOUCH', code: '  pinMode(TOUCH_SENSOR_PIN, INPUT);', group: 'Setup', color: '#34d399', icon: '👆' },
  { type: 'SET_LED', code: '  pinMode(LED_PIN, OUTPUT);', group: 'Setup', color: '#fbbf24', icon: '💡' },
  { type: 'SET_BUZZER', code: '  pinMode(BUZZER_PIN, OUTPUT);', group: 'Setup', color: '#fbbf24', icon: '🔔' },
  { type: 'SET_LED_OFF', code: '  digitalWrite(LED_PIN, LOW);', group: 'Setup', color: '#94a3b8', icon: '💡' },
  { type: 'SET_BUZZ_OFF', code: '  digitalWrite(BUZZER_PIN, LOW);', group: 'Setup', color: '#94a3b8', icon: '🔔' },
  { type: 'SET_BEGIN_IF', code: '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C))', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_BEGIN_OPEN', code: '  {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE', code: '    while (true)', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE_OPEN', code: '    {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE_NOTE', code: '      // Stop if OLED is not detected', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE_CLOSE', code: '    }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_BEGIN_CLOSE', code: '  }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CLEAR', code: '  display.clearDisplay();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_SIZE', code: '  display.setTextSize(2);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CUR10', code: '  display.setCursor(10, 10);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_PATIENT', code: '  display.println("PATIENT");', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CUR15', code: '  display.setCursor(15, 35);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_ASSIST', code: '  display.println("ASSIST");', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_SHOW', code: '  display.display();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_DELAY', code: '  delay(2000);', group: 'Setup', color: '#80cbc4', icon: '⏱️' },
  { type: 'SET_SAFE', code: '  showPatientSafe();', group: 'Setup', color: '#22c55e', icon: '✅' },
];

const LOOP_LINES: SketchLine[] = [
  { type: 'LP_READ', code: '  int touchState = digitalRead(TOUCH_SENSOR_PIN);', group: 'Loop', color: '#34d399', icon: '👆' },
  { type: 'LP_HIGH_IF', code: '  if (touchState == HIGH)', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_HIGH_OPEN', code: '  {', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_HIGH_LED', code: '    digitalWrite(LED_PIN, HIGH);', group: 'Loop', color: '#ef4444', icon: '💡' },
  { type: 'LP_HIGH_BUZZ', code: '    digitalWrite(BUZZER_PIN, HIGH);', group: 'Loop', color: '#ef4444', icon: '🔔' },
  { type: 'LP_HIGH_SHOW', code: '    showAssistanceRequired();', group: 'Loop', color: '#ef4444', icon: '📺' },
  { type: 'LP_HIGH_SER', code: '    Serial.println("ASSISTANCE REQUIRED");', group: 'Loop', color: '#ef4444', icon: '📡' },
  { type: 'LP_HIGH_CLOSE', code: '  }', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_ELSE', code: '  else', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_ELSE_OPEN', code: '  {', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_LOW_LED', code: '    digitalWrite(LED_PIN, LOW);', group: 'Loop', color: '#22c55e', icon: '💡' },
  { type: 'LP_LOW_BUZZ', code: '    digitalWrite(BUZZER_PIN, LOW);', group: 'Loop', color: '#22c55e', icon: '🔔' },
  { type: 'LP_LOW_SHOW', code: '    showPatientSafe();', group: 'Loop', color: '#22c55e', icon: '📺' },
  { type: 'LP_LOW_SER', code: '    Serial.println("PATIENT SAFE");', group: 'Loop', color: '#22c55e', icon: '📡' },
  { type: 'LP_ELSE_CLOSE', code: '  }', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_DELAY', code: '  delay(100);', group: 'Loop', color: '#94a3b8', icon: '⏱️' },
];

function sketchBlock(line: SketchLine) {
  return { type: line.type, label: line.code.trim(), sub: line.group, color: line.color, icon: line.icon };
}

export const PATIENT_ASSISTANCE_PALETTE: BlockPaletteConfig = {
  variables: VARIABLE_LINES.map((line) => varBlock(line.type, line.code.trim(), line.group)),
  setup: SETUP_LINES.map(sketchBlock),
  loop: LOOP_LINES.map(sketchBlock),
};

export const PATIENT_ASSISTANCE_CORRECT_VARIABLES = VARIABLE_LINES.map((line) => line.type);
export const PATIENT_ASSISTANCE_CORRECT_SETUP = SETUP_LINES.map((line) => line.type);
export const PATIENT_ASSISTANCE_CORRECT_LOOP = LOOP_LINES.map((line) => line.type);

const VARIABLE_CODE = new Map(VARIABLE_LINES.map((line) => [line.type, line.code]));
const SETUP_CODE = new Map(SETUP_LINES.map((line) => [line.type, line.code]));
const LOOP_CODE = new Map(LOOP_LINES.map((line) => [line.type, line.code]));

export const PATIENT_ASSISTANCE_STORAGE_KEY = 'class9-blocks-class9health';

export function buildPatientAssistanceBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: PATIENT_ASSISTANCE_PALETTE,
    themeAccent: '#14b8a6',
    loopZoneColor: '#14b8a6',
    successMessage: options.successMessage,
    directCodeWrite: true,
    hint: 'Add one line at a time — each block writes a single line of code',
    PreviewComponent: createCircuitPreview('visitor-lcd'),
    thresholdPanel: null,
    blocksToCode: (setupBlocks, loopBlocks, _threshold, variableBlocks = []) => {
      const vars = variableBlocks.map((block) => VARIABLE_CODE.get(block.type) ?? '').filter(Boolean);
      const setup = setupBlocks.map((block) => SETUP_CODE.get(block.type) ?? '').filter(Boolean);
      const loop = loopBlocks.map((block) => LOOP_CODE.get(block.type) ?? '').filter(Boolean);
      return [...vars, '', 'void setup()', '{', ...setup, '}', '', 'void loop()', '{', ...loop, '}'].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks) =>
      validateSequence(
        setupBlocks,
        loopBlocks,
        PATIENT_ASSISTANCE_CORRECT_SETUP,
        PATIENT_ASSISTANCE_CORRECT_LOOP,
        variableBlocks,
        PATIENT_ASSISTANCE_CORRECT_VARIABLES,
      ),
    completedSolution: {
      variables: PATIENT_ASSISTANCE_CORRECT_VARIABLES,
      setup: PATIENT_ASSISTANCE_CORRECT_SETUP,
      loop: PATIENT_ASSISTANCE_CORRECT_LOOP,
      threshold: 0,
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
        const knownVariables = new Set(PATIENT_ASSISTANCE_CORRECT_VARIABLES);
        const knownSetup = new Set(PATIENT_ASSISTANCE_CORRECT_SETUP);
        const knownLoop = new Set(PATIENT_ASSISTANCE_CORRECT_LOOP);
        return {
          loopBlocks: parsed.loopBlocks.filter((block) => knownLoop.has(block.type)),
          threshold: parsed.threshold ?? 0,
          variableBlocks: Array.isArray(parsed.variableBlocks)
            ? parsed.variableBlocks.filter((block) => knownVariables.has(block.type))
            : [],
          setupBlocks: Array.isArray(parsed.setupBlocks)
            ? parsed.setupBlocks.filter((block) => knownSetup.has(block.type))
            : [],
        };
      } catch {
        return null;
      }
    },
  };
}
