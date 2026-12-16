/* Scratch-style "My Blocks": a define hat, a matching call block and argument
   reporters. A block's shape is a list of parts:
     { kind: 'label', text } | { kind: 'text' | 'boolean', name, id }
   and its proccode (e.g. "jump %s high %b") identifies it at runtime. */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { openMakeBlockDialog } from './makeBlockDialog.js';

export const MY_BLOCK_DEFINITION_TYPE = 'myblocks_definition';
const DEF = MY_BLOCK_DEFINITION_TYPE;
const CALL = 'myblocks_call';
const ARG = 'myblocks_argument';
const ARG_BOOL = 'myblocks_argument_boolean';
const PROTO = 'myblocks_prototype';
const TEXT_INPUT = 'myblocks_text_input';
const PROTO_CHECK = 'MyBlockPrototype';
const COLOUR = '#FF6680';
const PROTO_FILL = '#FF4D6A';
const PROTO_BORDER = '#E6405C';
const ARG_SHADOW_FILL = '#FF8399';
/** Zelos output shape constant for a square-cornered reporter. */
const OUTPUT_SHAPE_SQUARE = 3;

let _registered = false;

const isArg = (p) => p.kind === 'text' || p.kind === 'boolean';

export function proccodeOf(parts) {
  return (parts || [])
    .map((p) => (p.kind === 'label' ? p.text : p.kind === 'boolean' ? '%b' : '%s'))
    .join(' ');
}

function newArgId() {
  return Math.random().toString(36).slice(2, 10);
}

function normaliseParts(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((p) => {
      if (!p || typeof p !== 'object') return null;
      if (p.kind === 'label') return { kind: 'label', text: String(p.text ?? '') };
      if (isArg(p)) return { kind: p.kind, name: String(p.name ?? ''), id: String(p.id || newArgId()) };
      return null;
    })
    .filter(Boolean);
}

function cloneParts(parts) {
  return parts.map((p) => ({ ...p }));
}

/** Shared mutation (de)serialisation for the define and call blocks. */
const SHAPE_MIXIN = {
  saveExtraState() {
    return { parts: cloneParts(this.parts_), warp: !!this.warp_ };
  },
  loadExtraState(state) {
    this.parts_ = normaliseParts(state && state.parts);
    this.warp_ = !!(state && state.warp);
    this.updateShape_();
  },
  mutationToDom() {
    const m = Blockly.utils.xml.createElement('mutation');
    m.setAttribute('parts', JSON.stringify(this.parts_));
    m.setAttribute('warp', String(!!this.warp_));
    return m;
  },
  domToMutation(m) {
    let parts = [];
    try { parts = JSON.parse(m.getAttribute('parts') || '[]'); } catch (_) { /* ignore */ }
    this.loadExtraState({ parts, warp: m.getAttribute('warp') === 'true' });
  },
  getMyBlockPrototype() {
    return { proccode: proccodeOf(this.parts_), warp: !!this.warp_, parts: cloneParts(this.parts_) };
  },
};

/** Shadows are painted with colourSecondary; pin the Scratch pinks instead of Blockly's auto shade. */
function tintShadow(block, fill) {
  if (!block.style) return;
  block.style = { ...block.style, colourSecondary: fill, colourTertiary: PROTO_BORDER };
  try {
    block.pathObject?.setStyle?.(block.style);
    if (block.rendered) block.applyColour();
  } catch (_) { /* ignore */ }
}

function withShadowTint(fill) {
  return {
    setColour(colour) {
      Object.getPrototypeOf(this).setColour.call(this, colour);
      tintShadow(this, fill);
    },
    setStyle(name) {
      Object.getPrototypeOf(this).setStyle.call(this, name);
      tintShadow(this, fill);
    },
  };
}

