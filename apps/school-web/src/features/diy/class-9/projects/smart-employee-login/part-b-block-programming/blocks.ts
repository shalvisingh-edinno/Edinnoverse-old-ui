import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '@/features/diy/shared/block-programming/types';
import { createCircuitPreview } from '@/features/diy/shared/block-programming/CircuitPreview';
import { validateSequence } from '@/features/diy/class-7/shared/blockHelpers';

export const EMPLOYEE_LOGIN_STORAGE_KEY = 'class9-blocks-class9it-v2';

type SketchLine = { type: string; code: string; group: string; color: string; icon: string };

function row(type: string, code: string, group: string, color: string, icon: string): SketchLine {
  return { type, code, group, color, icon };
}

function lines(
  codes: string[],
  prefix: string,
  group: string,
  color: string,
  icon: string,
): SketchLine[] {
  return codes.map((code, index) => row(`${prefix}${index}`, code, group, color, icon));
}

const VARIABLE_LINES: SketchLine[] = [
  ...lines(
    [
      '#include <SPI.h>',
      '#include <MFRC522.h>',
      '#include <Wire.h>',
      '#include <Adafruit_GFX.h>',
      '#include <Adafruit_SSD1306.h>',
    ],
    'LIB',
    'Library',
    '#38bdf8',
    '📦',
  ),
  ...lines(
    [
      '#define SCREEN_WIDTH 128',
      '#define SCREEN_HEIGHT 64',
      'Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);',
    ],
    'OLED',
    'OLED',
    '#80cbc4',
    '📺',
  ),
  ...lines(
    ['const byte SS_PIN  = 10;', 'const byte RST_PIN = 9;', 'MFRC522 rfid(SS_PIN, RST_PIN);'],
    'RFID',
    'RFID',
    '#a78bfa',
    '🪪',
  ),
  row('LED0', 'const byte LED_PIN = 7;', 'LED', '#fbbf24', '💡'),
  row('STATE0', 'bool loggedIn = false;', 'Login', '#22c55e', '🔐'),
  ...lines(
    [
      'void showScanScreen() {',
      '  display.clearDisplay();',
      '  display.setTextColor(SSD1306_WHITE);',
      '  display.setTextSize(1);',
      '  display.setCursor(0, 0);',
      '  display.println("SMART EMPLOYEE");',
      '  display.setCursor(0, 12);',
      '  display.println("LOGIN SYSTEM");',
      '  display.setTextSize(2);',
      '  display.setCursor(5, 32);',
      '  display.println("Scan RFID");',
      '  display.display();',
      '}',
    ],
    'SCAN',
    'showScanScreen',
    '#94a3b8',
    '📺',
  ),
  ...lines(
    [
      'void showLoginScreen() {',
      '  display.clearDisplay();',
      '  display.setTextColor(SSD1306_WHITE);',
      '  display.setTextSize(1);',
      '  display.setCursor(0, 0);',
      '  display.println("SMART EMPLOYEE");',
      '  display.setTextSize(2);',
      '  display.setCursor(15, 20);',
      '  display.println("WELCOME");',
      '  display.setTextSize(1);',
      '  display.setCursor(20, 48);',
      '  display.println("LOGIN SUCCESS");',
      '  display.display();',
      '}',
    ],
    'IN',
    'showLoginScreen',
    '#22c55e',
    '✅',
  ),
  ...lines(
    [
      'void showLogoutScreen() {',
      '  display.clearDisplay();',
      '  display.setTextColor(SSD1306_WHITE);',
      '  display.setTextSize(1);',
      '  display.setCursor(0, 0);',
      '  display.println("SMART EMPLOYEE");',
      '  display.setTextSize(2);',
      '  display.setCursor(12, 20);',
      '  display.println("GOODBYE");',
      '  display.setTextSize(1);',
      '  display.setCursor(18, 48);',
      '  display.println("LOGOUT SUCCESS");',
      '  display.display();',
      '}',
    ],
    'OUT',
    'showLogoutScreen',
    '#f59e0b',
    '👋',
  ),
];

const SETUP_LINES: SketchLine[] = lines(
  [
    'void setup() {',
    '  Serial.begin(9600);',
    '  pinMode(LED_PIN, OUTPUT);',
    '  digitalWrite(LED_PIN, LOW);',
    '  SPI.begin();',
    '  rfid.PCD_Init();',
    '  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {',
    '    while (true) {',
    '    }',
    '  }',
    '  display.clearDisplay();',
    '  display.setTextColor(SSD1306_WHITE);',
    '  display.setTextSize(2);',
    '  display.setCursor(10, 10);',
    '  display.println("EMPLOYEE");',
    '  display.setCursor(20, 36);',
    '  display.println("LOGIN");',
    '  display.display();',
    '  delay(2000);',
    '  showScanScreen();',
    '  Serial.println("Smart Employee Login System Ready.");',
    '  Serial.println("Scan RFID card.");',
    '}',
  ],
  'SU',
  'setup',
  '#38bdf8',
  '⚙️',
);

