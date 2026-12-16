import type {
  BlockPaletteConfig,
  BlockProgrammingConfig,
  PlacedBlock,
} from '../../../../shared/block-programming/types';
import { createCircuitPreview } from '../../../../shared/block-programming/CircuitPreview';
import { loopTypes } from '../../../../shared/block-programming/simBehaviorHelpers';
import { emitDelay } from '../../../shared/blockHelpers';
import { clearPasswordProgram, loadPasswordProgram, savePasswordProgram } from '../programStorage';

/**
 * Password Authentication — Coding Section aligned with the curriculum sketch:
 * LiquidCrystal_I2C + Keypad, password "1234", # submit / * clear / digit append.
 * Variables zone mirrors Class 6 (declare objects & pins before setup/loop).
 */

function varBlock(type: string, label: string, sub: string) {
  return { type, label, sub, color: '#a78bfa', icon: '📦' };
}

export const PALETTE: BlockPaletteConfig = {
  variables: [
    varBlock('VAR_INCLUDE_WIRE', '#include <Wire.h>', 'I2C library'),
    varBlock('VAR_INCLUDE_LCD', '#include <LiquidCrystal_I2C.h>', 'LCD I2C library'),
    varBlock('VAR_INCLUDE_KEYPAD', '#include <Keypad.h>', 'Keypad library'),
    varBlock('OBJ_LCD', 'LiquidCrystal_I2C lcd(0x27, 16, 2)', 'LCD I2C object'),
    varBlock('VAR_PASSWORD', 'const String password = "1234"', 'Secret access code'),
    varBlock('VAR_INPUT', 'String inputPassword', 'Typed digits buffer'),
    varBlock('VAR_ROWS', 'const byte ROWS = 4', 'Keypad rows'),
    varBlock('VAR_COLS', 'const byte COLS = 4', 'Keypad columns'),
    varBlock('KEYPAD_KEYS', 'char keys[ROWS][COLS] = {...}', '4×4 key map'),
    varBlock('KEYPAD_ROW_PINS', 'byte rowPins[ROWS] = {9,8,7,6}', 'Rows → D9–D6'),
    varBlock('KEYPAD_COL_PINS', 'byte colPins[COLS] = {5,4,3,2}', 'Cols → D5–D2'),
    varBlock('KEYPAD_OBJ', 'Keypad keypad = Keypad(...)', 'Keypad object'),
  ],
  setup: [
    {
      type: 'LCD_BEGIN',
      label: 'lcd.begin() + backlight',
      sub: 'Start 16×2 LCD',
      color: '#26a69a',
      icon: '📺',
    },
    {
      type: 'LCD_PROMPT',
      label: 'Show Enter Password',
      sub: 'lcd.print("Enter Password:")',
      color: '#26a69a',
      icon: '⌨️',
    },
  ],
  loop: [
    {
      type: 'READ_KEYPAD',
      label: 'Read Keypad',
      sub: 'char key = keypad.getKey()',
      color: '#8b5cf6',
      icon: '⌨️',
    },
    {
      type: 'IF_KEY',
      label: 'If Key Pressed',
      sub: 'if (key) {',
      color: '#f97316',
      icon: '👆',
    },
    {
      type: 'IF_HASH',
      label: 'If # (Submit)',
      sub: "if (key == '#') {",
      color: '#38bdf8',
      icon: '#',
    },
    {
      type: 'IF_PASSWORD_OK',
      label: 'If Password Correct',
      sub: 'inputPassword == password',
      color: '#22c55e',
      icon: '🔐',
    },
    {
      type: 'LCD_GRANTED',
      label: 'LCD Access Granted',
      sub: 'print "Access Granted"',
      color: '#22c55e',
      icon: '✅',
    },
    {
      type: 'ELSE',
      label: 'Else — Wrong Password',
      sub: '} else {',
      color: '#ef4444',
      icon: '↔️',
    },
    {
      type: 'LCD_DENIED',
      label: 'LCD Access Denied',
      sub: 'print "Access Denied"',
      color: '#ef4444',
      icon: '⛔',
    },
    {
      type: 'END_IF',
      label: 'End If',
      sub: '} close if / else',
      color: '#64748b',
      icon: '⬛',
    },
    {
      type: 'DELAY_2000',
      label: 'Wait 2 s',
      sub: 'delay(2000)',
      color: '#38bdf8',
      icon: '⏱',
    },
    {
      type: 'RESET_PROMPT',
      label: 'Reset Prompt',
      sub: 'Enter Password + clear input',
      color: '#26a69a',
      icon: '🔄',
    },
    {
      type: 'ELSE_IF_STAR',
      label: 'Else If * (Clear)',
      sub: "} else if (key == '*') {",
      color: '#fbbf24',
      icon: '*',
    },
    {
      type: 'CLEAR_INPUT',
      label: 'Clear Input',
      sub: 'inputPassword = "" + prompt',
      color: '#fbbf24',
      icon: '⌫',
    },
    {
      type: 'ELSE_APPEND',
      label: 'Else — Append Digit',
      sub: '} else { inputPassword += key; }',
      color: '#8b5cf6',
      icon: '🔢',
    },
  ],
};