/** Blockly sizes flyout buttons to their text; widen "Make a Block" like Scratch's. */
function widenMakeBlockButton(workspace) {
  const root = workspace.getInjectionDiv?.() || document;
  const flyout = workspace.getToolbox?.()?.getFlyout?.();
  const buttons = (flyout?.getContents?.() || [])
    .map((item) => item.getElement?.())
    .filter((el) => el && typeof el.getSvgRoot === 'function');
  let widened = false;
  root.querySelectorAll('.myblocks-make-button').forEach((group) => {
    const rects = group.querySelectorAll('rect');
    const text = group.querySelector('text');
    if (!rects.length || !text || group.dataset.widened) return;
    const w = Number(rects[0].getAttribute('width')) || 0;
    const h = Number(rects[0].getAttribute('height')) || 0;
    const width = Math.max(w, 170);
    const height = Math.max(h, 36);
    rects.forEach((r) => {
      r.setAttribute('width', String(width));
      r.setAttribute('height', String(height));
    });
    text.setAttribute('x', String(width / 2));
    text.setAttribute('y', String((Number(text.getAttribute('y')) || 0) + (height - h) / 2));
    group.dataset.widened = '1';
    const button = buttons.find((el) => el.getSvgRoot() === group);
    if (button) {
      button.width = width;
      button.height = height;
    }
    widened = true;
  });
  // The flyout sized itself to the narrow button; re-measure so the wide one isn't clipped.
  if (widened) {
    try {
      flyout?.reflow?.();
    } catch (_) { /* ignore */ }
  }
}

function findDefinition(workspace, proccode) {
  if (!workspace) return null;
  return workspace.getBlocksByType(DEF, false).find((b) => proccodeOf(b.parts_) === proccode) || null;
}

function refreshMyBlocksFlyout(workspace) {
  try {
    workspace.getToolbox()?.refreshSelection?.();
  } catch (_) { /* ignore */ }
}

function fireMutationChange(block, apply) {
  const before = Blockly.Xml.domToText(block.mutationToDom());
  apply();
  const after = Blockly.Xml.domToText(block.mutationToDom());
  if (before === after) return;
  try {
    const ChangeEvent = Blockly.Events.get(Blockly.Events.BLOCK_CHANGE);
    Blockly.Events.fire(new ChangeEvent(block, 'mutation', null, before, after));
  } catch (_) { /* ignore */ }
}

function editMyBlock(defBlock) {
  const workspace = defBlock.workspace;
  const oldProccode = proccodeOf(defBlock.parts_);
  openMakeBlockDialog({
    title: 'Edit Block',
    initial: { parts: cloneParts(defBlock.parts_), warp: !!defBlock.warp_ },
    isTaken: (parts) => {
      const other = findDefinition(workspace, proccodeOf(parts));
      return !!other && other !== defBlock;
    },
    onOk: ({ parts, warp }) => {
      const oldNames = new Map(defBlock.parts_.filter(isArg).map((p) => [p.id, p.name]));
      Blockly.Events.setGroup(true);
      try {
        fireMutationChange(defBlock, () => defBlock.loadExtraState({ parts, warp }));
        workspace.getBlocksByType(CALL, false)
          .filter((b) => proccodeOf(b.parts_) === oldProccode)
          .forEach((b) => fireMutationChange(b, () => b.loadExtraState({ parts, warp })));
        parts.filter(isArg).forEach((p) => {
          const oldName = oldNames.get(p.id);
          if (!oldName || oldName === p.name) return;
          defBlock.getDescendants(false)
            .filter((b) => !b.isShadow() && (b.type === ARG || b.type === ARG_BOOL) && b.getFieldValue('VALUE') === oldName)
            .forEach((b) => b.setFieldValue(p.name, 'VALUE'));
        });
      } finally {
        Blockly.Events.setGroup(false);
      }
      refreshMyBlocksFlyout(workspace);
    },
  });
}

function makeNewBlock(workspace) {
  openMakeBlockDialog({
    title: 'Make a Block',
    isTaken: (parts) => !!findDefinition(workspace, proccodeOf(parts)),
    onOk: ({ parts, warp }) => {
      let x = 80;
      let y = 80;
      try {
        const view = workspace.getMetricsManager().getViewMetrics(true);
        x = view.left + view.width * 0.35;
        y = view.top + 40;
      } catch (_) { /* ignore */ }
      const block = Blockly.serialization.blocks.append(
        { type: DEF, x: Math.round(x), y: Math.round(y), extraState: { parts, warp } },
        workspace,
      );
      try { block.select(); } catch (_) { /* ignore */ }
      refreshMyBlocksFlyout(workspace);
    },
  });
}

