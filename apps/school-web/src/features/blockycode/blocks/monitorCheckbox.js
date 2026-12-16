/* Scratch-style flyout checkboxes + stage monitor wiring.
   Checkboxes are SVG nodes on each flyout block (scroll with the flyout).
   Stage values are an HTML overlay on the stage canvas host. */
import * as Blockly from 'blockly';
import {
  setStageMonitor, hideStageMonitor, isStageMonitorVisible,
  getActiveSpriteLabel, getSpritePropValue, getStageSenseValue,
  renderStage, showVariable, hideVariable, getVar,
} from '../engine/runtime.js';
import { syncStageMonitorDom } from '../engine/stageMonitors.js';

/** @type {Map<string, (block: Blockly.Block) => { id: string, label: string, colour: string, getValue: () => unknown }>} */
const MONITOR_SPECS = new Map();

const C_MOTION = '#4C97FF';
const C_LOOKS = '#9966FF';
const C_SOUND = '#CF63CF';
const C_SENSING = '#5CB1D6';
const C_VAR = '#FF8C1A';
const SVG_NS = 'http://www.w3.org/2000/svg';
const CB_SIZE = 16;
const CB_GAP = 8; /* space between checkbox and block */

export function spriteMonitor(prop, label, colour) {
  return () => {
    const sprite = getActiveSpriteLabel();
    return {
      id: `sprite:${sprite}:${prop}`,
      label: `${sprite}: ${label}`,
      colour,
      getValue: () => getSpritePropValue(prop),
    };
  };
}

export function stageMonitor(id, label, colour, kind) {
  return () => ({
    id: `stage:${id}`,
    label,
    colour,
    getValue: () => getStageSenseValue(kind || id),
  });
}

export function registerMonitorBlock(type, monitorFactory) {
  MONITOR_SPECS.set(type, monitorFactory);
}

export function getMonitorSpecForBlock(block) {
  if (!block) return null;
  const factory = MONITOR_SPECS.get(block.type);
  if (!factory) return null;
  try {
    return factory(block);
  } catch (_) {
    return null;
  }
}

export function registerBuiltinMonitorBlocks() {
  registerMonitorBlock('motion_get_x', spriteMonitor('x', 'x position', C_MOTION));
  registerMonitorBlock('motion_get_y', spriteMonitor('y', 'y position', C_MOTION));
  registerMonitorBlock('motion_get_direction', spriteMonitor('dir', 'direction', C_MOTION));

  registerMonitorBlock('looks_costume_number_name', (block) => {
    const prop = block.getFieldValue('PROPERTY') || 'number';
    if (prop === 'number') return spriteMonitor('costumeIndex', 'costume number', C_LOOKS)();
    return spriteMonitor('costumeName', 'costume name', C_LOOKS)();
  });
  registerMonitorBlock('looks_backdrop_number_name', (block) => {
    const prop = block.getFieldValue('PROPERTY') || 'number';
    if (prop === 'number') {
      return {
        id: 'stage:backdrop-number',
        label: 'backdrop number',
        colour: C_LOOKS,
        getValue: () => getStageSenseValue('backdropNumber'),
      };
    }
    return {
      id: 'stage:backdrop-name',
      label: 'backdrop name',
      colour: C_LOOKS,
      getValue: () => getStageSenseValue('backdropName'),
    };
  });
  registerMonitorBlock('looks_size', spriteMonitor('size', 'size', C_LOOKS));
  registerMonitorBlock('sound_get_volume', spriteMonitor('volume', 'volume', C_SOUND));

  registerMonitorBlock('sensing_answer', stageMonitor('answer', 'answer', C_SENSING, 'answer'));
  registerMonitorBlock('sensing_loudness', stageMonitor('loudness', 'loudness', C_SENSING, 'loudness'));
  registerMonitorBlock('sensing_timer', stageMonitor('timer', 'timer', C_SENSING, 'timer'));
  registerMonitorBlock('sensing_current', (block) => {
    const unit = block.getFieldValue('CURRENTMENU') || 'year';
    const labels = {
      year: 'year', month: 'month', date: 'date', dayofweek: 'day of week',
      hour: 'hour', minute: 'minute', second: 'second',
    };
    return {
      id: `stage:current-${unit}`,
      label: labels[unit] || unit,
      colour: C_SENSING,
      getValue: () => getStageSenseValue(unit),
    };
  });
  registerMonitorBlock('sensing_username', stageMonitor('username', 'username', C_SENSING, 'username'));
  registerMonitorBlock('sensing_online', stageMonitor('online', 'online', C_SENSING, 'online'));

  registerMonitorBlock('data_variable', (block) => {
    const name = block.getField('VAR')?.getText?.() || 'item';
    return {
      id: `var:${name}`,
      label: name,
      colour: C_VAR,
      getValue: () => getVar(name),
    };
  });
}

