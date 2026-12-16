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

/** One palette block = one line of the Laser Security sketch. */
const VARIABLE_LINES: { type: string; code: string; group: string }[] = [
  { type: 'VAR_INCLUDE_WIRE', code: '#include <Wire.h>', group: 'Library' },
  { type: 'VAR_INCLUDE_GFX', code: '#include <Adafruit_GFX.h>', group: 'Library' },
  { type: 'VAR_INCLUDE_SSD1306', code: '#include <Adafruit_SSD1306.h>', group: 'Library' },
  { type: 'VAR_LASER', code: 'const byte LASER_PIN = 2;', group: 'Pin' },
  { type: 'VAR_LDR', code: 'const byte LDR_PIN = 9;', group: 'Pin' },
  { type: 'VAR_LED', code: 'const byte LED_PIN = 7;', group: 'Pin' },
  { type: 'VAR_BUZZER', code: 'const byte BUZZER_PIN = 8;', group: 'Pin' },
  { type: 'VAR_ACTIVE', code: 'const bool ACTIVE_BUZZER = false;', group: 'Pin' },
  { type: 'VAR_FILTER', code: 'const unsigned long FILTER_MS = 30;', group: 'Pin' },
  { type: 'VAR_OLED', code: 'Adafruit_SSD1306 oled(128, 64, &Wire, -1);', group: 'OLED' },
  { type: 'VAR_DISPLAY_READY', code: 'bool displayReady = false;', group: 'State' },
  { type: 'VAR_ALARM', code: 'bool alarmActive = false;', group: 'State' },
  { type: 'VAR_INTACT', code: 'int beamIntactLevel;', group: 'State' },
  { type: 'VAR_PREV', code: 'int previousReading;', group: 'State' },
  { type: 'VAR_LAST', code: 'unsigned long lastChange;', group: 'State' },
  { type: 'FN_ADDR_SIG', code: 'bool addressFound(byte address)', group: 'addressFound' },
  { type: 'FN_ADDR_OPEN', code: '{', group: 'addressFound' },
  { type: 'FN_ADDR_BEGIN', code: '  Wire.beginTransmission(address);', group: 'addressFound' },
  { type: 'FN_ADDR_RET', code: '  return Wire.endTransmission() == 0;', group: 'addressFound' },
  { type: 'FN_ADDR_CLOSE', code: '}', group: 'addressFound' },
  { type: 'FN_ALM_SIG', code: 'void updateAlarm(bool enabled)', group: 'updateAlarm' },
  { type: 'FN_ALM_OPEN', code: '{', group: 'updateAlarm' },
  { type: 'FN_ALM_FLAG', code: '  alarmActive = enabled;', group: 'updateAlarm' },
  { type: 'FN_ALM_LED', code: '  digitalWrite(LED_PIN, enabled ? HIGH : LOW);', group: 'updateAlarm' },
  { type: 'FN_ALM_IF_ACT', code: '  if (ACTIVE_BUZZER)', group: 'updateAlarm' },
  { type: 'FN_ALM_ACT_OPEN', code: '  {', group: 'updateAlarm' },
  { type: 'FN_ALM_ACT_WRITE', code: '    digitalWrite(BUZZER_PIN, enabled ? HIGH : LOW);', group: 'updateAlarm' },
  { type: 'FN_ALM_ACT_CLOSE', code: '  }', group: 'updateAlarm' },
  { type: 'FN_ALM_ELSE', code: '  else', group: 'updateAlarm' },
  { type: 'FN_ALM_ELSE_OPEN', code: '  {', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE_IF', code: '    if (enabled)', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE_OPEN', code: '    {', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE', code: '      tone(BUZZER_PIN, 2000);', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE_CLOSE', code: '    }', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE_ELSE', code: '    else', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE_ELSE_OPEN', code: '    {', group: 'updateAlarm' },
  { type: 'FN_ALM_NOTONE', code: '      noTone(BUZZER_PIN);', group: 'updateAlarm' },
  { type: 'FN_ALM_BUZZ_LOW', code: '      digitalWrite(BUZZER_PIN, LOW);', group: 'updateAlarm' },
  { type: 'FN_ALM_TONE_ELSE_CLOSE', code: '    }', group: 'updateAlarm' },
  { type: 'FN_ALM_ELSE_CLOSE', code: '  }', group: 'updateAlarm' },
  {
    type: 'FN_ALM_SERIAL',
    code: '  Serial.println(enabled ? F("ALERT: Beam interrupted") : F("Beam intact"));',
    group: 'updateAlarm',
  },
  { type: 'FN_ALM_DISP_IF', code: '  if (!displayReady) return;', group: 'updateAlarm' },
  { type: 'FN_ALM_CLEAR', code: '  oled.clearDisplay();', group: 'updateAlarm' },
  { type: 'FN_ALM_SIZE', code: '  oled.setTextSize(1);', group: 'updateAlarm' },
  { type: 'FN_ALM_COLOR', code: '  oled.setTextColor(SSD1306_WHITE);', group: 'updateAlarm' },
  { type: 'FN_ALM_CUR0', code: '  oled.setCursor(0, 0);', group: 'updateAlarm' },
  { type: 'FN_ALM_TITLE', code: '  oled.println(F("LASER SECURITY"));', group: 'updateAlarm' },
  { type: 'FN_ALM_CUR24', code: '  oled.setCursor(0, 24);', group: 'updateAlarm' },
  { type: 'FN_ALM_EN_IF', code: '  if (enabled)', group: 'updateAlarm' },
  { type: 'FN_ALM_EN_OPEN', code: '  {', group: 'updateAlarm' },
  { type: 'FN_ALM_BROKEN', code: '    oled.println(F("BEAM INTERRUPTED"));', group: 'updateAlarm' },
  { type: 'FN_ALM_ACTIVE', code: '    oled.println(F("ALARM ACTIVE"));', group: 'updateAlarm' },
  { type: 'FN_ALM_EN_CLOSE', code: '  }', group: 'updateAlarm' },
  { type: 'FN_ALM_EN_ELSE', code: '  else', group: 'updateAlarm' },
  { type: 'FN_ALM_EN_ELSE_OPEN', code: '  {', group: 'updateAlarm' },
  { type: 'FN_ALM_INTACT', code: '    oled.println(F("Beam intact"));', group: 'updateAlarm' },
  { type: 'FN_ALM_MON', code: '    oled.println(F("Monitoring..."));', group: 'updateAlarm' },
  { type: 'FN_ALM_EN_ELSE_CLOSE', code: '  }', group: 'updateAlarm' },
  { type: 'FN_ALM_SHOW', code: '  oled.display();', group: 'updateAlarm' },
  { type: 'FN_ALM_CLOSE', code: '}', group: 'updateAlarm' },
];