export function registerMyBlocks() {
  if (_registered) return;
  _registered = true;

  const JS = javascriptGenerator;

  /* "define" hat holding a Scratch-style prototype: the block's own shape with
     its inputs drawn as argument reporters. */
  Blockly.Blocks[DEF] = {
    ...SHAPE_MIXIN,
    init() {
      this.parts_ = [{ kind: 'label', text: 'block name' }];
      this.warp_ = false;
      this.hat = 'cap';
      this.setColour(COLOUR);
      this.setNextStatement(true);
      this.setInputsInline(true);
      this.appendDummyInput('DEFINE').appendField('define');
      this.appendValueInput('PROTO').setCheck(PROTO_CHECK);
      this.setTooltip('Define what your custom block does. Right-click → Edit to change it.');
      this.updateShape_();
    },
    updateShape_() {
      const input = this.getInput('PROTO');
      if (!input) return;
      input.connection.setShadowState({
        type: PROTO,
        extraState: { parts: cloneParts(this.parts_), warp: !!this.warp_ },
      });
    },
    customContextMenu(options) {
      if (this.isInFlyout) return;
      options.unshift({ text: 'Edit', enabled: true, callback: () => editMyBlock(this) });
    },
  };

  Blockly.Blocks[PROTO] = {
    ...SHAPE_MIXIN,
    init() {
      this.parts_ = [];
      this.warp_ = false;
      this.setColour(COLOUR);
      this.setOutput(true, PROTO_CHECK);
      this.setOutputShape(OUTPUT_SHAPE_SQUARE);
      this.setInputsInline(true);
      this.updateShape_();
    },
    ...withShadowTint(PROTO_FILL),
    updateShape_() {
      this.inputList.slice().forEach((input) => this.removeInput(input.name));
      let labelIndex = 0;
      this.parts_.forEach((p) => {
        if (p.kind === 'label') {
          this.appendDummyInput('LABEL' + labelIndex++).appendField(p.text);
          return;
        }
        this.appendValueInput('ARG_' + p.id).connection.setShadowState({
          type: p.kind === 'boolean' ? ARG_BOOL : ARG,
          fields: { VALUE: p.name },
        });
      });
    },
  };

  Blockly.Blocks[CALL] = {
    ...SHAPE_MIXIN,
    init() {
      this.parts_ = [];
      this.warp_ = false;
      this.setColour(COLOUR);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setInputsInline(true);
      this.setTooltip('Runs your custom block.');
      this.updateShape_();
    },
    updateShape_() {
      const kept = {};
      this.inputList.slice().forEach((input) => {
        const target = input.connection && input.connection.targetBlock();
        if (target && !target.isShadow()) {
          target.unplug(false);
          kept[input.name] = target;
        }
        this.removeInput(input.name);
      });
      let labelIndex = 0;
      this.parts_.forEach((p) => {
        if (p.kind === 'label') {
          this.appendDummyInput('LABEL' + labelIndex++).appendField(p.text);
          return;
        }
        const input = this.appendValueInput('ARG_' + p.id).setCheck(p.kind === 'boolean' ? 'Boolean' : null);
        const target = kept['ARG_' + p.id];
        if (p.kind !== 'boolean') {
          input.connection.setShadowState({ type: TEXT_INPUT, fields: { TEXT: '' } });
        }
        if (target && target.outputConnection) {
          try { input.connection.connect(target.outputConnection); } catch (_) { /* ignore */ }
        }
      });
      if (!this.parts_.length) this.appendDummyInput('LABEL0').appendField('my block');
    },
    customContextMenu(options) {
      if (this.isInFlyout) return;
      const def = findDefinition(this.workspace, proccodeOf(this.parts_));
      if (def) options.unshift({ text: 'Edit', enabled: true, callback: () => editMyBlock(def) });
    },
  };

  const argReporterBlock = (text, output, tooltip) => ({
    init() {
      this.jsonInit({
        message0: '%1',
        args0: [{ type: 'field_label_serializable', name: 'VALUE', text }],
        output,
        colour: COLOUR,
        tooltip,
      });
    },
    ...withShadowTint(ARG_SHADOW_FILL),
  });
  Blockly.Blocks[ARG] = argReporterBlock('number or text', null, 'The value given to this input of your block.');
  Blockly.Blocks[ARG_BOOL] = argReporterBlock('boolean', 'Boolean', 'The true/false value given to this input of your block.');

  Blockly.defineBlocksWithJsonArray([
    {
      /* Single-field shadow so Zelos draws Scratch's plain white oval. */
      type: TEXT_INPUT,
      message0: '%1',
      args0: [{ type: 'field_input', name: 'TEXT', text: '' }],
      output: null,
      colour: COLOUR,
    },
  ]);

  /* The definition body is wrapped by runtime generateCode(). */
  JS.forBlock[DEF] = () => '';
  JS.forBlock[PROTO] = () => ['', Order.ATOMIC];
  JS.forBlock[TEXT_INPUT] = (block) => [JSON.stringify(block.getFieldValue('TEXT') || ''), Order.ATOMIC];

  JS.forBlock[CALL] = function (block, g) {
    const args = block.parts_.filter(isArg).map((p) => {
      const fallback = p.kind === 'boolean' ? 'false' : '""';
      return JSON.stringify(p.name) + ': ' + (g.valueToCode(block, 'ARG_' + p.id, Order.NONE) || fallback);
    });
    return 'await callMyBlock(' + JSON.stringify(proccodeOf(block.parts_)) +
      ', (typeof __me!=="undefined"?__me:_activeSpriteId), {' + args.join(', ') + '});\n';
  };

  const argReporter = (fallback) => function (block) {
    const name = JSON.stringify(block.getFieldValue('VALUE') || '');
    return [
      '((typeof __args!=="undefined"&&__args[' + name + ']!==undefined)?__args[' + name + ']:' + fallback + ')',
      Order.ATOMIC,
    ];
  };
  JS.forBlock[ARG] = argReporter('""');
  JS.forBlock[ARG_BOOL] = argReporter('false');
}