const CORRECT_VARIABLES = [
  'VAR_INCLUDE_WIRE',
  'VAR_INCLUDE_LCD',
  'VAR_INCLUDE_KEYPAD',
  'OBJ_LCD',
  'VAR_PASSWORD',
  'VAR_INPUT',
  'VAR_ROWS',
  'VAR_COLS',
  'KEYPAD_KEYS',
  'KEYPAD_ROW_PINS',
  'KEYPAD_COL_PINS',
  'KEYPAD_OBJ',
];

const CORRECT_SETUP = ['LCD_BEGIN', 'LCD_PROMPT'];

const CORRECT_LOOP = [
  'READ_KEYPAD',
  'IF_KEY',
  'IF_HASH',
  'IF_PASSWORD_OK',
  'LCD_GRANTED',
  'ELSE',
  'LCD_DENIED',
  'END_IF',
  'DELAY_2000',
  'RESET_PROMPT',
  'ELSE_IF_STAR',
  'CLEAR_INPUT',
  'ELSE_APPEND',
  'END_IF',
];

const VAR_CODE: Record<string, string | string[]> = {
  VAR_INCLUDE_WIRE: '#include <Wire.h>',
  VAR_INCLUDE_LCD: '#include <LiquidCrystal_I2C.h>',
  VAR_INCLUDE_KEYPAD: '#include <Keypad.h>',
  OBJ_LCD: 'LiquidCrystal_I2C lcd(0x27, 16, 2);',
  VAR_PASSWORD: 'const String password = "1234";',
  VAR_INPUT: 'String inputPassword;',
  VAR_ROWS: 'const byte ROWS = 4;',
  VAR_COLS: 'const byte COLS = 4;',
  KEYPAD_KEYS: [
    'char keys[ROWS][COLS] = {',
    "  {'1','2','3','A'},",
    "  {'4','5','6','B'},",
    "  {'7','8','9','C'},",
    "  {'*','0','#','D'}",
    '};',
  ],
  KEYPAD_ROW_PINS: 'byte rowPins[ROWS] = {9, 8, 7, 6};',
  KEYPAD_COL_PINS: 'byte colPins[COLS] = {5, 4, 3, 2};',
  KEYPAD_OBJ: 'Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);',
};

function emitVariables(variables: PlacedBlock[]): string[] {
  const lines: string[] = [];
  for (const b of variables) {
    const code = VAR_CODE[b.type];
    if (!code) continue;
    lines.push(...(Array.isArray(code) ? code : [code]));
  }
  return lines;
}

/** Close any `{` left open so incomplete block stacks still compile. */
function balanceBraces(lines: string[], baseIndent = 1): string[] {
  const text = lines.join('\n');
  let open = 0;
  for (const ch of text) {
    if (ch === '{') open += 1;
    if (ch === '}') open -= 1;
  }
  if (open <= 0) return lines;
  const closing = [...lines];
  for (let i = 0; i < open; i += 1) {
    const level = Math.max(baseIndent, open - i);
    closing.push(`${'  '.repeat(level)}}`);
  }
  return closing;
}

