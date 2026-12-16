import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview } from '@/features/diy/shared/block-programming/CircuitPreview';
import { validateSequence } from '@/features/diy/class-7/shared/blockHelpers';

export const EMERGENCY_BRAKE_DANGER_CM = 20;

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#38bdf8', icon: '📦' };
}

/** One palette block = one line of the sketch. Clicking it writes only that line. */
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
  { type: 'VAR_TRIG', code: 'const int TRIG_PIN = 9;', group: 'Pin' },
  { type: 'VAR_ECHO', code: 'const int ECHO_PIN = 10;', group: 'Pin' },
  { type: 'VAR_BUZZER', code: 'const int BUZZER_PIN = 7;', group: 'Pin' },
  { type: 'VAR_LED', code: 'const int LED_PIN = 8;', group: 'Pin' },
  { type: 'VAR_M1A', code: 'const int MOTOR1_A = 2;', group: 'Pin' },
  { type: 'VAR_M1B', code: 'const int MOTOR1_B = 3;', group: 'Pin' },
  { type: 'VAR_M2A', code: 'const int MOTOR2_A = 4;', group: 'Pin' },
  { type: 'VAR_M2B', code: 'const int MOTOR2_B = 5;', group: 'Pin' },
  { type: 'VAR_DANGER', code: 'const int DANGER_DISTANCE = 20;', group: 'Pin' },
  { type: 'VAR_GD_SIG', code: 'int getDistance()', group: 'getDistance' },
  { type: 'VAR_GD_OPEN', code: '{', group: 'getDistance' },
  { type: 'VAR_GD_DUR', code: '  unsigned long duration;', group: 'getDistance' },
  { type: 'VAR_GD_LOW', code: '  digitalWrite(TRIG_PIN, LOW);', group: 'getDistance' },
  { type: 'VAR_GD_WAIT2', code: '  delayMicroseconds(2);', group: 'getDistance' },
  { type: 'VAR_GD_HIGH', code: '  digitalWrite(TRIG_PIN, HIGH);', group: 'getDistance' },
  { type: 'VAR_GD_WAIT10', code: '  delayMicroseconds(10);', group: 'getDistance' },
  { type: 'VAR_GD_LOW2', code: '  digitalWrite(TRIG_PIN, LOW);', group: 'getDistance' },
  { type: 'VAR_GD_PULSE', code: '  duration = pulseIn(ECHO_PIN, HIGH, 30000);', group: 'getDistance' },
  { type: 'VAR_GD_IF', code: '  if (duration == 0)', group: 'getDistance' },
  { type: 'VAR_GD_IF_OPEN', code: '  {', group: 'getDistance' },
  { type: 'VAR_GD_RET_ERR', code: '    return -1;', group: 'getDistance' },
  { type: 'VAR_GD_IF_CLOSE', code: '  }', group: 'getDistance' },
  { type: 'VAR_GD_CALC', code: '  int distance = duration * 0.034 / 2;', group: 'getDistance' },
  { type: 'VAR_GD_RET', code: '  return distance;', group: 'getDistance' },
  { type: 'VAR_GD_CLOSE', code: '}', group: 'getDistance' },
  { type: 'VAR_SM_SIG', code: 'void startMotors()', group: 'startMotors' },
  { type: 'VAR_SM_OPEN', code: '{', group: 'startMotors' },
  { type: 'VAR_SM_M1A', code: '  digitalWrite(MOTOR1_A, HIGH);', group: 'startMotors' },
  { type: 'VAR_SM_M1B', code: '  digitalWrite(MOTOR1_B, LOW);', group: 'startMotors' },
  { type: 'VAR_SM_M2A', code: '  digitalWrite(MOTOR2_A, HIGH);', group: 'startMotors' },
  { type: 'VAR_SM_M2B', code: '  digitalWrite(MOTOR2_B, LOW);', group: 'startMotors' },
  { type: 'VAR_SM_CLOSE', code: '}', group: 'startMotors' },
  { type: 'VAR_ST_SIG', code: 'void stopMotors()', group: 'stopMotors' },
  { type: 'VAR_ST_OPEN', code: '{', group: 'stopMotors' },
  { type: 'VAR_ST_M1A', code: '  digitalWrite(MOTOR1_A, LOW);', group: 'stopMotors' },
  { type: 'VAR_ST_M1B', code: '  digitalWrite(MOTOR1_B, LOW);', group: 'stopMotors' },
  { type: 'VAR_ST_M2A', code: '  digitalWrite(MOTOR2_A, LOW);', group: 'stopMotors' },
  { type: 'VAR_ST_M2B', code: '  digitalWrite(MOTOR2_B, LOW);', group: 'stopMotors' },
  { type: 'VAR_ST_CLOSE', code: '}', group: 'stopMotors' },
  { type: 'VAR_SAFE_SIG', code: 'void showSafe(int distance)', group: 'showSafe' },
  { type: 'VAR_SAFE_OPEN', code: '{', group: 'showSafe' },
  { type: 'VAR_SAFE_CLEAR', code: '  display.clearDisplay();', group: 'showSafe' },
  { type: 'VAR_SAFE_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'showSafe' },
  { type: 'VAR_SAFE_SIZE1', code: '  display.setTextSize(1);', group: 'showSafe' },
  { type: 'VAR_SAFE_CUR0', code: '  display.setCursor(0, 0);', group: 'showSafe' },
  { type: 'VAR_SAFE_TITLE', code: '  display.println("EMERGENCY BRAKING");', group: 'showSafe' },
  { type: 'VAR_SAFE_CUR18', code: '  display.setCursor(0, 18);', group: 'showSafe' },
  { type: 'VAR_SAFE_DIST_LBL', code: '  display.print("Distance: ");', group: 'showSafe' },
  { type: 'VAR_SAFE_DIST', code: '  display.print(distance);', group: 'showSafe' },
  { type: 'VAR_SAFE_CM', code: '  display.println(" cm");', group: 'showSafe' },
  { type: 'VAR_SAFE_SIZE2', code: '  display.setTextSize(2);', group: 'showSafe' },
  { type: 'VAR_SAFE_CUR40', code: '  display.setCursor(0, 40);', group: 'showSafe' },
  { type: 'VAR_SAFE_WORD', code: '  display.println("SAFE");', group: 'showSafe' },
  { type: 'VAR_SAFE_SHOW', code: '  display.display();', group: 'showSafe' },
  { type: 'VAR_SAFE_CLOSE', code: '}', group: 'showSafe' },
  { type: 'VAR_BRK_SIG', code: 'void showBrake(int distance)', group: 'showBrake' },
  { type: 'VAR_BRK_OPEN', code: '{', group: 'showBrake' },
  { type: 'VAR_BRK_CLEAR', code: '  display.clearDisplay();', group: 'showBrake' },
  { type: 'VAR_BRK_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'showBrake' },
  { type: 'VAR_BRK_SIZE1', code: '  display.setTextSize(1);', group: 'showBrake' },
  { type: 'VAR_BRK_CUR0', code: '  display.setCursor(0, 0);', group: 'showBrake' },
  { type: 'VAR_BRK_TITLE', code: '  display.println("EMERGENCY BRAKING");', group: 'showBrake' },
  { type: 'VAR_BRK_CUR18', code: '  display.setCursor(0, 18);', group: 'showBrake' },
  { type: 'VAR_BRK_DIST_LBL', code: '  display.print("Distance: ");', group: 'showBrake' },
  { type: 'VAR_BRK_DIST', code: '  display.print(distance);', group: 'showBrake' },
  { type: 'VAR_BRK_CM', code: '  display.println(" cm");', group: 'showBrake' },
  { type: 'VAR_BRK_SIZE2', code: '  display.setTextSize(2);', group: 'showBrake' },
  { type: 'VAR_BRK_CUR38', code: '  display.setCursor(0, 38);', group: 'showBrake' },
  { type: 'VAR_BRK_WORD', code: '  display.println("BRAKE!");', group: 'showBrake' },
  { type: 'VAR_BRK_SHOW', code: '  display.display();', group: 'showBrake' },
  { type: 'VAR_BRK_CLOSE', code: '}', group: 'showBrake' },
  { type: 'VAR_ERR_SIG', code: 'void showSensorError()', group: 'showSensorError' },
  { type: 'VAR_ERR_OPEN', code: '{', group: 'showSensorError' },
  { type: 'VAR_ERR_CLEAR', code: '  display.clearDisplay();', group: 'showSensorError' },
  { type: 'VAR_ERR_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'showSensorError' },
  { type: 'VAR_ERR_SIZE1', code: '  display.setTextSize(1);', group: 'showSensorError' },
  { type: 'VAR_ERR_CUR0', code: '  display.setCursor(0, 0);', group: 'showSensorError' },
  { type: 'VAR_ERR_TITLE', code: '  display.println("EMERGENCY BRAKING");', group: 'showSensorError' },
  { type: 'VAR_ERR_SIZE2', code: '  display.setTextSize(2);', group: 'showSensorError' },
  { type: 'VAR_ERR_CUR22', code: '  display.setCursor(0, 22);', group: 'showSensorError' },
  { type: 'VAR_ERR_SENSOR', code: '  display.println("SENSOR");', group: 'showSensorError' },
  { type: 'VAR_ERR_CUR45', code: '  display.setCursor(0, 45);', group: 'showSensorError' },
  { type: 'VAR_ERR_WORD', code: '  display.println("ERROR");', group: 'showSensorError' },
  { type: 'VAR_ERR_SHOW', code: '  display.display();', group: 'showSensorError' },
  { type: 'VAR_ERR_CLOSE', code: '}', group: 'showSensorError' },
];

type SketchLine = { type: string; code: string; group: string; color: string; icon: string };

const SETUP_LINES: SketchLine[] = [
  { type: 'SET_SERIAL', code: '  Serial.begin(9600);', group: 'Setup', color: '#38bdf8', icon: '📡' },
  { type: 'SET_TRIG', code: '  pinMode(TRIG_PIN, OUTPUT);', group: 'Setup', color: '#a78bfa', icon: '📡' },
  { type: 'SET_ECHO', code: '  pinMode(ECHO_PIN, INPUT);', group: 'Setup', color: '#a78bfa', icon: '📡' },
  { type: 'SET_LED', code: '  pinMode(LED_PIN, OUTPUT);', group: 'Setup', color: '#fbbf24', icon: '💡' },
  { type: 'SET_BUZZER', code: '  pinMode(BUZZER_PIN, OUTPUT);', group: 'Setup', color: '#fbbf24', icon: '💡' },
  { type: 'SET_M1A', code: '  pinMode(MOTOR1_A, OUTPUT);', group: 'Setup', color: '#34d399', icon: '⚙️' },
  { type: 'SET_M1B', code: '  pinMode(MOTOR1_B, OUTPUT);', group: 'Setup', color: '#34d399', icon: '⚙️' },
  { type: 'SET_M2A', code: '  pinMode(MOTOR2_A, OUTPUT);', group: 'Setup', color: '#34d399', icon: '⚙️' },
  { type: 'SET_M2B', code: '  pinMode(MOTOR2_B, OUTPUT);', group: 'Setup', color: '#34d399', icon: '⚙️' },
  { type: 'SET_STOP', code: '  stopMotors();', group: 'Setup', color: '#94a3b8', icon: '🛑' },
  { type: 'SET_LED_OFF', code: '  digitalWrite(LED_PIN, LOW);', group: 'Setup', color: '#94a3b8', icon: '🛑' },
  { type: 'SET_BUZZ_OFF', code: '  digitalWrite(BUZZER_PIN, LOW);', group: 'Setup', color: '#94a3b8', icon: '🛑' },
  { type: 'SET_BEGIN_IF', code: '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C))', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_BEGIN_OPEN', code: '  {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE', code: '    while (true)', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE_OPEN', code: '    {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_WHILE_CLOSE', code: '    }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_BEGIN_CLOSE', code: '  }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CLEAR', code: '  display.clearDisplay();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_COLOR', code: '  display.setTextColor(SSD1306_WHITE);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_SIZE', code: '  display.setTextSize(2);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CUR1', code: '  display.setCursor(8, 10);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_EMERGENCY', code: '  display.println("EMERGENCY");', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CUR2', code: '  display.setCursor(18, 35);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_BRAKING', code: '  display.println("BRAKING");', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_SHOW', code: '  display.display();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_DELAY', code: '  delay(2000);', group: 'Setup', color: '#80cbc4', icon: '📺' },
];

const LOOP_LINES: SketchLine[] = [
  { type: 'LP_DIST', code: '  int distance = getDistance();', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_OK_IF', code: '  if (distance >= 0)', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_OK_OPEN', code: '  {', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_SER_LBL', code: '    Serial.print("Distance: ");', group: 'Loop', color: '#38bdf8', icon: '📡' },
  { type: 'LP_SER_VAL', code: '    Serial.print(distance);', group: 'Loop', color: '#38bdf8', icon: '📡' },
  { type: 'LP_SER_CM', code: '    Serial.println(" cm");', group: 'Loop', color: '#38bdf8', icon: '📡' },
  { type: 'LP_OK_CLOSE', code: '  }', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_ELSE', code: '  else', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_ELSE_OPEN', code: '  {', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_SER_ERR', code: '    Serial.println("Ultrasonic sensor error");', group: 'Loop', color: '#38bdf8', icon: '📡' },
  { type: 'LP_ELSE_CLOSE', code: '  }', group: 'Loop', color: '#22c55e', icon: '📏' },
  { type: 'LP_ERR_IF', code: '  if (distance < 0)', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_OPEN', code: '  {', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_STOP', code: '    stopMotors();', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_LED', code: '    digitalWrite(LED_PIN, HIGH);', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_BUZZ', code: '    digitalWrite(BUZZER_PIN, HIGH);', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_SHOW', code: '    showSensorError();', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_DELAY', code: '    delay(100);', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_RET', code: '    return;', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_ERR_CLOSE', code: '  }', group: 'Loop', color: '#f97316', icon: '⚠️' },
  { type: 'LP_BRK_IF', code: '  if (distance <= DANGER_DISTANCE)', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_OPEN', code: '  {', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_STOP', code: '    stopMotors();', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_LED', code: '    digitalWrite(LED_PIN, HIGH);', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_BUZZ', code: '    digitalWrite(BUZZER_PIN, HIGH);', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_SHOW', code: '    showBrake(distance);', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_OBS', code: '    Serial.println("OBSTACLE AHEAD!");', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_MSG', code: '    Serial.println("EMERGENCY BRAKE!");', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_DELAY', code: '    delay(100);', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_BRK_CLOSE', code: '  }', group: 'Loop', color: '#ef4444', icon: '🛑' },
  { type: 'LP_SAFE_ELSE', code: '  else', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_OPEN', code: '  {', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_START', code: '    startMotors();', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_LED', code: '    digitalWrite(LED_PIN, LOW);', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_BUZZ', code: '    digitalWrite(BUZZER_PIN, LOW);', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_SHOW', code: '    showSafe(distance);', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_MSG', code: '    Serial.println("STATUS SAFE");', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_DELAY', code: '    delay(100);', group: 'Loop', color: '#22c55e', icon: '✅' },
  { type: 'LP_SAFE_CLOSE', code: '  }', group: 'Loop', color: '#22c55e', icon: '✅' },
];

function sketchBlock(line: SketchLine) {
  return { type: line.type, label: line.code.trim(), sub: line.group, color: line.color, icon: line.icon };
}

export const EMERGENCY_BRAKE_PALETTE: BlockPaletteConfig = {
  variables: VARIABLE_LINES.map((line) =>
    varBlock(
      line.type,
      line.type === 'VAR_DANGER' ? 'const int DANGER_DISTANCE' : line.code.trim(),
      line.group,
    ),
  ),
  setup: SETUP_LINES.map(sketchBlock),
  loop: LOOP_LINES.map(sketchBlock),
};

export const EMERGENCY_BRAKE_CORRECT_VARIABLES = VARIABLE_LINES.map((line) => line.type);

export const EMERGENCY_BRAKE_CORRECT_SETUP = SETUP_LINES.map((line) => line.type);

export const EMERGENCY_BRAKE_CORRECT_LOOP = LOOP_LINES.map((line) => line.type);

const VARIABLE_CODE = new Map(VARIABLE_LINES.map((line) => [line.type, line.code]));
const SETUP_CODE = new Map(SETUP_LINES.map((line) => [line.type, line.code]));
const LOOP_CODE = new Map(LOOP_LINES.map((line) => [line.type, line.code]));

function emitVariable(type: string, dangerCm: number): string {
  if (type === 'VAR_DANGER') return `const int DANGER_DISTANCE = ${dangerCm};`;
  return VARIABLE_CODE.get(type) ?? '';
}

function emitSetup(type: string): string {
  return SETUP_CODE.get(type) ?? '';
}

function emitLoop(type: string): string {
  return LOOP_CODE.get(type) ?? '';
}

export function buildEmergencyBrakeBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: EMERGENCY_BRAKE_PALETTE,
    defaultThreshold: EMERGENCY_BRAKE_DANGER_CM,
    themeAccent: '#38bdf8',
    loopZoneColor: '#38bdf8',
    successMessage: options.successMessage,
    directCodeWrite: true,
    hint: 'Add one line at a time — each block writes a single line of code',
    PreviewComponent: createCircuitPreview('visitor-lcd'),
    thresholdPanel: {
      label: 'Danger Distance',
      min: 10,
      max: 40,
      unit: ' cm',
      helpText: (v) => `Stop the motors when distance ≤ ${v} cm`,
    },
    blocksToCode: (setupBlocks, loopBlocks, threshold, variableBlocks = []) => {
      const dangerCm = Math.round(threshold);
      const vars = variableBlocks.map((b) => emitVariable(b.type, dangerCm)).filter(Boolean);
      const setup = setupBlocks.map((b) => emitSetup(b.type)).filter(Boolean);
      const loop = loopBlocks.map((b) => emitLoop(b.type)).filter(Boolean);
      return [...vars, '', 'void setup()', '{', ...setup, '}', '', 'void loop()', '{', ...loop, '}'].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks) =>
      validateSequence(
        setupBlocks,
        loopBlocks,
        EMERGENCY_BRAKE_CORRECT_SETUP,
        EMERGENCY_BRAKE_CORRECT_LOOP,
        variableBlocks,
        EMERGENCY_BRAKE_CORRECT_VARIABLES,
      ),
    completedSolution: {
      variables: EMERGENCY_BRAKE_CORRECT_VARIABLES,
      setup: EMERGENCY_BRAKE_CORRECT_SETUP,
      loop: EMERGENCY_BRAKE_CORRECT_LOOP,
      threshold: EMERGENCY_BRAKE_DANGER_CM,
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
        const knownVariables = new Set(EMERGENCY_BRAKE_CORRECT_VARIABLES);
        const knownSetup = new Set(EMERGENCY_BRAKE_CORRECT_SETUP);
        const knownLoop = new Set(EMERGENCY_BRAKE_CORRECT_LOOP);
        return {
          loopBlocks: parsed.loopBlocks.filter((block) => knownLoop.has(block.type)),
          threshold: parsed.threshold ?? EMERGENCY_BRAKE_DANGER_CM,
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
