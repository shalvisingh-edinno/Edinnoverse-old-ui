/* Scratch-style Variables + Lists (data_*) blocks and Variables flyout callback.
   Matches Scratch 3.0: one orange Variables category with Make a Variable / Make a List. */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { showVariable } from '../engine/runtime.js';

const C_VAR = '#FF8C1A';
const C_LIST = '#FF8C1A';
const LIST_TYPE = 'List';

let _registered = false;

function listField() {
  return {
    type: 'field_variable',
    name: 'LIST',
    variableTypes: [LIST_TYPE],
    defaultType: LIST_TYPE,
  };
}

function varField() {
  return {
    type: 'field_variable',
    name: 'VAR',
    variableTypes: [''],
    defaultType: '',
  };
}

function listNameExpr(block) {
  const field = block.getField('LIST');
  const name = field ? field.getText() : 'list';
  return JSON.stringify(name);
}

function varNameExpr(block) {
  const field = block.getField('VAR');
  const name = field ? field.getText() : 'item';
  return JSON.stringify(name);
}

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

function listListVariables(workspace) {
  try {
    const map = workspace.getVariableMap?.();
    if (map?.getVariablesOfType) return map.getVariablesOfType(LIST_TYPE) || [];
  } catch (_) { /* fall through */ }
  try {
    if (typeof workspace.getVariablesOfType === 'function') {
      return workspace.getVariablesOfType(LIST_TYPE) || [];
    }
  } catch (_) { /* fall through */ }
  return [];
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

function listFieldState(variable) {
  return {
    id: varId(variable),
    name: varName(variable),
    type: LIST_TYPE,
  };
}

function refreshVariablesFlyout(workspace) {
  try {
    workspace.getToolbox()?.refreshSelection?.();
  } catch (_) { /* ignore */ }
}

export function registerScratchDataBlocks() {
  if (_registered) return;
  _registered = true;

  const JS = javascriptGenerator;
  function defBlock(json) { Blockly.defineBlocksWithJsonArray([json]); }
  function gen(type, fn) { JS.forBlock[type] = fn; }
  function val(g, b, name) { return g.valueToCode(b, name, Order.NONE) || '0'; }

  /* Oval reporter — flyout overlay adds Scratch checkbox to the left. */
  Blockly.Blocks.data_variable = {
    init() {
      this.jsonInit({
        type: 'data_variable',
        message0: '%1',
        args0: [
          { type: 'field_variable', name: 'VAR', variableTypes: [''], defaultType: '' },
        ],
        output: null,
        colour: C_VAR,
        tooltip: 'The value of this variable. Check the box in Variables to show it on the stage.',
      });
    },
  };
  gen('data_variable', (b) => {
    const name = b.getField('VAR')?.getText?.() || 'item';
    return [`getVar(${JSON.stringify(name)})`, Order.FUNCTION_CALL];
  });

  defBlock({
    type: 'data_setvariableto',
    message0: 'set %1 to %2',
    args0: [
      varField(),
      { type: 'input_value', name: 'VALUE' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_VAR,
    inputsInline: true,
    tooltip: 'Set this variable to a value (number, text, or any reporter).',
  });
  gen('data_setvariableto', (b, g) => {
    const name = b.getField('VAR')?.getText?.() || 'item';
    const value = g.valueToCode(b, 'VALUE', Order.NONE) || '0';
    return `setVar(${JSON.stringify(name)}, ${value});\n`;
  });

  defBlock({
    type: 'data_changevariableby',
    message0: 'change %1 by %2',
    args0: [
      varField(),
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_VAR,
    inputsInline: true,
    tooltip: 'Change this variable by a number.',
  });
  gen('data_changevariableby', (b, g) => {
    const name = b.getField('VAR')?.getText?.() || 'item';
    const delta = g.valueToCode(b, 'VALUE', Order.NONE) || '0';
    return `changeVar(${JSON.stringify(name)}, ${delta});\n`;
  });

  defBlock({
    type: 'data_showvariable',
    message0: 'show variable %1',
    args0: [varField()],
    previousStatement: null,
    nextStatement: null,
    colour: C_VAR,
  });
  gen('data_showvariable', (b) => `showVariable(${varNameExpr(b)});\n`);

  defBlock({
    type: 'data_hidevariable',
    message0: 'hide variable %1',
    args0: [varField()],
    previousStatement: null,
    nextStatement: null,
    colour: C_VAR,
  });
  gen('data_hidevariable', (b) => `hideVariable(${varNameExpr(b)});\n`);

  defBlock({
    type: 'data_addtolist',
    message0: 'add %1 to %2',
    args0: [
      { type: 'input_value', name: 'ITEM' },
      listField(),
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_addtolist', (b, g) => `listAdd(${listNameExpr(b)}, ${val(g, b, 'ITEM')});\n`);

  defBlock({
    type: 'data_deleteoflist',
    message0: 'delete %1 of %2',
    args0: [
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      listField(),
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_deleteoflist', (b, g) => `listDelete(${listNameExpr(b)}, ${val(g, b, 'INDEX')});\n`);

  defBlock({
    type: 'data_deletealloflist',
    message0: 'delete all of %1',
    args0: [listField()],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_deletealloflist', (b) => `listDeleteAll(${listNameExpr(b)});\n`);

  defBlock({
    type: 'data_insertatlist',
    message0: 'insert %1 at %2 of %3',
    args0: [
      { type: 'input_value', name: 'ITEM' },
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      listField(),
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_insertatlist', (b, g) =>
    `listInsert(${listNameExpr(b)}, ${val(g, b, 'INDEX')}, ${val(g, b, 'ITEM')});\n`);

  defBlock({
    type: 'data_replaceitemoflist',
    message0: 'replace item %1 of %2 with %3',
    args0: [
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      listField(),
      { type: 'input_value', name: 'ITEM' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_replaceitemoflist', (b, g) =>
    `listReplace(${listNameExpr(b)}, ${val(g, b, 'INDEX')}, ${val(g, b, 'ITEM')});\n`);

  defBlock({
    type: 'data_itemoflist',
    message0: 'item %1 of %2',
    args0: [
      { type: 'input_value', name: 'INDEX', check: 'Number' },
      listField(),
    ],
    output: null,
    colour: C_LIST,
  });
  gen('data_itemoflist', (b, g) =>
    [`listItem(${listNameExpr(b)}, ${val(g, b, 'INDEX')})`, Order.FUNCTION_CALL]);

  defBlock({
    type: 'data_itemnumoflist',
    message0: 'item # of %1 in %2',
    args0: [
      { type: 'input_value', name: 'ITEM' },
      listField(),
    ],
    output: 'Number',
    colour: C_LIST,
  });
  gen('data_itemnumoflist', (b, g) =>
    [`listItemNum(${listNameExpr(b)}, ${val(g, b, 'ITEM')})`, Order.FUNCTION_CALL]);

  defBlock({
    type: 'data_lengthoflist',
    message0: 'length of %1',
    args0: [listField()],
    output: 'Number',
    colour: C_LIST,
  });
  gen('data_lengthoflist', (b) =>
    [`listLength(${listNameExpr(b)})`, Order.FUNCTION_CALL]);

  defBlock({
    type: 'data_listcontainsitem',
    message0: '%1 contains %2?',
    args0: [
      listField(),
      { type: 'input_value', name: 'ITEM' },
    ],
    output: 'Boolean',
    colour: C_LIST,
  });
  gen('data_listcontainsitem', (b, g) =>
    [`listContains(${listNameExpr(b)}, ${val(g, b, 'ITEM')})`, Order.FUNCTION_CALL]);

  defBlock({
    type: 'data_showlist',
    message0: 'show list %1',
    args0: [listField()],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_showlist', (b) => `showList(${listNameExpr(b)});\n`);

  defBlock({
    type: 'data_hidelist',
    message0: 'hide list %1',
    args0: [listField()],
    previousStatement: null,
    nextStatement: null,
    colour: C_LIST,
  });
  gen('data_hidelist', (b) => `hideList(${listNameExpr(b)});\n`);
}

/** Blockly-13 JSON flyout — same reliability pattern as Arduino Variables. */
function buildScratchVariablesFlyout(workspace) {
  const contents = [
    {
      kind: 'button',
      text: 'Make a Variable',
      callbackkey: 'SCRATCH_CREATE_VARIABLE',
    },
    {
      kind: 'button',
      text: 'Make a List',
      callbackkey: 'SCRATCH_CREATE_LIST',
    },
  ];

  const vars = listScalarVariables(workspace).slice();
  if (typeof Blockly.Variables.compareByName === 'function') {
    vars.sort(Blockly.Variables.compareByName);
  }

  if (vars.length) {
    /* Reporter + checkbox for each variable (directly under Make a Variable). */
    vars.forEach((v) => {
      contents.push({
        kind: 'block',
        type: 'data_variable',
        gap: 8,
        fields: {
          VAR: varFieldState(v),
        },
      });
    });

    const first = varFieldState(vars[0]);

    contents.push({
      kind: 'block',
      type: 'data_setvariableto',
      gap: 12,
      fields: { VAR: first },
      inputs: {
        VALUE: {
          shadow: { type: 'math_number', fields: { NUM: 0 } },
        },
      },
    });

    contents.push({
      kind: 'block',
      type: 'data_changevariableby',
      gap: 12,
      fields: { VAR: first },
      inputs: {
        VALUE: {
          shadow: { type: 'math_number', fields: { NUM: 1 } },
        },
      },
    });

    contents.push({
      kind: 'block',
      type: 'data_showvariable',
      gap: 8,
      fields: { VAR: first },
    });

    contents.push({
      kind: 'block',
      type: 'data_hidevariable',
      gap: 24,
      fields: { VAR: first },
    });
  }

  const lists = listListVariables(workspace).slice();
  if (typeof Blockly.Variables.compareByName === 'function') {
    lists.sort(Blockly.Variables.compareByName);
  }

  if (lists.length) {
    const first = listFieldState(lists[0]);

    contents.push({
      kind: 'block',
      type: 'data_addtolist',
      fields: { LIST: first },
      inputs: {
        ITEM: { shadow: { type: 'text', fields: { TEXT: 'thing' } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_deleteoflist',
      fields: { LIST: first },
      inputs: {
        INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_deletealloflist',
      fields: { LIST: first },
    });
    contents.push({
      kind: 'block',
      type: 'data_insertatlist',
      fields: { LIST: first },
      inputs: {
        ITEM: { shadow: { type: 'text', fields: { TEXT: 'thing' } } },
        INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_replaceitemoflist',
      fields: { LIST: first },
      inputs: {
        INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
        ITEM: { shadow: { type: 'text', fields: { TEXT: 'thing' } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_itemoflist',
      fields: { LIST: first },
      inputs: {
        INDEX: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_itemnumoflist',
      fields: { LIST: first },
      inputs: {
        ITEM: { shadow: { type: 'text', fields: { TEXT: 'thing' } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_lengthoflist',
      fields: { LIST: first },
    });
    contents.push({
      kind: 'block',
      type: 'data_listcontainsitem',
      fields: { LIST: first },
      inputs: {
        ITEM: { shadow: { type: 'text', fields: { TEXT: 'thing' } } },
      },
    });
    contents.push({
      kind: 'block',
      type: 'data_showlist',
      fields: { LIST: first },
    });
    contents.push({
      kind: 'block',
      type: 'data_hidelist',
      fields: { LIST: first },
    });
  }

  return contents;
}

/** Safe Scratch Variables flyout — never throws into Blockly (that kills all categories). */
export function registerScratchVariablesCategory(workspace) {
  if (!workspace) return;
  registerScratchDataBlocks();

  workspace.registerButtonCallback('SCRATCH_CREATE_VARIABLE', () => {
    Blockly.Variables.createVariableButtonHandler(
      workspace,
      (name) => {
        if (name) {
          showVariable(name);
          refreshVariablesFlyout(workspace);
        }
      },
      '',
    );
  });
  workspace.registerButtonCallback('SCRATCH_CREATE_LIST', () => {
    Blockly.Variables.createVariableButtonHandler(
      workspace,
      (name) => {
        if (name) refreshVariablesFlyout(workspace);
      },
      LIST_TYPE,
    );
  });

  workspace.registerToolboxCategoryCallback('SCRATCH_VARIABLE', (ws) => {
    try {
      return buildScratchVariablesFlyout(ws);
    } catch (err) {
      console.warn('[BlockyCode] Variables flyout failed:', err);
      return [
        {
          kind: 'button',
          text: 'Make a Variable',
          callbackkey: 'SCRATCH_CREATE_VARIABLE',
        },
        {
          kind: 'button',
          text: 'Make a List',
          callbackkey: 'SCRATCH_CREATE_LIST',
        },
      ];
    }
  });

  if (!workspace.__scratchVarListener) {
    workspace.__scratchVarListener = true;
    workspace.addChangeListener((e) => {
      if (
        e.type === Blockly.Events.VAR_CREATE
        || e.type === Blockly.Events.VAR_DELETE
        || e.type === Blockly.Events.VAR_RENAME
      ) {
        setTimeout(() => refreshVariablesFlyout(workspace), 0);
      }
    });
  }
}