function setMonitorFromBlock(block, on) {
  if (block.type === 'data_variable') {
    const name = block.getField('VAR')?.getText?.() || 'item';
    if (on) showVariable(name);
    else hideVariable(name);
  } else {
    const spec = getMonitorSpecForBlock(block);
    if (!spec?.id) return;
    if (on) setStageMonitor(spec.id, { ...spec, visible: true });
    else hideStageMonitor(spec.id);
  }
  try { renderStage(); } catch (_) { /* ignore */ }
  try { syncStageMonitorDom(); } catch (_) { /* ignore */ }
}

function isCheckedForBlock(block) {
  if (block.type === 'data_variable') {
    const name = block.getField('VAR')?.getText?.() || 'item';
    return isStageMonitorVisible(`var:${name}`);
  }
  const spec = getMonitorSpecForBlock(block);
  return !!(spec && isStageMonitorVisible(spec.id));
}

function paintCheckbox(g, checked, colour) {
  const rect = g.querySelector('rect');
  const mark = g.querySelector('path');
  if (!rect || !mark) return;
  if (checked) {
    rect.setAttribute('fill', colour || C_MOTION);
    rect.setAttribute('stroke', colour || C_MOTION);
    mark.setAttribute('stroke', '#ffffff');
    mark.setAttribute('opacity', '1');
  } else {
    rect.setAttribute('fill', '#ffffff');
    rect.setAttribute('stroke', '#888888');
    mark.setAttribute('opacity', '0');
  }
}

function ensureSvgCheckbox(block) {
  const root = block.getSvgRoot?.();
  if (!root) return null;

  let g = root.querySelector(':scope > .scratch-mon-cb');
  if (!g) {
    g = document.createElementNS(SVG_NS, 'g');
    g.classList.add('scratch-mon-cb');
    g.style.cursor = 'pointer';

    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('width', String(CB_SIZE));
    rect.setAttribute('height', String(CB_SIZE));
    rect.setAttribute('rx', '3');
    rect.setAttribute('ry', '3');
    rect.setAttribute('stroke-width', '2');
    g.appendChild(rect);

    const mark = document.createElementNS(SVG_NS, 'path');
    mark.setAttribute('d', 'M3.5 8.2l2.8 2.8 6.2-6.2');
    mark.setAttribute('fill', 'none');
    mark.setAttribute('stroke-width', '2.2');
    mark.setAttribute('stroke-linecap', 'round');
    mark.setAttribute('stroke-linejoin', 'round');
    g.appendChild(mark);

    /* Put on top so hits land on the checkbox, not the block. */
    root.appendChild(g);

    /* Single-shot toggle: pointerdown + mousedown both fire on one press
       in some browsers; ignore the duplicate within a short window. */
    let lastToggleAt = 0;
    const onToggle = (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      const now = performance.now();
      if (now - lastToggleAt < 250) return;
      lastToggleAt = now;
      const next = !isCheckedForBlock(block);
      setMonitorFromBlock(block, next);
      const colour = getMonitorSpecForBlock(block)?.colour || C_MOTION;
      paintCheckbox(g, next, colour);
    };
    g.addEventListener('pointerdown', onToggle, true);
  }

  const hw = block.getHeightWidth?.() || { height: 32 };
  const y = Math.max(0, (hw.height - CB_SIZE) / 2);
  g.setAttribute('transform', `translate(${-(CB_SIZE + CB_GAP)}, ${y})`);

  const checked = isCheckedForBlock(block);
  const colour = getMonitorSpecForBlock(block)?.colour || C_MOTION;
  paintCheckbox(g, checked, colour);
  return g;
}

function clearOrphanCheckboxes(flyoutWs, keepIds) {
  const blocks = flyoutWs.getAllBlocks?.(false) || [];
  blocks.forEach((block) => {
    if (keepIds.has(block.id)) return;
    const root = block.getSvgRoot?.();
    root?.querySelectorAll(':scope > .scratch-mon-cb').forEach((n) => n.remove());
  });
}

/**
 * Attach/update SVG checkboxes on monitorable flyout reporters.
 * They live on the block SVG so they scroll with the flyout (never under the scrollbar).
 */
