import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview } from '@/features/diy/shared/block-programming/CircuitPreview';
import { validateSequence } from '@/features/diy/class-7/shared/blockHelpers';

export const SPACE_STORAGE_KEY = 'class9-blocks-class9aerospace';

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#38bdf8', icon: '📦' };
}

type SketchLine = { type: string; code: string; group: string; color: string; icon: string };

function row(type: string, code: string, group: string, color: string, icon: string): SketchLine {
  return { type, code, group, color, icon };
}

const VARIABLE_LINES: SketchLine[] = [
  row('VAR_INCLUDE_WIRE', '#include <Wire.h>', 'Library', '#38bdf8', '📦'),
  row('VAR_INCLUDE_GFX', '#include <Adafruit_GFX.h>', 'Library', '#38bdf8', '📦'),
  row('VAR_INCLUDE_SSD1306', '#include <Adafruit_SSD1306.h>', 'Library', '#38bdf8', '📦'),
  row('VAR_SCREEN_W', '#define SCREEN_WIDTH 128', 'OLED', '#80cbc4', '📺'),
  row('VAR_SCREEN_H', '#define SCREEN_HEIGHT 64', 'OLED', '#80cbc4', '📺'),
  row('VAR_OLED_OBJ', 'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);', 'OLED', '#80cbc4', '📺'),
  row('VAR_TRIG', 'const int TRIG_PIN = 9;', 'Pin', '#a78bfa', '📡'),
  row('VAR_ECHO', 'const int ECHO_PIN = 10;', 'Pin', '#a78bfa', '📡'),
  row('VAR_LED', 'const int LED_PIN = 7;', 'Pin', '#fbbf24', '💡'),
  row('VAR_BUZZER', 'const int BUZZER_PIN = 6;', 'Pin', '#fbbf24', '💡'),
  row('VAR_SAFE', 'const int SAFE_DISTANCE = 20;', 'Pin', '#22c55e', '📏'),
  row('VAR_COLLISION', 'const int COLLISION_DISTANCE = 10;', 'Pin', '#ef4444', '📏'),
  row('VAR_GD_SIG', 'int getDistance()', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_OPEN', '{', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_DUR', '  unsigned long duration;', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_LOW', '  digitalWrite(TRIG_PIN, LOW);', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_WAIT2', '  delayMicroseconds(2);', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_HIGH', '  digitalWrite(TRIG_PIN, HIGH);', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_WAIT10', '  delayMicroseconds(10);', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_LOW2', '  digitalWrite(TRIG_PIN, LOW);', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_PULSE', '  duration = pulseIn(ECHO_PIN, HIGH, 30000);', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_IF', '  if (duration == 0)', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_IF_OPEN', '  {', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_RET_ERR', '    return -1;', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_IF_CLOSE', '  }', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_CALC', '  int distance = duration * 0.034 / 2;', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_RET', '  return distance;', 'getDistance', '#22c55e', '📏'),
  row('VAR_GD_CLOSE', '}', 'getDistance', '#22c55e', '📏'),
  row('VAR_SAFE_SIG', 'void showSafe(int distance)', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_OPEN', '{', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_CLEAR', '  display.clearDisplay();', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_COLOR', '  display.setTextColor(SSD1306_WHITE);', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_SIZE', '  display.setTextSize(1);', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_CUR0', '  display.setCursor(0, 0);', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_TITLE', '  display.println("SPACE MONITOR");', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_CUR18', '  display.setCursor(0, 18);', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_DIST_LBL', '  display.print("Distance: ");', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_DIST', '  display.print(distance);', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_CM', '  display.println(" cm");', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_CUR40', '  display.setCursor(0, 40);', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_WORD', '  display.println("Status: SAFE");', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_SHOW', '  display.display();', 'showSafe', '#22c55e', '✅'),
  row('VAR_SAFE_CLOSE', '}', 'showSafe', '#22c55e', '✅'),
  row('VAR_WARN_SIG', 'void showWarning(int distance)', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_OPEN', '{', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_CLEAR', '  display.clearDisplay();', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_COLOR', '  display.setTextColor(SSD1306_WHITE);', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_SIZE', '  display.setTextSize(1);', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_CUR0', '  display.setCursor(0, 0);', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_TITLE', '  display.println("SPACE MONITOR");', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_CUR18', '  display.setCursor(0, 18);', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_DIST_LBL', '  display.print("Distance: ");', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_DIST', '  display.print(distance);', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_CM', '  display.println(" cm");', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_CUR40', '  display.setCursor(0, 40);', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_WORD', '  display.println("Status: WARNING");', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_SHOW', '  display.display();', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_WARN_CLOSE', '}', 'showWarning', '#f59e0b', '⚠️'),
  row('VAR_RISK_SIG', 'void showCollisionRisk(int distance)', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_OPEN', '{', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_CLEAR', '  display.clearDisplay();', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_COLOR', '  display.setTextColor(SSD1306_WHITE);', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_SIZE', '  display.setTextSize(1);', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_CUR0', '  display.setCursor(0, 0);', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_TITLE', '  display.println("SPACE MONITOR");', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_CUR18', '  display.setCursor(0, 18);', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_DIST_LBL', '  display.print("Distance: ");', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_DIST', '  display.print(distance);', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_CM', '  display.println(" cm");', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_CUR40', '  display.setCursor(0, 40);', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_WORD', '  display.println("COLLISION RISK");', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_SHOW', '  display.display();', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_RISK_CLOSE', '}', 'showCollisionRisk', '#ef4444', '🛑'),
  row('VAR_ERR_SIG', 'void showSensorError()', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_OPEN', '{', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_CLEAR', '  display.clearDisplay();', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_COLOR', '  display.setTextColor(SSD1306_WHITE);', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_SIZE1', '  display.setTextSize(1);', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_CUR0', '  display.setCursor(0, 0);', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_TITLE', '  display.println("SPACE MONITOR");', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_SIZE2', '  display.setTextSize(2);', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_CUR24', '  display.setCursor(0, 24);', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_SENSOR', '  display.println("SENSOR");', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_CUR46', '  display.setCursor(0, 46);', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_WORD', '  display.println("ERROR");', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_SHOW', '  display.display();', 'showSensorError', '#f97316', '⚠️'),
  row('VAR_ERR_CLOSE', '}', 'showSensorError', '#f97316', '⚠️'),
];

const SETUP_LINES: SketchLine[] = [
  row('SET_SERIAL', '  Serial.begin(9600);', 'Setup', '#38bdf8', '📡'),
  row('SET_TRIG', '  pinMode(TRIG_PIN, OUTPUT);', 'Setup', '#a78bfa', '📡'),
  row('SET_ECHO', '  pinMode(ECHO_PIN, INPUT);', 'Setup', '#a78bfa', '📡'),
  row('SET_LED', '  pinMode(LED_PIN, OUTPUT);', 'Setup', '#fbbf24', '💡'),
  row('SET_BUZZER', '  pinMode(BUZZER_PIN, OUTPUT);', 'Setup', '#fbbf24', '💡'),
  row('SET_LED_OFF', '  digitalWrite(LED_PIN, LOW);', 'Setup', '#94a3b8', '🛑'),
  row('SET_BUZZ_OFF', '  digitalWrite(BUZZER_PIN, LOW);', 'Setup', '#94a3b8', '🛑'),
  row('SET_BEGIN_IF', '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C))', 'Setup', '#80cbc4', '📺'),
  row('SET_BEGIN_OPEN', '  {', 'Setup', '#80cbc4', '📺'),
  row('SET_WHILE', '    while (true)', 'Setup', '#80cbc4', '📺'),
  row('SET_WHILE_OPEN', '    {', 'Setup', '#80cbc4', '📺'),
  row('SET_WHILE_CLOSE', '    }', 'Setup', '#80cbc4', '📺'),
  row('SET_BEGIN_CLOSE', '  }', 'Setup', '#80cbc4', '📺'),
  row('SET_CLEAR', '  display.clearDisplay();', 'Setup', '#80cbc4', '📺'),
  row('SET_COLOR', '  display.setTextColor(SSD1306_WHITE);', 'Setup', '#80cbc4', '📺'),
  row('SET_SIZE', '  display.setTextSize(2);', 'Setup', '#80cbc4', '📺'),
  row('SET_CUR1', '  display.setCursor(10, 10);', 'Setup', '#80cbc4', '📺'),
  row('SET_SPACE', '  display.println("SPACE");', 'Setup', '#80cbc4', '📺'),
  row('SET_CUR2', '  display.setCursor(15, 35);', 'Setup', '#80cbc4', '📺'),
  row('SET_MONITOR', '  display.println("MONITOR");', 'Setup', '#80cbc4', '📺'),
  row('SET_SHOW', '  display.display();', 'Setup', '#80cbc4', '📺'),
  row('SET_DELAY', '  delay(2000);', 'Setup', '#80cbc4', '📺'),
];

const LOOP_LINES: SketchLine[] = [
  row('LP_DIST', '  int distance = getDistance();', 'Loop', '#22c55e', '📏'),
  row('LP_ERR_IF', '  if (distance < 0)', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_OPEN', '  {', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_LED', '    digitalWrite(LED_PIN, LOW);', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_BUZZ', '    digitalWrite(BUZZER_PIN, LOW);', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_SHOW', '    showSensorError();', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_SER', '    Serial.println("Ultrasonic Sensor Error");', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_DELAY', '    delay(200);', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_RET', '    return;', 'Loop', '#f97316', '⚠️'),
  row('LP_ERR_CLOSE', '  }', 'Loop', '#f97316', '⚠️'),
  row('LP_SER_LBL', '  Serial.print("Distance: ");', 'Loop', '#38bdf8', '📡'),
  row('LP_SER_VAL', '  Serial.print(distance);', 'Loop', '#38bdf8', '📡'),
  row('LP_SER_CM', '  Serial.println(" cm");', 'Loop', '#38bdf8', '📡'),
  row('LP_SAFE_IF', '  if (distance > SAFE_DISTANCE)', 'Loop', '#22c55e', '✅'),
  row('LP_SAFE_OPEN', '  {', 'Loop', '#22c55e', '✅'),
  row('LP_SAFE_LED', '    digitalWrite(LED_PIN, LOW);', 'Loop', '#22c55e', '✅'),
  row('LP_SAFE_BUZZ', '    digitalWrite(BUZZER_PIN, LOW);', 'Loop', '#22c55e', '✅'),
  row('LP_SAFE_SHOW', '    showSafe(distance);', 'Loop', '#22c55e', '✅'),
  row('LP_SAFE_SER', '    Serial.println("STATUS: SAFE");', 'Loop', '#22c55e', '✅'),
  row('LP_SAFE_CLOSE', '  }', 'Loop', '#22c55e', '✅'),
  row('LP_WARN_ELSE', '  else if (distance > COLLISION_DISTANCE)', 'Loop', '#f59e0b', '⚠️'),
  row('LP_WARN_OPEN', '  {', 'Loop', '#f59e0b', '⚠️'),
  row('LP_WARN_LED', '    digitalWrite(LED_PIN, LOW);', 'Loop', '#f59e0b', '⚠️'),
  row('LP_WARN_BUZZ', '    digitalWrite(BUZZER_PIN, LOW);', 'Loop', '#f59e0b', '⚠️'),
  row('LP_WARN_SHOW', '    showWarning(distance);', 'Loop', '#f59e0b', '⚠️'),
  row('LP_WARN_SER', '    Serial.println("STATUS: WARNING");', 'Loop', '#f59e0b', '⚠️'),
  row('LP_WARN_CLOSE', '  }', 'Loop', '#f59e0b', '⚠️'),
  row('LP_RISK_ELSE', '  else', 'Loop', '#ef4444', '🛑'),
  row('LP_RISK_OPEN', '  {', 'Loop', '#ef4444', '🛑'),
  row('LP_RISK_LED', '    digitalWrite(LED_PIN, HIGH);', 'Loop', '#ef4444', '🛑'),
  row('LP_RISK_BUZZ', '    digitalWrite(BUZZER_PIN, HIGH);', 'Loop', '#ef4444', '🛑'),
  row('LP_RISK_SHOW', '    showCollisionRisk(distance);', 'Loop', '#ef4444', '🛑'),
  row('LP_RISK_SER', '    Serial.println("STATUS: COLLISION RISK");', 'Loop', '#ef4444', '🛑'),
  row('LP_RISK_CLOSE', '  }', 'Loop', '#ef4444', '🛑'),
  row('LP_DELAY', '  delay(500);', 'Loop', '#94a3b8', '⏱️'),
];

function sketchBlock(line: SketchLine) {
  return { type: line.type, label: line.code.trim(), sub: line.group, color: line.color, icon: line.icon };
}

export const SPACE_DEBRIS_PALETTE: BlockPaletteConfig = {
  variables: VARIABLE_LINES.map((line) => varBlock(line.type, line.code.trim(), line.group)),
  setup: SETUP_LINES.map(sketchBlock),
  loop: LOOP_LINES.map(sketchBlock),
};

export const SPACE_DEBRIS_CORRECT_VARIABLES = VARIABLE_LINES.map((line) => line.type);
export const SPACE_DEBRIS_CORRECT_SETUP = SETUP_LINES.map((line) => line.type);
export const SPACE_DEBRIS_CORRECT_LOOP = LOOP_LINES.map((line) => line.type);

const VARIABLE_CODE = new Map(VARIABLE_LINES.map((line) => [line.type, line.code]));
const SETUP_CODE = new Map(SETUP_LINES.map((line) => [line.type, line.code]));
const LOOP_CODE = new Map(LOOP_LINES.map((line) => [line.type, line.code]));

/** Safe range from the sketch line `const int SAFE_DISTANCE = …`. */
export function spaceDebrisSafeDistanceCm(): number {
  const code = VARIABLE_CODE.get('VAR_SAFE') ?? '';
  const match = code.match(/SAFE_DISTANCE\s*=\s*(\d+)/);
  const value = match ? Number(match[1]) : 20;
  return Number.isFinite(value) && value > 0 ? value : 20;
}

export function spaceDebrisProgramReady(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(SPACE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      variableBlocks?: { type: string }[];
      setupBlocks?: { type: string }[];
      loopBlocks?: { type: string }[];
    };
    const have = new Set(
      [...(parsed.variableBlocks ?? []), ...(parsed.setupBlocks ?? []), ...(parsed.loopBlocks ?? [])].map(
        (block) => block.type,
      ),
    );
    return (
      have.has('VAR_TRIG') &&
      have.has('VAR_LED') &&
      have.has('VAR_BUZZER') &&
      have.has('VAR_SAFE') &&
      have.has('VAR_COLLISION') &&
      have.has('LP_SAFE_SHOW') &&
      have.has('LP_WARN_SHOW') &&
      have.has('LP_RISK_LED') &&
      have.has('LP_RISK_BUZZ') &&
      have.has('LP_RISK_SHOW')
    );
  } catch {
    return false;
  }
}

export function buildSpaceDebrisBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: SPACE_DEBRIS_PALETTE,
    defaultThreshold: 20,
    themeAccent: '#38bdf8',
    loopZoneColor: '#38bdf8',
    successMessage: options.successMessage,
    directCodeWrite: true,
    hint: 'Add one line at a time — each block writes a single line of code',
    PreviewComponent: createCircuitPreview('visitor-lcd'),
    thresholdPanel: null,
    blocksToCode: (setupBlocks, loopBlocks, _threshold, variableBlocks = []) => {
      const vars = variableBlocks.map((b) => VARIABLE_CODE.get(b.type) ?? '').filter(Boolean);
      const setup = setupBlocks.map((b) => SETUP_CODE.get(b.type) ?? '').filter(Boolean);
      const loop = loopBlocks.map((b) => LOOP_CODE.get(b.type) ?? '').filter(Boolean);
      return [...vars, '', 'void setup()', '{', ...setup, '}', '', 'void loop()', '{', ...loop, '}'].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks) =>
      validateSequence(
        setupBlocks,
        loopBlocks,
        SPACE_DEBRIS_CORRECT_SETUP,
        SPACE_DEBRIS_CORRECT_LOOP,
        variableBlocks,
        SPACE_DEBRIS_CORRECT_VARIABLES,
      ),
    completedSolution: {
      variables: SPACE_DEBRIS_CORRECT_VARIABLES,
      setup: SPACE_DEBRIS_CORRECT_SETUP,
      loop: SPACE_DEBRIS_CORRECT_LOOP,
      threshold: 20,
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
        const knownVariables = new Set(SPACE_DEBRIS_CORRECT_VARIABLES);
        const knownSetup = new Set(SPACE_DEBRIS_CORRECT_SETUP);
        const knownLoop = new Set(SPACE_DEBRIS_CORRECT_LOOP);
        return {
          loopBlocks: parsed.loopBlocks.filter((block) => knownLoop.has(block.type)),
          threshold: parsed.threshold ?? 20,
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
