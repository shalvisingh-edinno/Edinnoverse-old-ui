/* Arduino Variables flyout — Create Variable, then Set + Var: reporter per name. */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';

const C_VAR = '#FF6680';

let _blocksRegistered = false;

function listScalarVariables(workspace) {
  try {
    const map = workspace.getVariableMap?.();
    if (map?.getVariablesOfType) return map.getVariablesOfType('') || [];
  } catch (_) { /* fall through */ }
  try {
    if (typeof workspace.getVariablesOfType === 'function') {
      return workspace.getVariablesOfType('') || [];
    }
  } catch (_) { /* fall through */ }
  try {
    return (workspace.getAllVariables?.() || []).filter((v) => {
      const t = typeof v.getType === 'function' ? v.getType() : (v.type ?? '');
      return !t;
    });
  } catch (_) {
    return [];
  }
}

function refreshVariablesFlyout(workspace) {
  try {
    workspace.getToolbox()?.refreshSelection?.();
  } catch (_) { /* ignore */ }
}

function varName(variable) {
  return typeof variable.getName === 'function' ? variable.getName() : variable.name;
}

function varId(variable) {
  return typeof variable.getId === 'function' ? variable.getId() : variable.id;
}

function varFieldState(variable) {
  return {
    id: varId(variable),
    name: varName(variable),
    type: '',
  };
}

function blockVarText(block) {
  return block.getField('VAR')?.getText?.() || 'item';
}

function blockVarId(block) {
  return block.getFieldValue('VAR');
}

function sanitize(name) {
  const cleaned = String(name).replace(/[^a-zA-Z0-9_]/g, '_');
  return /^[a-zA-Z_]/.test(cleaned) ? cleaned : `_${cleaned}`;
}

/** Register Set / Var: blocks. */
export function registerArduinoVariableBlocks() {
  if (_blocksRegistered) return;
  _blocksRegistered = true;

  Blockly.Blocks.arduino_var_set = {
    init() {
      this.jsonInit({
        message0: 'Set %1 to %2',
        args0: [
          { type: 'field_variable', name: 'VAR', variableTypes: [''], defaultType: '' },
          { type: 'input_value', name: 'VALUE' },
        ],
        previousStatement: null,
        nextStatement: null,
        colour: C_VAR,
        tooltip: 'Assign a value to this variable.',
        inputsInline: true,
      });
    },
  };

  Blockly.Blocks.arduino_var_get = {
    init() {
      this.jsonInit({
        message0: 'Var: %1',
        args0: [
          { type: 'field_variable', name: 'VAR', variableTypes: [''], defaultType: '' },
        ],
        output: null,
        colour: C_VAR,
        tooltip: 'The current value of this variable.',
      });
    },
  };

  javascriptGenerator.forBlock.arduino_var_set = (block, generator) => {
    const name = generator.getVariableName(blockVarId(block));
    const value = generator.valueToCode(block, 'VALUE', Order.ASSIGNMENT) || '0';
    return `${name} = ${value};\n`;
  };

  javascriptGenerator.forBlock.arduino_var_get = (block, generator) => {
    const name = generator.getVariableName(blockVarId(block));
    return [name, Order.ATOMIC];
  };
}

export const ARDUINO_VAR_GEN = {
  arduino_var_set(b) {
    return `${sanitize(blockVarText(b))} = 0;\n`;
  },
  arduino_var_get(b) {
    return [sanitize(blockVarText(b)), 0];
  },
};

export function patchArduinoVarGens(valueToArduino) {
  ARDUINO_VAR_GEN.arduino_var_set = (b) =>
    `${sanitize(blockVarText(b))} = ${valueToArduino(b, 'VALUE')};\n`;
}

/**
 * Build flyout as Blockly-13 JSON (more reliable than raw XML nodes).
 * For each variable: Set [name] to … and Var: [name].
 */
function buildArduinoVariablesFlyout(workspace) {
  const contents = [
    {
      kind: 'button',
      text: 'Create Variable',
      callbackkey: 'ARDUINO_CREATE_VARIABLE',
    },
  ];

  const vars = listScalarVariables(workspace).slice();
  if (typeof Blockly.Variables.compareByName === 'function') {
    vars.sort(Blockly.Variables.compareByName);
  }

  vars.forEach((v) => {
    const field = varFieldState(v);
    contents.push({
      kind: 'block',
      type: 'arduino_var_set',
      gap: 8,
      fields: { VAR: field },
      inputs: {
        VALUE: {
          shadow: { type: 'math_number', fields: { NUM: 0 } },
        },
      },
    });
    contents.push({
      kind: 'block',
      type: 'arduino_var_get',
      gap: 20,
      fields: { VAR: field },
    });
  });

  return contents;
}

export function registerArduinoVariablesCategory(workspace) {
  if (!workspace) return;
  registerArduinoVariableBlocks();

  workspace.registerButtonCallback('ARDUINO_CREATE_VARIABLE', () => {
    Blockly.Variables.createVariableButtonHandler(
      workspace,
      (name) => {
        if (name) refreshVariablesFlyout(workspace);
      },
      '',
    );
  });

  workspace.registerToolboxCategoryCallback('ARDUINO_VARIABLE', (ws) => {
    try {
      return buildArduinoVariablesFlyout(ws);
    } catch (err) {
      console.warn('[BlockyCode] Arduino Variables flyout failed:', err);
      return [
        {
          kind: 'button',
          text: 'Create Variable',
          callbackkey: 'ARDUINO_CREATE_VARIABLE',
        },
      ];
    }
  });

  if (!workspace.__arduinoVarListener) {
    workspace.__arduinoVarListener = true;
    workspace.addChangeListener((e) => {
      if (
        e.type === Blockly.Events.VAR_CREATE ||
        e.type === Blockly.Events.VAR_DELETE ||
        e.type === Blockly.Events.VAR_RENAME
      ) {
        /* Defer so the new variable is in the map before the flyout rebuilds. */
        setTimeout(() => refreshVariablesFlyout(workspace), 0);
      }
    });
  }
}