export function syncFlyoutMonitorCheckboxes(workspace) {
  if (!workspace) return;
  const flyout = workspace.getFlyout?.();
  if (!flyout || flyout.isVisible?.() === false) return;
  const flyoutWs = flyout.getWorkspace?.();
  if (!flyoutWs) return;

  /* Widen left gutter so checkboxes left of blocks are not clipped. */
  tryWidenFlyoutGutter(flyout);

  const keep = new Set();
  const blocks = flyoutWs.getTopBlocks?.(false) || [];
  blocks.forEach((block) => {
    if (!MONITOR_SPECS.has(block.type)) return;
    if (!block.isInFlyout) return;
    /* One-time nudge so left-side checkbox isn’t clipped by the flyout edge. */
    if (!block.__monitorNudged) {
      try {
        block.moveBy(28, 0);
        block.__monitorNudged = true;
      } catch (_) { /* ignore */ }
    }
    ensureSvgCheckbox(block);
    keep.add(block.id);
  });
  clearOrphanCheckboxes(flyoutWs, keep);
}

function tryWidenFlyoutGutter(flyout) {
  if (!flyout) return;
  try {
    let changed = false;
    if (typeof flyout.MARGIN === 'number' && flyout.MARGIN < 32) {
      flyout.MARGIN = 32;
      changed = true;
    }
    /* Some Blockly builds use these names instead. */
    if (typeof flyout.tabWidth_ === 'number') { /* ignore */ }
    if (changed || !flyout.__monitorGutterDone) {
      flyout.__monitorGutterDone = true;
      if (typeof flyout.reflow === 'function') flyout.reflow();
      else if (typeof flyout.position === 'function') flyout.position();
    }
  } catch (_) { /* ignore */ }
}

/** Keep checkboxes synced when the toolbox / flyout changes. */
export function attachFlyoutMonitorCheckboxSync(workspace) {
  if (!workspace || workspace.__monitorCbSync) return;
  workspace.__monitorCbSync = true;
  registerBuiltinMonitorBlocks();

  let scheduled = 0;
  const refresh = () => {
    if (scheduled) return;
    scheduled = requestAnimationFrame(() => {
      scheduled = 0;
      syncFlyoutMonitorCheckboxes(workspace);
      syncStageMonitorDom();
    });
  };

  workspace.addChangeListener((e) => {
    if (
      e.type === Blockly.Events.TOOLBOX_ITEM_SELECT
      || e.type === Blockly.Events.FINISHED_LOADING
      || e.type === Blockly.Events.VAR_CREATE
      || e.type === Blockly.Events.VAR_DELETE
      || e.type === Blockly.Events.VAR_RENAME
      || e.type === Blockly.Events.BLOCK_CHANGE
      || e.type === Blockly.Events.VIEWPORT_CHANGE
    ) {
      refresh();
    }
  });

  const flyout = workspace.getFlyout?.();
  const flyoutWs = flyout?.getWorkspace?.();
  if (flyoutWs) {
    flyoutWs.addChangeListener((e) => {
      /* Ignore move events we cause while nudging checkboxes into place. */
      if (e.type === Blockly.Events.BLOCK_MOVE && e.reason?.includes?.('drag')) {
        /* still refresh after user scroll/drag in flyout */
      }
      refresh();
    });
  }

  tryWidenFlyoutGutter(flyout);

  const toolboxEl = workspace.getToolbox?.()?.HtmlDiv;
  toolboxEl?.addEventListener('click', () => setTimeout(refresh, 40));
  toolboxEl?.addEventListener('pointerup', () => setTimeout(refresh, 40));

  setTimeout(refresh, 80);
  setTimeout(refresh, 300);
  setTimeout(refresh, 800);
}

/**
 * Define a plain reporter (no in-block checkbox). Flyout SVG overlay adds the box.
 */
export function defMonitorReporter(_defFn, _genFnUnused, {
  type,
  message0,
  args0 = [],
  output = 'Number',
  colour,
  tooltip,
  monitor,
  gen,
  genFn,
}) {
  let msg = message0;
  const args = args0.slice();
  if (msg.startsWith('%1 ')) msg = msg.slice(3);

  Blockly.Blocks[type] = {
    init() {
      this.jsonInit({
        type,
        message0: msg,
        args0: args,
        output,
        colour,
        tooltip,
      });
    },
  };

  if (monitor) {
    registerMonitorBlock(type, typeof monitor === 'function' ? monitor : () => monitor);
  }
  if (gen && genFn) gen(type, genFn);
}