function buildMyBlocksFlyout(workspace) {
  const contents = [
    { kind: 'button', text: 'Make a Block', callbackkey: 'SCRATCH_MAKE_BLOCK', 'web-class': 'myblocks-make-button' },
  ];
  workspace.getBlocksByType(DEF, false).forEach((def) => {
    const parts = cloneParts(def.parts_);
    contents.push({ kind: 'block', type: CALL, extraState: { parts, warp: !!def.warp_ } });
    parts.filter(isArg).forEach((p) => {
      contents.push({
        kind: 'block',
        type: p.kind === 'boolean' ? ARG_BOOL : ARG,
        fields: { VALUE: p.name },
      });
    });
  });
  return contents;
}

/** Scratch "My Blocks" flyout: Make a Block button + one call block per definition. */
export function registerMyBlocksCategory(workspace) {
  if (!workspace) return;
  registerMyBlocks();

  workspace.registerButtonCallback('SCRATCH_MAKE_BLOCK', () => makeNewBlock(workspace));

  workspace.registerToolboxCategoryCallback('SCRATCH_MY_BLOCKS', (ws) => {
    try {
      [0, 60, 250].forEach((ms) => setTimeout(() => widenMakeBlockButton(ws), ms));
      return buildMyBlocksFlyout(ws);
    } catch (err) {
      console.warn('[BlockyCode] My Blocks flyout failed:', err);
      return [{ kind: 'button', text: 'Make a Block', callbackkey: 'SCRATCH_MAKE_BLOCK' }];
    }
  });

  if (!workspace.__myBlocksListener) {
    workspace.__myBlocksListener = true;
    workspace.addChangeListener((e) => {
      const touchesDefinition =
        (e.type === Blockly.Events.BLOCK_DELETE && e.oldJson && e.oldJson.type === DEF)
        || (e.type === Blockly.Events.BLOCK_CREATE && e.json && e.json.type === DEF);
      if (touchesDefinition) setTimeout(() => refreshMyBlocksFlyout(workspace), 0);
    });
  }
}