function emitHashSubmitFooter(lines: string[], indent: number) {
  const pad = '  '.repeat(indent);
  lines.push(
    `${pad}delay(2000);`,
    `${pad}lcd.clear();`,
    `${pad}lcd.setCursor(0, 0);`,
    `${pad}lcd.print("Enter Password:");`,
    `${pad}inputPassword = "";`,
  );
}

function buildLoopLines(blocks: PlacedBlock[]): string[] {
  let indent = 1;
  const lines: string[] = [];
  /** After `#` password if/else: delay + reset (blocks or auto-injected before `else if *`). */
  let hashFooterEmitted = false;
  let insideHash = false;
  let hashPasswordOpen = false;

  const openIf = (line: string) => {
    lines.push(`${'  '.repeat(indent)}${line}`);
    indent += 1;
  };

  const closeElse = (line: string) => {
    indent = Math.max(1, indent - 1);
    lines.push(`${'  '.repeat(indent)}${line}`);
    indent += 1;
  };

  const peekSignificantType = (from: number): string | undefined => {
    for (let j = from; j < blocks.length; j += 1) {
      const t = blocks[j]?.type;
      if (t === 'DELAY_2000' || t === 'RESET_PROMPT') continue;
      return t;
    }
    return undefined;
  };

  for (let i = 0; i < blocks.length; i += 1) {
    const b = blocks[i];
    const pad = '  '.repeat(indent);

    if (b.type === 'READ_KEYPAD') {
      lines.push(`${pad}char key = keypad.getKey();`);
      lines.push('');
      continue;
    }
    if (b.type === 'IF_KEY') {
      openIf('if (key) {');
      continue;
    }
    if (b.type === 'IF_HASH') {
      hashFooterEmitted = false;
      insideHash = true;
      hashPasswordOpen = false;
      openIf("if (key == '#') {");
      continue;
    }
    if (b.type === 'IF_PASSWORD_OK') {
      hashPasswordOpen = true;
      openIf('if (inputPassword == password) {');
      continue;
    }
    if (b.type === 'LCD_GRANTED') {
      lines.push(
        `${pad}lcd.clear();`,
        `${pad}lcd.setCursor(0, 0);`,
        `${pad}lcd.print("Access Granted");`,
      );
      continue;
    }
    if (b.type === 'ELSE') {
      closeElse('} else {');
      continue;
    }
    if (b.type === 'LCD_DENIED') {
      lines.push(
        `${pad}lcd.clear();`,
        `${pad}lcd.setCursor(0, 0);`,
        `${pad}lcd.print("Access Denied");`,
      );
      continue;
    }
    if (b.type === 'END_IF') {
      // Ignore End If that closes `#` early — `Else If *` must close that branch.
      if (insideHash && !hashPasswordOpen && peekSignificantType(i + 1) === 'ELSE_IF_STAR') {
        continue;
      }
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      if (hashPasswordOpen) {
        hashPasswordOpen = false;
      } else if (insideHash) {
        insideHash = false;
      }
      continue;
    }
    if (b.type === 'DELAY_2000') {
      const delayLine = emitDelay(b.type, pad);
      if (delayLine) lines.push(delayLine);
      hashFooterEmitted = true;
      continue;
    }
    if (b.type === 'RESET_PROMPT') {
      lines.push(
        `${pad}lcd.clear();`,
        `${pad}lcd.setCursor(0, 0);`,
        `${pad}lcd.print("Enter Password:");`,
        `${pad}inputPassword = "";`,
      );
      hashFooterEmitted = true;
      continue;
    }
    if (b.type === 'ELSE_IF_STAR') {
      // Match curriculum sketch: delay + reset sit inside `if (key == '#')` before else-if *.
      if (insideHash && !hashFooterEmitted) {
        emitHashSubmitFooter(lines, indent);
        hashFooterEmitted = true;
      }
      closeElse("} else if (key == '*') {");
      insideHash = false;
      continue;
    }
    if (b.type === 'CLEAR_INPUT') {
      lines.push(
        `${pad}inputPassword = "";`,
        `${pad}lcd.clear();`,
        `${pad}lcd.setCursor(0, 0);`,
        `${pad}lcd.print("Enter Password:");`,
      );
      continue;
    }
    // Combined else-append: closes the `*` branch, appends digit, closes the else.
    if (b.type === 'ELSE_APPEND' || b.type === 'ELSE_DIGIT') {
      closeElse('} else {');
      const bodyPad = '  '.repeat(indent);
      lines.push(
        `${bodyPad}inputPassword += key;`,
        `${bodyPad}lcd.setCursor(0, 1);`,
        `${bodyPad}lcd.print(inputPassword);`,
      );
      indent = Math.max(1, indent - 1);
      lines.push(`${'  '.repeat(indent)}}`);
      continue;
    }
    // Legacy append-only block (no longer required in the correct sequence)
    if (b.type === 'APPEND_KEY') {
      lines.push(
        `${pad}inputPassword += key;`,
        `${pad}lcd.setCursor(0, 1);`,
        `${pad}lcd.print(inputPassword);`,
      );
      continue;
    }

    const delayLine = emitDelay(b.type, pad);
    if (delayLine) lines.push(delayLine);
  }

  return balanceBraces(lines, 1);
}