type SketchLine = { type: string; code: string; group: string; color: string; icon: string };

const SETUP_LINES: SketchLine[] = [
  { type: 'SET_SERIAL', code: '  Serial.begin(9600);', group: 'Setup', color: '#38bdf8', icon: '📡' },
  { type: 'SET_LASER', code: '  pinMode(LASER_PIN, OUTPUT);', group: 'Setup', color: '#f97316', icon: '🔦' },
  { type: 'SET_LDR', code: '  pinMode(LDR_PIN, INPUT);', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_LED', code: '  pinMode(LED_PIN, OUTPUT);', group: 'Setup', color: '#fbbf24', icon: '💡' },
  { type: 'SET_BUZZER', code: '  pinMode(BUZZER_PIN, OUTPUT);', group: 'Setup', color: '#fbbf24', icon: '🔔' },
  { type: 'SET_LED_OFF', code: '  digitalWrite(LED_PIN, LOW);', group: 'Setup', color: '#94a3b8', icon: '💡' },
  { type: 'SET_BUZZ_OFF', code: '  digitalWrite(BUZZER_PIN, LOW);', group: 'Setup', color: '#94a3b8', icon: '🔔' },
  { type: 'SET_LASER_ON', code: '  digitalWrite(LASER_PIN, HIGH);', group: 'Setup', color: '#f97316', icon: '🔦' },
  { type: 'SET_WIRE', code: '  Wire.begin();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_ADDR', code: '  byte address = 0;', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3C_IF', code: '  if (addressFound(0x3C))', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3C_OPEN', code: '  {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3C', code: '    address = 0x3C;', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3C_CLOSE', code: '  }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3D_ELSE', code: '  else if (addressFound(0x3D))', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3D_OPEN', code: '  {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3D', code: '    address = 0x3D;', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_3D_CLOSE', code: '  }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_OLED_IF', code: '  if (address != 0)', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_OLED_OPEN', code: '  {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_OLED_BEGIN', code: '    displayReady = oled.begin(SSD1306_SWITCHCAPVCC, address);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_OLED_CLOSE', code: '  }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_IF', code: '  if (displayReady)', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_OPEN', code: '  {', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_CLEAR', code: '    oled.clearDisplay();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_SIZE', code: '    oled.setTextSize(1);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_COLOR', code: '    oled.setTextColor(SSD1306_WHITE);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_CUR', code: '    oled.setCursor(0, 0);', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_1', code: '    oled.println(F("CALIBRATING"));', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_2', code: '    oled.println(F("Aim laser at LDR."));', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_3', code: '    oled.println(F("Keep beam clear."));', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_SHOW', code: '    oled.display();', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_CLOSE', code: '  }', group: 'Setup', color: '#80cbc4', icon: '📺' },
  { type: 'SET_CAL_ELSE', code: '  else', group: 'Setup', color: '#94a3b8', icon: '📺' },
  { type: 'SET_CAL_ELSE_OPEN', code: '  {', group: 'Setup', color: '#94a3b8', icon: '📺' },
  { type: 'SET_CAL_MISS', code: '    Serial.println(F("OLED unavailable."));', group: 'Setup', color: '#94a3b8', icon: '📡' },
  { type: 'SET_CAL_ELSE_CLOSE', code: '  }', group: 'Setup', color: '#94a3b8', icon: '📺' },
  { type: 'SET_DELAY', code: '  delay(3000);', group: 'Setup', color: '#94a3b8', icon: '⏱️' },
  { type: 'SET_CAND', code: '  int candidate = digitalRead(LDR_PIN);', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_STABLE', code: '  unsigned long stableSince = millis();', group: 'Setup', color: '#a3e635', icon: '⏱️' },
  { type: 'SET_WHILE', code: '  while (millis() - stableSince < 1000UL)', group: 'Setup', color: '#a3e635', icon: '⏱️' },
  { type: 'SET_WHILE_OPEN', code: '  {', group: 'Setup', color: '#a3e635', icon: '⏱️' },
  { type: 'SET_WHILE_READ', code: '    int reading = digitalRead(LDR_PIN);', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_WHILE_IF', code: '    if (reading != candidate)', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_WHILE_IF_OPEN', code: '    {', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_WHILE_CAND', code: '      candidate = reading;', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_WHILE_SINCE', code: '      stableSince = millis();', group: 'Setup', color: '#a3e635', icon: '⏱️' },
  { type: 'SET_WHILE_IF_CLOSE', code: '    }', group: 'Setup', color: '#a3e635', icon: '☀️' },
  { type: 'SET_WHILE_DELAY', code: '    delay(5);', group: 'Setup', color: '#94a3b8', icon: '⏱️' },
  { type: 'SET_WHILE_CLOSE', code: '  }', group: 'Setup', color: '#a3e635', icon: '⏱️' },
  { type: 'SET_LEVEL', code: '  beamIntactLevel = candidate;', group: 'Setup', color: '#22c55e', icon: '✅' },
  { type: 'SET_PREV', code: '  previousReading = candidate;', group: 'Setup', color: '#22c55e', icon: '✅' },
  { type: 'SET_LAST', code: '  lastChange = millis();', group: 'Setup', color: '#22c55e', icon: '✅' },
  { type: 'SET_ALARM', code: '  updateAlarm(false);', group: 'Setup', color: '#22c55e', icon: '✅' },
];

const LOOP_LINES: SketchLine[] = [
  { type: 'LP_READ', code: '  int reading = digitalRead(LDR_PIN);', group: 'Loop', color: '#a3e635', icon: '☀️' },
  { type: 'LP_NOW', code: '  unsigned long now = millis();', group: 'Loop', color: '#94a3b8', icon: '⏱️' },
  { type: 'LP_CHG_IF', code: '  if (reading != previousReading)', group: 'Loop', color: '#a3e635', icon: '☀️' },
  { type: 'LP_CHG_OPEN', code: '  {', group: 'Loop', color: '#a3e635', icon: '☀️' },
  { type: 'LP_CHG_PREV', code: '    previousReading = reading;', group: 'Loop', color: '#a3e635', icon: '☀️' },
  { type: 'LP_CHG_LAST', code: '    lastChange = now;', group: 'Loop', color: '#a3e635', icon: '⏱️' },
  { type: 'LP_CHG_CLOSE', code: '  }', group: 'Loop', color: '#a3e635', icon: '☀️' },
  { type: 'LP_FILTER_IF', code: '  if (now - lastChange >= FILTER_MS)', group: 'Loop', color: '#f97316', icon: '⏱️' },
  { type: 'LP_FILTER_OPEN', code: '  {', group: 'Loop', color: '#f97316', icon: '⏱️' },
  { type: 'LP_INT', code: '    bool interrupted = (reading != beamIntactLevel);', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_ALM_IF', code: '    if (interrupted != alarmActive)', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_ALM_OPEN', code: '    {', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_UPDATE', code: '      updateAlarm(interrupted);', group: 'Loop', color: '#ef4444', icon: '🔔' },
  { type: 'LP_ALM_CLOSE', code: '    }', group: 'Loop', color: '#ef4444', icon: '🚨' },
  { type: 'LP_FILTER_CLOSE', code: '  }', group: 'Loop', color: '#f97316', icon: '⏱️' },
];

function sketchBlock(line: SketchLine) {
  return { type: line.type, label: line.code.trim(), sub: line.group, color: line.color, icon: line.icon };
}

export const DEFENSE_PALETTE: BlockPaletteConfig = {
  variables: VARIABLE_LINES.map((line) => varBlock(line.type, line.code.trim(), line.group)),
  setup: SETUP_LINES.map(sketchBlock),
  loop: LOOP_LINES.map(sketchBlock),
};

export const DEFENSE_CORRECT_VARIABLES = VARIABLE_LINES.map((line) => line.type);
export const DEFENSE_CORRECT_SETUP = SETUP_LINES.map((line) => line.type);
export const DEFENSE_CORRECT_LOOP = LOOP_LINES.map((line) => line.type);

const VARIABLE_CODE = new Map(VARIABLE_LINES.map((line) => [line.type, line.code]));
const SETUP_CODE = new Map(SETUP_LINES.map((line) => [line.type, line.code]));
const LOOP_CODE = new Map(LOOP_LINES.map((line) => [line.type, line.code]));

export const DEFENSE_STORAGE_KEY = 'class9-blocks-class9defence-v2';

export function defenseProgramReady(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(DEFENSE_STORAGE_KEY);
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
      have.has('VAR_LASER') &&
      have.has('VAR_LDR') &&
      have.has('SET_LASER_ON') &&
      have.has('LP_READ') &&
      have.has('LP_UPDATE') &&
      have.has('FN_ALM_BROKEN')
    );
  } catch {
    return false;
  }
}

export function buildDefenseBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: DEFENSE_PALETTE,
    themeAccent: '#f97316',
    loopZoneColor: '#f97316',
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
        DEFENSE_CORRECT_SETUP,
        DEFENSE_CORRECT_LOOP,
        variableBlocks,
        DEFENSE_CORRECT_VARIABLES,
      ),
    completedSolution: {
      variables: DEFENSE_CORRECT_VARIABLES,
      setup: DEFENSE_CORRECT_SETUP,
      loop: DEFENSE_CORRECT_LOOP,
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
        const knownVariables = new Set(DEFENSE_CORRECT_VARIABLES);
        const knownSetup = new Set(DEFENSE_CORRECT_SETUP);
        const knownLoop = new Set(DEFENSE_CORRECT_LOOP);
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