const LOOP_LINES: SketchLine[] = lines(
  [
    'void loop() {',
    '  if (!rfid.PICC_IsNewCardPresent()) {',
    '    return;',
    '  }',
    '  if (!rfid.PICC_ReadCardSerial()) {',
    '    return;',
    '  }',
    '  Serial.println("RFID Card Detected");',
    '  Serial.print("UID: ");',
    '  for (byte i = 0; i < rfid.uid.size; i++) {',
    '    if (rfid.uid.uidByte[i] < 0x10) {',
    '      Serial.print("0");',
    '    }',
    '    Serial.print(rfid.uid.uidByte[i], HEX);',
    '    Serial.print(" ");',
    '  }',
    '  Serial.println();',
    '  if (loggedIn == false) {',
    '    loggedIn = true;',
    '    digitalWrite(LED_PIN, HIGH);',
    '    showLoginScreen();',
    '    Serial.println("LOGIN SUCCESS");',
    '  }',
    '  else {',
    '    loggedIn = false;',
    '    digitalWrite(LED_PIN, LOW);',
    '    showLogoutScreen();',
    '    Serial.println("LOGOUT SUCCESS");',
    '  }',
    '  delay(2000);',
    '  showScanScreen();',
    '  Serial.println("Scan RFID card again.");',
    '  rfid.PICC_HaltA();',
    '  rfid.PCD_StopCrypto1();',
    '  delay(500);',
    '}',
  ],
  'LP',
  'loop',
  '#22c55e',
  '🔁',
);

function sketchBlock(line: SketchLine) {
  return { type: line.type, label: line.code.trim(), sub: line.group, color: line.color, icon: line.icon };
}

export const EMPLOYEE_LOGIN_PALETTE: BlockPaletteConfig = {
  variables: VARIABLE_LINES.map((line) => sketchBlock(line)),
  setup: SETUP_LINES.map(sketchBlock),
  loop: LOOP_LINES.map(sketchBlock),
};

export const EMPLOYEE_LOGIN_CORRECT_VARIABLES = VARIABLE_LINES.map((line) => line.type);
export const EMPLOYEE_LOGIN_CORRECT_SETUP = SETUP_LINES.map((line) => line.type);
export const EMPLOYEE_LOGIN_CORRECT_LOOP = LOOP_LINES.map((line) => line.type);

const VARIABLE_CODE = new Map(VARIABLE_LINES.map((line) => [line.type, line.code]));
const SETUP_CODE = new Map(SETUP_LINES.map((line) => [line.type, line.code]));
const LOOP_CODE = new Map(LOOP_LINES.map((line) => [line.type, line.code]));

const CODE_BY_TYPE = new Map<string, string>([...VARIABLE_CODE, ...SETUP_CODE, ...LOOP_CODE]);

export function employeeLoginProgramReady(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(EMPLOYEE_LOGIN_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      variableBlocks?: { type: string }[];
      setupBlocks?: { type: string }[];
      loopBlocks?: { type: string }[];
    };
    const have = new Set(
      [...(parsed.variableBlocks ?? []), ...(parsed.setupBlocks ?? []), ...(parsed.loopBlocks ?? [])].map(
        (block) => CODE_BY_TYPE.get(block.type) ?? '',
      ),
    );
    return (
      have.has('const byte SS_PIN  = 10;') &&
      have.has('const byte LED_PIN = 7;') &&
      have.has('bool loggedIn = false;') &&
      have.has('    loggedIn = true;') &&
      have.has('    digitalWrite(LED_PIN, HIGH);') &&
      have.has('    showLoginScreen();') &&
      have.has('    loggedIn = false;') &&
      have.has('    digitalWrite(LED_PIN, LOW);') &&
      have.has('    showLogoutScreen();')
    );
  } catch {
    return false;
  }
}

export function buildEmployeeLoginBlockConfig(options: {
  storageKey: string;
  successMessage: string;
}): BlockProgrammingConfig {
  return {
    palette: EMPLOYEE_LOGIN_PALETTE,
    defaultThreshold: 20,
    themeAccent: '#38bdf8',
    loopZoneColor: '#38bdf8',
    successMessage: options.successMessage,
    directCodeWrite: true,
    hint: 'Add one line at a time — each block writes a single line of code',
    PreviewComponent: createCircuitPreview('visitor-lcd'),
    thresholdPanel: null,
    blocksToCode: (setupBlocks, loopBlocks, _threshold, variableBlocks = []) => {
      const vars = variableBlocks.map((block) => VARIABLE_CODE.get(block.type) ?? '').filter(Boolean);
      const setup = setupBlocks.map((block) => SETUP_CODE.get(block.type) ?? '').filter(Boolean);
      const loop = loopBlocks.map((block) => LOOP_CODE.get(block.type) ?? '').filter(Boolean);
      return [...vars, '', ...setup, '', ...loop].join('\n');
    },
    validate: (setupBlocks, loopBlocks, variableBlocks) =>
      validateSequence(
        setupBlocks,
        loopBlocks,
        EMPLOYEE_LOGIN_CORRECT_SETUP,
        EMPLOYEE_LOGIN_CORRECT_LOOP,
        variableBlocks,
        EMPLOYEE_LOGIN_CORRECT_VARIABLES,
      ),
    completedSolution: {
      variables: EMPLOYEE_LOGIN_CORRECT_VARIABLES,
      setup: EMPLOYEE_LOGIN_CORRECT_SETUP,
      loop: EMPLOYEE_LOGIN_CORRECT_LOOP,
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
        const knownVariables = new Set(EMPLOYEE_LOGIN_CORRECT_VARIABLES);
        const knownSetup = new Set(EMPLOYEE_LOGIN_CORRECT_SETUP);
        const knownLoop = new Set(EMPLOYEE_LOGIN_CORRECT_LOOP);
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