export function blocksToCode(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  _threshold: number,
  variableBlocks: PlacedBlock[] = [],
): string {
  const setupLines = setupBlocks
    .map((b) => {
      if (b.type === 'LCD_BEGIN') {
        return ['  lcd.begin();', '  lcd.backlight();'].join('\n');
      }
      if (b.type === 'LCD_PROMPT') {
        return [
          '  lcd.setCursor(0, 0);',
          '  lcd.print("Enter Password:");',
        ].join('\n');
      }
      return '';
    })
    .filter(Boolean);

  const variableLines = emitVariables(variableBlocks);
  const loopLines = buildLoopLines(loopBlocks);

  return `${variableLines.length ? `${variableLines.join('\n')}\n\n` : ''}void setup() {
${setupLines.length ? setupLines.join('\n') : ''}
}

void loop() {
${loopLines.length ? loopLines.join('\n') : ''}
}
`;
}

function sameTypeSet(actual: string[], expected: string[]): boolean {
  if (actual.length !== expected.length) return false;
  const counts = new Map<string, number>();
  for (const t of expected) counts.set(t, (counts.get(t) ?? 0) + 1);
  for (const t of actual) {
    const n = counts.get(t);
    if (!n) return false;
    counts.set(t, n - 1);
  }
  return [...counts.values()].every((n) => n === 0);
}

/**
 * Normalize student loop stacks to the curriculum core sequence.
 * - Legacy ELSE_DIGIT / APPEND_KEY → ELSE_APPEND
 * - After Clear: Else + Append digit → ELSE_APPEND
 * - Wait 2s + Reset Prompt optional (code gen injects them before else-if *)
 * - Extra End If before else-if * (closing `#` early) ignored — else-if closes `#`
 * - Trailing End If optional after Else-append (closes if(key))
 */
function normalizeLoopTypes(types: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < types.length; i += 1) {
    const t = types[i];
    // Optional teaching blocks — still emit in C++ via ELSE_IF_STAR / explicit blocks.
    if (t === 'DELAY_2000' || t === 'RESET_PROMPT') continue;
    if (t === 'APPEND_KEY' && out[out.length - 1] === 'ELSE_APPEND') continue;
    // Flat stack: Clear → Else → Append digit (instead of Else-append)
    if (t === 'ELSE' && out[out.length - 1] === 'CLEAR_INPUT' && types[i + 1] === 'APPEND_KEY') {
      out.push('ELSE_APPEND');
      i += 1; // APPEND_KEY
      if (types[i + 1] === 'END_IF') i += 1; // End If that only closed the else
      continue;
    }
    if (t === 'ELSE_DIGIT') {
      out.push('ELSE_APPEND');
      if (types[i + 1] === 'APPEND_KEY') i += 1;
      if (types[i + 1] === 'END_IF') i += 1;
      continue;
    }
    // Students sometimes End If the `#` branch before Else If * — skip that extra close.
    if (t === 'END_IF' && out[out.length - 1] === 'END_IF') {
      let j = i + 1;
      while (types[j] === 'DELAY_2000' || types[j] === 'RESET_PROMPT') j += 1;
      if (types[j] === 'ELSE_IF_STAR') continue;
    }
    out.push(t);
  }
  if (out.length > 0 && out[out.length - 1] === 'ELSE_APPEND') {
    out.push('END_IF');
  }
  return out;
}

/** Core loop after optional delay/reset / trailing End If normalization. */
const CORRECT_LOOP_CORE = [
  'READ_KEYPAD',
  'IF_KEY',
  'IF_HASH',
  'IF_PASSWORD_OK',
  'LCD_GRANTED',
  'ELSE',
  'LCD_DENIED',
  'END_IF',
  'ELSE_IF_STAR',
  'CLEAR_INPUT',
  'ELSE_APPEND',
  'END_IF',
];

function validatePasswordProgram(
  setupBlocks: PlacedBlock[],
  loopBlocks: PlacedBlock[],
  variableBlocks?: PlacedBlock[],
) {
  const setupTypes = setupBlocks.map((b) => b.type);
  const setupOk = CORRECT_SETUP.every((t) => setupTypes.includes(t));

  const variableTypes = (variableBlocks ?? []).map((b) => b.type);
  const variablesOk = sameTypeSet(variableTypes, CORRECT_VARIABLES);

  const loopOk =
    normalizeLoopTypes(loopBlocks.map((b) => b.type)).join(',') ===
    CORRECT_LOOP_CORE.join(',');

  return {
    setupOk,
    loopOk,
    variablesOk,
    perfect: setupOk && loopOk && variablesOk,
  };
}

export const blockProgrammingConfig: BlockProgrammingConfig = {
  palette: PALETTE,
  themeAccent: '#38bdf8',
  loopZoneColor: '#8b5cf6',
  indentedBlockTypes: [
    'IF_HASH',
    'IF_PASSWORD_OK',
    'LCD_GRANTED',
    'LCD_DENIED',
    'DELAY_2000',
    'RESET_PROMPT',
    'CLEAR_INPUT',
    'ELSE',
    'ELSE_IF_STAR',
    'ELSE_APPEND',
  ],
  PreviewComponent: createCircuitPreview('keypad-access'),
  thresholdPanel: null,
  previewSimSlider: {
    label: 'Keypad entry',
    min: 0,
    max: 100,
    lowLabel: 'Wrong',
    highLabel: 'Correct (#)',
    defaultValue: 80,
  },
  getSimBehavior: (blocks) => {
    const types = loopTypes(blocks);
    return {
      hasRead: types.includes('READ_KEYPAD'),
      hasIfDry: types.includes('IF_PASSWORD_OK') || types.includes('IF_HASH'),
      hasLedOn: types.includes('LCD_GRANTED'),
      hasOledDry: types.includes('LCD_GRANTED'),
      hasElseWet: types.includes('LCD_DENIED') || types.includes('ELSE'),
    };
  },
  isSimEffective: (b) => Boolean(b.hasRead && b.hasIfDry && b.hasLedOn),
  blocksToCode,
  validate: validatePasswordProgram,
  successMessage: '✅ Correct! Password authentication program matches the coding section.',
  hint:
    'VARIABLES (any order) → LCD begin + prompt → READ_KEYPAD → If key → If # → If password OK → Granted → Else Denied → End If → (Wait 2s + Reset optional) → Else If * → Clear → Else append → End If',
  completedSolution: {
    variables: CORRECT_VARIABLES,
    setup: CORRECT_SETUP,
    loop: CORRECT_LOOP,
  },
  persistProgram: savePasswordProgram,
  clearProgram: clearPasswordProgram,
  loadProgram: () => {
    const saved = loadPasswordProgram();
    return saved;
  },
};
