/* Scratch 3.0 core blocks + Pen extension — Blockly definitions and JS generators.
   Generated code is eval'd inside engine/runtime.js; bare identifiers resolve there. */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { COSTUME_NAMES, getBackdropDropdownOptions } from '../engine/runtime.js';
import { defMonitorReporter, spriteMonitor, stageMonitor } from './monitorCheckbox.js';

let _registered = false;

const C_MOTION = '#4C97FF';
const C_LOOKS = '#9966FF';
const C_SOUND = '#CF63CF';
const C_EVENTS = '#FFBF00';
const C_CONTROL = '#FFAB19';
const C_SENSING = '#5CB1D6';
const C_OPERATORS = '#59C059';
const C_PEN = '#0FBD8C';

const COSTUME_OPTIONS = COSTUME_NAMES.map(function (n) { return [n, n]; });
function backdropOptions() {
  try {
    return getBackdropDropdownOptions();
  } catch (_) {
    return [['Blank', 'blank'], ['Sky', 'sky'], ['Space', 'space'], ['Underwater', 'underwater'], ['City', 'city']];
  }
}
const SOUND_OPTIONS = [
  ['Meow', 'Meow'],
  ['Cheer', 'Cheer'],
  ['Boing', 'Boing'],
  ['Beep', 'Beep'],
  ['Pop', 'Pop'],
];
const TARGET_OPTIONS = [
  ['random position', '_random_'],
  ['mouse-pointer', '_mouse_'],
  ['Player', 'Player'],
];
const POINT_TARGET_OPTIONS = [
  ['mouse-pointer', '_mouse_'],
  ['Player', 'Player'],
];
const TOUCH_OPTIONS = [
  ['mouse-pointer', '_mouse_'],
  ['edge', '_edge_'],
  ['Player', 'Player'],
];
const KEY_OPTIONS = [
  ['space', 'space'],
  ['up arrow', 'ArrowUp'],
  ['down arrow', 'ArrowDown'],
  ['left arrow', 'ArrowLeft'],
  ['right arrow', 'ArrowRight'],
  ['a', 'a'],
  ['w', 'w'],
  ['s', 's'],
  ['d', 'd'],
  ['enter', 'Enter'],
  ['any', 'any'],
];
const KEY_HAT_OPTIONS = KEY_OPTIONS.filter(function (o) { return o[1] !== 'any'; });
const GRAPHIC_EFFECT_OPTIONS = [
  ['color', 'color'],
  ['fisheye', 'fisheye'],
  ['whirl', 'whirl'],
  ['pixelate', 'pixelate'],
  ['mosaic', 'mosaic'],
  ['brightness', 'brightness'],
  ['ghost', 'ghost'],
];
const SOUND_EFFECT_OPTIONS = [
  ['pitch', 'pitch'],
  ['pan left/right', 'pan'],
];
const PEN_PARAM_OPTIONS = [
  ['color', 'color'],
  ['saturation', 'saturation'],
  ['brightness', 'brightness'],
  ['transparency', 'transparency'],
];
const MATHOP_OPTIONS = [
  ['abs', 'abs'],
  ['floor', 'floor'],
  ['ceiling', 'ceil'],
  ['sqrt', 'sqrt'],
  ['sin', 'sin'],
  ['cos', 'cos'],
  ['tan', 'tan'],
  ['asin', 'asin'],
  ['acos', 'acos'],
  ['atan', 'atan'],
  ['ln', 'log'],
  ['log', 'log10'],
  ['e ^', 'exp'],
  ['10 ^', 'pow10'],
];
const OF_PROPERTY_OPTIONS = [
  ['x position', 'x'],
  ['y position', 'y'],
  ['direction', 'dir'],
  ['costume #', 'costumeIndex'],
  ['costume name', 'costumeName'],
  ['backdrop #', 'backdropIndex'],
  ['backdrop name', 'backdropName'],
  ['size', 'size'],
  ['volume', 'volume'],
];
const OF_OBJECT_OPTIONS = [
  ['Stage', '_stage_'],
  ['Player', 'Player'],
];
const CURRENT_OPTIONS = [
  ['year', 'year'],
  ['month', 'month'],
  ['date', 'date'],
  ['day of week', 'dayofweek'],
  ['hour', 'hour'],
  ['minute', 'minute'],
  ['second', 'second'],
];
const COSTUME_NUMNAME_OPTIONS = [
  ['number', 'number'],
  ['name', 'name'],
];
const BACKDROP_NUMNAME_OPTIONS = [
  ['number', 'number'],
  ['name', 'name'],
];
const FRONT_BACK_OPTIONS = [
  ['front', 'front'],
  ['back', 'back'],
];
const LAYER_DIR_OPTIONS = [
  ['forward', 'forward'],
  ['backward', 'backward'],
];
const DRAG_MODE_OPTIONS = [
  ['draggable', 'draggable'],
  ['not draggable', 'not draggable'],
];
const STOP_OPTIONS = [
  ['all', 'all'],
  ['this script', 'this script'],
  ['other scripts in sprite', 'other scripts in sprite'],
];
const GREATER_THAN_OPTIONS = [
  ['loudness', 'loudness'],
  ['timer', 'timer'],
];
const CLONE_TARGET_OPTIONS = [
  ['myself', '_myself_'],
  ['Player', 'Player'],
];

export function registerScratchBlocks() {
  if (_registered) return;
  _registered = true;

  const JS = javascriptGenerator;
  const ORD_ATOMIC = Order.ATOMIC;
  const ORD_NONE = Order.NONE;
  const ORD_FUNC = Order.FUNCTION_CALL;
  const ORD_ADDITION = Order.ADDITION;
  const ORD_MULTIPLICATION = Order.MULTIPLICATION;
  const ORD_RELATIONAL = Order.RELATIONAL;
  const ORD_LOGICAL_AND = Order.LOGICAL_AND;
  const ORD_LOGICAL_OR = Order.LOGICAL_OR;
  const ORD_UNARY = Order.LOGICAL_NOT;

  function defBlock(json) {
    if (json.inputsInline === undefined && Array.isArray(json.args0) && json.args0.length) {
      json.inputsInline = true;
    }
    Blockly.defineBlocksWithJsonArray([json]);
  }
  function gen(type, fn) { JS.forBlock[type] = fn; }
  function val(g, b, name) { return g.valueToCode(b, name, ORD_NONE) || '0'; }
  function str(g, b, name, def) {
    return g.valueToCode(b, name, ORD_NONE) || JSON.stringify(def == null ? '' : def);
  }

  /* ===== MOTION ===== */
  defBlock({
    type: 'motion_move_steps',
    message0: 'move %1 steps',
    args0: [{ type: 'input_value', name: 'STEPS', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_move_steps', function (b, g) {
    return 'moveSteps(' + val(g, b, 'STEPS') + ');\n';
  });

  defBlock({
    type: 'motion_turn_right',
    message0: 'turn ↻ %1 degrees',
    args0: [{ type: 'input_value', name: 'DEGREES', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_turn_right', function (b, g) {
    return 'turn(' + val(g, b, 'DEGREES') + ');\n';
  });

  defBlock({
    type: 'motion_turn_left',
    message0: 'turn ↺ %1 degrees',
    args0: [{ type: 'input_value', name: 'DEGREES', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_turn_left', function (b, g) {
    return 'turn(-(' + val(g, b, 'DEGREES') + '));\n';
  });

  defBlock({
    type: 'motion_goto',
    message0: 'go to %1',
    args0: [{ type: 'field_dropdown', name: 'TARGET', options: TARGET_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_goto', function (b) {
    return 'gotoTarget(' + JSON.stringify(b.getFieldValue('TARGET')) + ');\n';
  });

  defBlock({
    type: 'motion_goto_xy',
    message0: 'go to x: %1 y: %2',
    args0: [
      { type: 'input_value', name: 'X', check: 'Number' },
      { type: 'input_value', name: 'Y', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_goto_xy', function (b, g) {
    return 'gotoXY(' + val(g, b, 'X') + ',' + val(g, b, 'Y') + ');\n';
  });

  defBlock({
    type: 'motion_glide_to',
    message0: 'glide %1 secs to %2',
    args0: [
      { type: 'input_value', name: 'SECS', check: 'Number' },
      { type: 'field_dropdown', name: 'TARGET', options: TARGET_OPTIONS },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_glide_to', function (b, g) {
    return 'await glideToTarget(' + val(g, b, 'SECS') + ',' + JSON.stringify(b.getFieldValue('TARGET')) + ');\n';
  });

  defBlock({
    type: 'motion_glide_secs_to_xy',
    message0: 'glide %1 secs to x: %2 y: %3',
    args0: [
      { type: 'input_value', name: 'SECS', check: 'Number' },
      { type: 'input_value', name: 'X', check: 'Number' },
      { type: 'input_value', name: 'Y', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_glide_secs_to_xy', function (b, g) {
    return 'await glideToXY(' + val(g, b, 'SECS') + ',' + val(g, b, 'X') + ',' + val(g, b, 'Y') + ');\n';
  });

  defBlock({
    type: 'motion_point_in_direction',
    message0: 'point in direction %1',
    args0: [{ type: 'input_value', name: 'DIR', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_point_in_direction', function (b, g) {
    return 'setSpriteProp("dir",' + val(g, b, 'DIR') + ');\n';
  });

  defBlock({
    type: 'motion_point_towards',
    message0: 'point towards %1',
    args0: [{ type: 'field_dropdown', name: 'TARGET', options: POINT_TARGET_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_point_towards', function (b) {
    return 'pointTowards(' + JSON.stringify(b.getFieldValue('TARGET')) + ');\n';
  });

  defBlock({
    type: 'motion_change_x',
    message0: 'change x by %1',
    args0: [{ type: 'input_value', name: 'DX', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_change_x', function (b, g) {
    return 'changeSpriteProp("x",' + val(g, b, 'DX') + ');\n';
  });

  defBlock({
    type: 'motion_set_x',
    message0: 'set x to %1',
    args0: [{ type: 'input_value', name: 'X', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_set_x', function (b, g) {
    return 'setSpriteProp("x",' + val(g, b, 'X') + ');\n';
  });

  defBlock({
    type: 'motion_change_y',
    message0: 'change y by %1',
    args0: [{ type: 'input_value', name: 'DY', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_change_y', function (b, g) {
    return 'changeSpriteProp("y",' + val(g, b, 'DY') + ');\n';
  });

  defBlock({
    type: 'motion_set_y',
    message0: 'set y to %1',
    args0: [{ type: 'input_value', name: 'Y', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_set_y', function (b, g) {
    return 'setSpriteProp("y",' + val(g, b, 'Y') + ');\n';
  });

  defBlock({
    type: 'motion_bounce_if_on_edge',
    message0: 'if on edge, bounce',
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_bounce_if_on_edge', function () {
    return 'bounceIfOnEdge();\n';
  });

  defBlock({
    type: 'motion_set_rotation_style',
    message0: 'set rotation style %1',
    args0: [{
      type: 'field_dropdown',
      name: 'STYLE',
      options: [
        ['left-right', 'left-right'],
        ['all around', 'all around'],
        ["don't rotate", "don't rotate"],
      ],
    }],
    previousStatement: null,
    nextStatement: null,
    colour: C_MOTION,
  });
  gen('motion_set_rotation_style', function (b) {
    return 'setSpriteProp("rotationStyle",' + JSON.stringify(b.getFieldValue('STYLE')) + ');\n';
  });

  defMonitorReporter(defBlock, null, {
    type: 'motion_get_x',
    message0: 'x position',
    output: 'Number',
    colour: C_MOTION,
    monitor: spriteMonitor('x', 'x position', C_MOTION),
    gen,
    genFn: function () { return ['getSpriteProp("x")', ORD_FUNC]; },
  });

  defMonitorReporter(defBlock, null, {
    type: 'motion_get_y',
    message0: 'y position',
    output: 'Number',
    colour: C_MOTION,
    monitor: spriteMonitor('y', 'y position', C_MOTION),
    gen,
    genFn: function () { return ['getSpriteProp("y")', ORD_FUNC]; },
  });

  defMonitorReporter(defBlock, null, {
    type: 'motion_get_direction',
    message0: 'direction',
    output: 'Number',
    colour: C_MOTION,
    monitor: spriteMonitor('dir', 'direction', C_MOTION),
    gen,
    genFn: function () { return ['getSpriteProp("dir")', ORD_FUNC]; },
  });

  /* ===== LOOKS ===== */
  defBlock({
    type: 'looks_say_for_seconds',
    message0: 'say %1 for %2 seconds',
    args0: [
      { type: 'input_value', name: 'MESSAGE', check: 'String' },
      { type: 'input_value', name: 'SECS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_say_for_seconds', function (b, g) {
    return 'await saySpriteFor(' + str(g, b, 'MESSAGE', 'Hello!') + ',' + val(g, b, 'SECS') + ');\n';
  });

  defBlock({
    type: 'looks_say',
    message0: 'say %1',
    args0: [{ type: 'input_value', name: 'MESSAGE', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_say', function (b, g) {
    return 'saySprite(' + str(g, b, 'MESSAGE', 'Hello!') + ');\n';
  });

  defBlock({
    type: 'looks_think_for_seconds',
    message0: 'think %1 for %2 seconds',
    args0: [
      { type: 'input_value', name: 'MESSAGE', check: 'String' },
      { type: 'input_value', name: 'SECS', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_think_for_seconds', function (b, g) {
    return 'await thinkSpriteFor(' + str(g, b, 'MESSAGE', 'Hmm...') + ',' + val(g, b, 'SECS') + ');\n';
  });

  defBlock({
    type: 'looks_think',
    message0: 'think %1',
    args0: [{ type: 'input_value', name: 'MESSAGE', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_think', function (b, g) {
    return 'thinkSprite(' + str(g, b, 'MESSAGE', 'Hmm...') + ');\n';
  });

  defBlock({
    type: 'looks_switch_costume',
    message0: 'switch costume to %1',
    args0: [{ type: 'field_dropdown', name: 'COSTUME', options: COSTUME_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_switch_costume', function (b) {
    return 'switchCostume(' + JSON.stringify(b.getFieldValue('COSTUME')) + ');\n';
  });

  defBlock({
    type: 'looks_next_costume',
    message0: 'next costume',
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_next_costume', function () {
    return 'nextCostume();\n';
  });

  defBlock({
    type: 'looks_switch_backdrop',
    message0: 'switch backdrop to %1',
    args0: [{ type: 'field_dropdown', name: 'BACKDROP', options: backdropOptions }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_switch_backdrop', function (b) {
    return 'setBackdrop(' + JSON.stringify(b.getFieldValue('BACKDROP')) + ');\n';
  });

  defBlock({
    type: 'looks_switch_backdrop_and_wait',
    message0: 'switch backdrop to %1 and wait',
    args0: [{ type: 'field_dropdown', name: 'BACKDROP', options: backdropOptions }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_switch_backdrop_and_wait', function (b) {
    return 'setBackdrop(' + JSON.stringify(b.getFieldValue('BACKDROP')) + '); await sleep(50);\n';
  });

  defBlock({
    type: 'looks_next_backdrop',
    message0: 'next backdrop',
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_next_backdrop', function () {
    return 'nextBackdrop();\n';
  });

  defBlock({
    type: 'looks_change_size',
    message0: 'change size by %1',
    args0: [{ type: 'input_value', name: 'DELTA', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_change_size', function (b, g) {
    return 'changeSpriteProp("size", (' + val(g, b, 'DELTA') + ')*0.4);\n';
  });

  defBlock({
    type: 'looks_set_size',
    message0: 'set size to %1 %',
    args0: [{ type: 'input_value', name: 'SIZE', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_set_size', function (b, g) {
    return 'setSpriteProp("size", (' + val(g, b, 'SIZE') + ')*0.4);\n';
  });

  defBlock({
    type: 'looks_change_effect',
    message0: 'change %1 effect by %2',
    args0: [
      { type: 'field_dropdown', name: 'EFFECT', options: GRAPHIC_EFFECT_OPTIONS },
      { type: 'input_value', name: 'CHANGE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_change_effect', function (b, g) {
    const eff = JSON.stringify(b.getFieldValue('EFFECT'));
    return '(function(){const s=getActive();if(!s)return;s.effects=s.effects||{};s.effects[' + eff + ']=(s.effects[' + eff + ']||0)+Number(' + val(g, b, 'CHANGE') + ');renderStage();})();\n';
  });

  defBlock({
    type: 'looks_set_effect',
    message0: 'set %1 effect to %2',
    args0: [
      { type: 'field_dropdown', name: 'EFFECT', options: GRAPHIC_EFFECT_OPTIONS },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_set_effect', function (b, g) {
    const eff = JSON.stringify(b.getFieldValue('EFFECT'));
    return '(function(){const s=getActive();if(!s)return;s.effects=s.effects||{};s.effects[' + eff + ']=Number(' + val(g, b, 'VALUE') + ');renderStage();})();\n';
  });

  defBlock({
    type: 'looks_clear_graphic_effects',
    message0: 'clear graphic effects',
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_clear_graphic_effects', function () {
    return '(function(){const s=getActive();if(!s)return;s.effects={};renderStage();})();\n';
  });

  defBlock({
    type: 'looks_show',
    message0: 'show',
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_show', function () {
    return 'setSpriteProp("visible", true);\n';
  });

  defBlock({
    type: 'looks_hide',
    message0: 'hide',
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_hide', function () {
    return 'setSpriteProp("visible", false);\n';
  });

  defBlock({
    type: 'looks_goto_front_back',
    message0: 'go to %1 layer',
    args0: [{ type: 'field_dropdown', name: 'FRONT_BACK', options: FRONT_BACK_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_goto_front_back', function (b) {
    const fb = b.getFieldValue('FRONT_BACK');
    const layer = fb === 'front' ? '9999' : '-9999';
    return 'setSpriteProp("layer",' + layer + ');\n';
  });

  defBlock({
    type: 'looks_go_forward_backward_layers',
    message0: 'go %1 %2 layers',
    args0: [
      { type: 'field_dropdown', name: 'FORWARD_BACKWARD', options: LAYER_DIR_OPTIONS },
      { type: 'input_value', name: 'NUM', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_LOOKS,
  });
  gen('looks_go_forward_backward_layers', function (b, g) {
    const sign = b.getFieldValue('FORWARD_BACKWARD') === 'forward' ? '1' : '-1';
    return 'changeSpriteProp("layer",' + sign + '*Number(' + val(g, b, 'NUM') + '));\n';
  });

  defMonitorReporter(defBlock, null, {
    type: 'looks_costume_number_name',
    message0: 'costume %1',
    args0: [{ type: 'field_dropdown', name: 'PROPERTY', options: COSTUME_NUMNAME_OPTIONS }],
    output: 'String',
    colour: C_LOOKS,
    monitor: (block) => {
      const prop = block.getFieldValue('PROPERTY') || 'number';
      if (prop === 'number') {
        return spriteMonitor('costumeIndex', 'costume number', C_LOOKS)();
      }
      return spriteMonitor('costumeName', 'costume name', C_LOOKS)();
    },
    gen,
    genFn: function (b) {
      if (b.getFieldValue('PROPERTY') === 'number') {
        return ['(getSpriteProp("costumeIndex")+1)', ORD_FUNC];
      }
      return ['getCostumeName()', ORD_FUNC];
    },
  });

  defMonitorReporter(defBlock, null, {
    type: 'looks_backdrop_number_name',
    message0: 'backdrop %1',
    args0: [{ type: 'field_dropdown', name: 'PROPERTY', options: BACKDROP_NUMNAME_OPTIONS }],
    output: 'String',
    colour: C_LOOKS,
    monitor: (block) => {
      const prop = block.getFieldValue('PROPERTY') || 'number';
      if (prop === 'number') {
        return stageMonitor('backdrop-number', 'backdrop number', C_LOOKS, 'backdropNumber')();
      }
      return stageMonitor('backdrop-name', 'backdrop name', C_LOOKS, 'backdropName')();
    },
    gen,
    genFn: function (b) {
      if (b.getFieldValue('PROPERTY') === 'number') {
        return ['getBackdropNumber()', ORD_FUNC];
      }
      return ['getBackdropName()', ORD_ATOMIC];
    },
  });

  defMonitorReporter(defBlock, null, {
    type: 'looks_size',
    message0: 'size',
    output: 'Number',
    colour: C_LOOKS,
    monitor: spriteMonitor('size', 'size', C_LOOKS),
    gen,
    genFn: function () {
      return ['(getSpriteProp("size")/0.4)', ORD_FUNC];
    },
  });

  /* ===== SOUND ===== */
  defBlock({
    type: 'sound_play_until_done',
    message0: 'play sound %1 until done',
    args0: [{ type: 'field_dropdown', name: 'SOUND', options: SOUND_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_play_until_done', function (b) {
    return 'await playNamedSound(' + JSON.stringify(b.getFieldValue('SOUND')) + ', true);\n';
  });

  defBlock({
    type: 'sound_start',
    message0: 'start sound %1',
    args0: [{ type: 'field_dropdown', name: 'SOUND', options: SOUND_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_start', function (b) {
    return 'playNamedSound(' + JSON.stringify(b.getFieldValue('SOUND')) + ', false);\n';
  });

  defBlock({
    type: 'sound_stop_all',
    message0: 'stop all sounds',
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_stop_all', function () {
    return 'stopAllSounds();\n';
  });

  defBlock({
    type: 'sound_change_effect',
    message0: 'change %1 effect by %2',
    args0: [
      { type: 'field_dropdown', name: 'EFFECT', options: SOUND_EFFECT_OPTIONS },
      { type: 'input_value', name: 'CHANGE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_change_effect', function (b, g) {
    const eff = JSON.stringify(b.getFieldValue('EFFECT'));
    return '(function(){if(!window._soundEffects)window._soundEffects={};window._soundEffects[' + eff + ']=(window._soundEffects[' + eff + ']||0)+Number(' + val(g, b, 'CHANGE') + ');})();\n';
  });

  defBlock({
    type: 'sound_set_effect',
    message0: 'set %1 effect to %2',
    args0: [
      { type: 'field_dropdown', name: 'EFFECT', options: SOUND_EFFECT_OPTIONS },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_set_effect', function (b, g) {
    const eff = JSON.stringify(b.getFieldValue('EFFECT'));
    return '(function(){if(!window._soundEffects)window._soundEffects={};window._soundEffects[' + eff + ']=Number(' + val(g, b, 'VALUE') + ');})();\n';
  });

  defBlock({
    type: 'sound_clear_effects',
    message0: 'clear sound effects',
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_clear_effects', function () {
    return 'window._soundEffects={};\n';
  });

  defBlock({
    type: 'sound_change_volume',
    message0: 'change volume by %1',
    args0: [{ type: 'input_value', name: 'DELTA', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_change_volume', function (b, g) {
    return '_volume = Math.max(0, Math.min(100, _volume + (' + val(g, b, 'DELTA') + ')));\n';
  });

  defBlock({
    type: 'sound_set_volume',
    message0: 'set volume to %1 %',
    args0: [{ type: 'input_value', name: 'VOL', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_SOUND,
  });
  gen('sound_set_volume', function (b, g) {
    return '_volume = Math.max(0, Math.min(100, ' + val(g, b, 'VOL') + '));\n';
  });

  defMonitorReporter(defBlock, null, {
    type: 'sound_get_volume',
    message0: 'volume',
    output: 'Number',
    colour: C_SOUND,
    monitor: spriteMonitor('volume', 'volume', C_SOUND),
    gen,
    genFn: function () { return ['_volume', ORD_ATOMIC]; },
  });

  /* ===== EVENTS (hats — empty generators; runtime wraps statement chains) ===== */
  defBlock({
    type: 'event_when_flag_clicked',
    message0: 'when green flag clicked',
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_when_flag_clicked', function () { return ''; });

  defBlock({
    type: 'event_when_key_pressed',
    message0: 'when key %1 pressed',
    args0: [{ type: 'field_dropdown', name: 'KEY', options: KEY_HAT_OPTIONS }],
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_when_key_pressed', function () { return ''; });

  defBlock({
    type: 'event_when_this_sprite_clicked',
    message0: 'when this sprite clicked',
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_when_this_sprite_clicked', function () { return ''; });

  defBlock({
    type: 'event_when_backdrop_switches',
    message0: 'when backdrop switches to %1',
    args0: [{ type: 'field_dropdown', name: 'BACKDROP', options: backdropOptions }],
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_when_backdrop_switches', function () { return ''; });

  defBlock({
    type: 'event_when_greater_than',
    message0: 'when %1 > %2',
    args0: [
      { type: 'field_dropdown', name: 'WHEN', options: GREATER_THAN_OPTIONS },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_when_greater_than', function () { return ''; });

  defBlock({
    type: 'event_when_i_receive',
    message0: 'when I receive %1',
    args0: [{ type: 'field_input', name: 'MESSAGE', text: 'message1' }],
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_when_i_receive', function () { return ''; });

  defBlock({
    type: 'event_broadcast',
    message0: 'broadcast %1',
    args0: [{ type: 'input_value', name: 'MESSAGE', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_broadcast', function (b, g) {
    return 'broadcast(' + str(g, b, 'MESSAGE', 'message1') + ');\n';
  });

  defBlock({
    type: 'event_broadcast_and_wait',
    message0: 'broadcast %1 and wait',
    args0: [{ type: 'input_value', name: 'MESSAGE', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_EVENTS,
  });
  gen('event_broadcast_and_wait', function (b, g) {
    return 'broadcast(' + str(g, b, 'MESSAGE', 'message1') + '); await sleep(50);\n';
  });

  /* ===== CONTROL ===== */
  defBlock({
    type: 'control_wait',
    message0: 'wait %1 seconds',
    args0: [{ type: 'input_value', name: 'SECS', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_wait', function (b, g) {
    return 'await sleep((' + val(g, b, 'SECS') + ')*1000);\n';
  });

  defBlock({
    type: 'control_repeat',
    message0: 'repeat %1',
    args0: [{ type: 'input_value', name: 'TIMES', check: 'Number' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_repeat', function (b, g) {
    const body = g.statementToCode(b, 'DO');
    return 'for(let __rep=0;__rep<Number(' + val(g, b, 'TIMES') + ')&&_running&&SpriteRegistry.has(__me);__rep++){\n_activeSpriteId=__me;\n' + body + '}\n';
  });

  defBlock({
    type: 'control_forever',
    message0: 'forever',
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    colour: C_CONTROL,
  });
  gen('control_forever', function (b, g) {
    const body = g.statementToCode(b, 'DO');
    return 'while(_running && SpriteRegistry.has(__me)){\n_activeSpriteId=__me;\n' + body + 'await sleep(16);\n}\n';
  });

  defBlock({
    type: 'control_if',
    message0: 'if %1 then',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'SUBSTACK' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_if', function (b, g) {
    const cond = g.valueToCode(b, 'CONDITION', ORD_NONE) || 'false';
    const body = g.statementToCode(b, 'SUBSTACK');
    return 'if(' + cond + '){\n_activeSpriteId=__me;\n' + body + '}\n';
  });

  defBlock({
    type: 'control_if_else',
    message0: 'if %1 then',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'SUBSTACK' }],
    message2: 'else',
    message3: '%1',
    args3: [{ type: 'input_statement', name: 'SUBSTACK2' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_if_else', function (b, g) {
    const cond = g.valueToCode(b, 'CONDITION', ORD_NONE) || 'false';
    const body = g.statementToCode(b, 'SUBSTACK');
    const elseBody = g.statementToCode(b, 'SUBSTACK2');
    return 'if(' + cond + '){\n_activeSpriteId=__me;\n' + body + '}else{\n_activeSpriteId=__me;\n' + elseBody + '}\n';
  });

  defBlock({
    type: 'control_wait_until',
    message0: 'wait until %1',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_wait_until', function (b, g) {
    const cond = g.valueToCode(b, 'CONDITION', ORD_NONE) || 'false';
    return 'while(_running && !(' + cond + ')) { _activeSpriteId=__me; await sleep(16); }\n';
  });

  defBlock({
    type: 'control_repeat_until',
    message0: 'repeat until %1',
    args0: [{ type: 'input_value', name: 'CONDITION', check: 'Boolean' }],
    message1: '%1',
    args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_repeat_until', function (b, g) {
    const cond = g.valueToCode(b, 'CONDITION', ORD_NONE) || 'false';
    const body = g.statementToCode(b, 'DO');
    return 'while(_running && SpriteRegistry.has(__me) && !(' + cond + ')){\n_activeSpriteId=__me;\n' + body + 'await sleep(16);\n}\n';
  });

  defBlock({
    type: 'control_stop',
    message0: 'stop %1',
    args0: [{ type: 'field_dropdown', name: 'STOP_OPTION', options: STOP_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_stop', function (b) {
    const opt = b.getFieldValue('STOP_OPTION');
    if (opt === 'all') return 'stopProgram();\n';
    if (opt === 'other scripts in sprite') {
      return '(function(){const s=SpriteRegistry.get(__me);if(s)s._scriptEpoch=(s._scriptEpoch||0)+1;})();\n';
    }
    return 'throw new StopScriptSignal();\n';
  });

  defBlock({
    type: 'control_start_as_clone',
    message0: 'when I start as a clone',
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_start_as_clone', function () { return ''; });

  defBlock({
    type: 'control_create_clone',
    message0: 'create clone of %1',
    args0: [{ type: 'field_dropdown', name: 'TARGET', options: CLONE_TARGET_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_CONTROL,
  });
  gen('control_create_clone', function (b) {
    const t = b.getFieldValue('TARGET');
    return t === '_myself_' ? 'cloneActive();\n' : 'cloneSpriteNamed(' + JSON.stringify(t) + ');\n';
  });

  defBlock({
    type: 'control_delete_this_clone',
    message0: 'delete this clone',
    previousStatement: null,
    colour: C_CONTROL,
  });
  gen('control_delete_this_clone', function () {
    return 'deleteThisClone();\n';
  });

  /* ===== OPERATORS ===== */
  defBlock({
    type: 'operator_add',
    message0: '%1 + %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_add', function (b, g) {
    const a = g.valueToCode(b, 'NUM1', ORD_ADDITION) || '0';
    const c = g.valueToCode(b, 'NUM2', ORD_ADDITION) || '0';
    return ['(' + a + ' + ' + c + ')', ORD_ADDITION];
  });

  defBlock({
    type: 'operator_subtract',
    message0: '%1 - %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_subtract', function (b, g) {
    const a = g.valueToCode(b, 'NUM1', ORD_ADDITION) || '0';
    const c = g.valueToCode(b, 'NUM2', ORD_ADDITION) || '0';
    return ['(' + a + ' - ' + c + ')', ORD_ADDITION];
  });

  defBlock({
    type: 'operator_multiply',
    message0: '%1 * %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_multiply', function (b, g) {
    const a = g.valueToCode(b, 'NUM1', ORD_MULTIPLICATION) || '0';
    const c = g.valueToCode(b, 'NUM2', ORD_MULTIPLICATION) || '0';
    return ['(' + a + ' * ' + c + ')', ORD_MULTIPLICATION];
  });

  defBlock({
    type: 'operator_divide',
    message0: '%1 / %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_divide', function (b, g) {
    const a = g.valueToCode(b, 'NUM1', ORD_MULTIPLICATION) || '0';
    const c = g.valueToCode(b, 'NUM2', ORD_MULTIPLICATION) || '1';
    return ['(' + a + ' / ' + c + ')', ORD_MULTIPLICATION];
  });

  defBlock({
    type: 'operator_random',
    message0: 'pick random %1 to %2',
    args0: [
      { type: 'input_value', name: 'FROM', check: 'Number' },
      { type: 'input_value', name: 'TO', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_random', function (b, g) {
    const from = val(g, b, 'FROM');
    const to = val(g, b, 'TO');
    return ['(function(){const a=Number(' + from + '),b=Number(' + to + ');return Math.floor(Math.random()*(Math.max(a,b)-Math.min(a,b)+1))+Math.min(a,b);})()', ORD_FUNC];
  });

  defBlock({
    type: 'operator_gt',
    message0: '%1 > %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1' },
      { type: 'input_value', name: 'OPERAND2' },
    ],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_gt', function (b, g) {
    const a = g.valueToCode(b, 'OPERAND1', ORD_RELATIONAL) || '0';
    const c = g.valueToCode(b, 'OPERAND2', ORD_RELATIONAL) || '0';
    return ['(' + a + ' > ' + c + ')', ORD_RELATIONAL];
  });

  defBlock({
    type: 'operator_lt',
    message0: '%1 < %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1' },
      { type: 'input_value', name: 'OPERAND2' },
    ],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_lt', function (b, g) {
    const a = g.valueToCode(b, 'OPERAND1', ORD_RELATIONAL) || '0';
    const c = g.valueToCode(b, 'OPERAND2', ORD_RELATIONAL) || '0';
    return ['(' + a + ' < ' + c + ')', ORD_RELATIONAL];
  });

  defBlock({
    type: 'operator_equals',
    message0: '%1 = %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1' },
      { type: 'input_value', name: 'OPERAND2' },
    ],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_equals', function (b, g) {
    const a = g.valueToCode(b, 'OPERAND1', ORD_RELATIONAL) || '0';
    const c = g.valueToCode(b, 'OPERAND2', ORD_RELATIONAL) || '0';
    return ['(' + a + ' == ' + c + ')', ORD_RELATIONAL];
  });

  defBlock({
    type: 'operator_and',
    message0: '%1 and %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1', check: 'Boolean' },
      { type: 'input_value', name: 'OPERAND2', check: 'Boolean' },
    ],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_and', function (b, g) {
    const a = g.valueToCode(b, 'OPERAND1', ORD_LOGICAL_AND) || 'false';
    const c = g.valueToCode(b, 'OPERAND2', ORD_LOGICAL_AND) || 'false';
    return ['(' + a + ' && ' + c + ')', ORD_LOGICAL_AND];
  });

  defBlock({
    type: 'operator_or',
    message0: '%1 or %2',
    args0: [
      { type: 'input_value', name: 'OPERAND1', check: 'Boolean' },
      { type: 'input_value', name: 'OPERAND2', check: 'Boolean' },
    ],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_or', function (b, g) {
    const a = g.valueToCode(b, 'OPERAND1', ORD_LOGICAL_OR) || 'false';
    const c = g.valueToCode(b, 'OPERAND2', ORD_LOGICAL_OR) || 'false';
    return ['(' + a + ' || ' + c + ')', ORD_LOGICAL_OR];
  });

  defBlock({
    type: 'operator_not',
    message0: 'not %1',
    args0: [{ type: 'input_value', name: 'OPERAND', check: 'Boolean' }],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_not', function (b, g) {
    const a = g.valueToCode(b, 'OPERAND', ORD_UNARY) || 'false';
    return ['(!' + a + ')', ORD_UNARY];
  });

  defBlock({
    type: 'operator_join',
    message0: 'join %1 %2',
    args0: [
      { type: 'input_value', name: 'STRING1', check: 'String' },
      { type: 'input_value', name: 'STRING2', check: 'String' },
    ],
    output: 'String',
    colour: C_OPERATORS,
  });
  gen('operator_join', function (b, g) {
    const a = str(g, b, 'STRING1', '');
    const c = str(g, b, 'STRING2', '');
    return ['(String(' + a + ')+String(' + c + '))', ORD_ADDITION];
  });

  defBlock({
    type: 'operator_letter_of',
    message0: 'letter %1 of %2',
    args0: [
      { type: 'input_value', name: 'LETTER', check: 'Number' },
      { type: 'input_value', name: 'STRING', check: 'String' },
    ],
    output: 'String',
    colour: C_OPERATORS,
  });
  gen('operator_letter_of', function (b, g) {
    const idx = val(g, b, 'LETTER');
    const s = str(g, b, 'STRING', '');
    return ['(function(){const t=String(' + s + ');const i=Math.max(1,Math.floor(Number(' + idx + ')))-1;return t.charAt(i)||"";})()', ORD_FUNC];
  });

  defBlock({
    type: 'operator_length',
    message0: 'length of %1',
    args0: [{ type: 'input_value', name: 'STRING', check: 'String' }],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_length', function (b, g) {
    return ['String(' + str(g, b, 'STRING', '') + ').length', ORD_FUNC];
  });

  defBlock({
    type: 'operator_contains',
    message0: '%1 contains %2 ?',
    args0: [
      { type: 'input_value', name: 'STRING1', check: 'String' },
      { type: 'input_value', name: 'STRING2', check: 'String' },
    ],
    output: 'Boolean',
    colour: C_OPERATORS,
  });
  gen('operator_contains', function (b, g) {
    const a = str(g, b, 'STRING1', '');
    const c = str(g, b, 'STRING2', '');
    return ['(String(' + a + ').indexOf(String(' + c + '))!==-1)', ORD_FUNC];
  });

  defBlock({
    type: 'operator_mod',
    message0: '%1 mod %2',
    args0: [
      { type: 'input_value', name: 'NUM1', check: 'Number' },
      { type: 'input_value', name: 'NUM2', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_mod', function (b, g) {
    const a = g.valueToCode(b, 'NUM1', ORD_MULTIPLICATION) || '0';
    const c = g.valueToCode(b, 'NUM2', ORD_MULTIPLICATION) || '1';
    return ['((' + a + ') % (' + c + '))', ORD_MULTIPLICATION];
  });

  defBlock({
    type: 'operator_round',
    message0: 'round %1',
    args0: [{ type: 'input_value', name: 'NUM', check: 'Number' }],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_round', function (b, g) {
    return ['Math.round(' + val(g, b, 'NUM') + ')', ORD_FUNC];
  });

  defBlock({
    type: 'operator_mathop',
    message0: '%1 of %2',
    args0: [
      { type: 'field_dropdown', name: 'OPERATOR', options: MATHOP_OPTIONS },
      { type: 'input_value', name: 'NUM', check: 'Number' },
    ],
    output: 'Number',
    colour: C_OPERATORS,
  });
  gen('operator_mathop', function (b, g) {
    const op = b.getFieldValue('OPERATOR');
    const n = val(g, b, 'NUM');
    if (op === 'abs') return ['Math.abs(' + n + ')', ORD_FUNC];
    if (op === 'floor') return ['Math.floor(' + n + ')', ORD_FUNC];
    if (op === 'ceil') return ['Math.ceil(' + n + ')', ORD_FUNC];
    if (op === 'sqrt') return ['Math.sqrt(' + n + ')', ORD_FUNC];
    if (op === 'sin') return ['Math.sin(' + n + ' * Math.PI / 180)', ORD_FUNC];
    if (op === 'cos') return ['Math.cos(' + n + ' * Math.PI / 180)', ORD_FUNC];
    if (op === 'tan') return ['Math.tan(' + n + ' * Math.PI / 180)', ORD_FUNC];
    if (op === 'asin') return ['Math.asin(' + n + ') * 180 / Math.PI', ORD_FUNC];
    if (op === 'acos') return ['Math.acos(' + n + ') * 180 / Math.PI', ORD_FUNC];
    if (op === 'atan') return ['Math.atan(' + n + ') * 180 / Math.PI', ORD_FUNC];
    if (op === 'log') return ['Math.log(' + n + ')', ORD_FUNC];
    if (op === 'log10') return ['(Math.log(' + n + ')/Math.LN10)', ORD_FUNC];
    if (op === 'exp') return ['Math.exp(' + n + ')', ORD_FUNC];
    if (op === 'pow10') return ['Math.pow(10,' + n + ')', ORD_FUNC];
    return ['Number(' + n + ')', ORD_ATOMIC];
  });

  /* ===== SENSING ===== */
  defBlock({
    type: 'sensing_touching',
    message0: 'touching %1 ?',
    args0: [{ type: 'field_dropdown', name: 'TARGET', options: TOUCH_OPTIONS }],
    output: 'Boolean',
    colour: C_SENSING,
  });
  gen('sensing_touching', function (b) {
    return ['touchingTarget(' + JSON.stringify(b.getFieldValue('TARGET')) + ')', ORD_FUNC];
  });

  defBlock({
    type: 'sensing_touching_color',
    message0: 'touching color %1 ?',
    args0: [{ type: 'input_value', name: 'COLOUR', check: 'Colour' }],
    output: 'Boolean',
    colour: C_SENSING,
  });
  gen('sensing_touching_color', function (b, g) {
    return ['touchingColour(' + (g.valueToCode(b, 'COLOUR', ORD_NONE) || '"#000000"') + ')', ORD_FUNC];
  });

  defBlock({
    type: 'sensing_color_is_touching',
    message0: 'color %1 is touching %2 ?',
    args0: [
      { type: 'input_value', name: 'COLOUR1', check: 'Colour' },
      { type: 'input_value', name: 'COLOUR2', check: 'Colour' },
    ],
    output: 'Boolean',
    colour: C_SENSING,
  });
  gen('sensing_color_is_touching', function (b, g) {
    const c1 = g.valueToCode(b, 'COLOUR1', ORD_NONE) || '"#000000"';
    const c2 = g.valueToCode(b, 'COLOUR2', ORD_NONE) || '"#000000"';
    return ['colourTouchingColour(' + c1 + ',' + c2 + ')', ORD_FUNC];
  });

  defBlock({
    type: 'sensing_distance_to',
    message0: 'distance to %1',
    args0: [{ type: 'field_dropdown', name: 'TARGET', options: POINT_TARGET_OPTIONS }],
    output: 'Number',
    colour: C_SENSING,
  });
  gen('sensing_distance_to', function (b) {
    return ['distanceToTarget(' + JSON.stringify(b.getFieldValue('TARGET')) + ')', ORD_FUNC];
  });

  defBlock({
    type: 'sensing_ask_and_wait',
    message0: 'ask %1 and wait',
    args0: [{ type: 'input_value', name: 'QUESTION', check: 'String' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_SENSING,
  });
  gen('sensing_ask_and_wait', function (b, g) {
    return 'await askAndWait(' + str(g, b, 'QUESTION', 'What is your name?') + ');\n';
  });

  defMonitorReporter(defBlock, null, {
    type: 'sensing_answer',
    message0: 'answer',
    output: 'String',
    colour: C_SENSING,
    monitor: stageMonitor('answer', 'answer', C_SENSING, 'answer'),
    gen,
    genFn: function () { return ['_answer', ORD_ATOMIC]; },
  });

  defBlock({
    type: 'sensing_key_pressed',
    message0: 'key %1 pressed?',
    args0: [{ type: 'field_dropdown', name: 'KEY', options: KEY_OPTIONS }],
    output: 'Boolean',
    colour: C_SENSING,
  });
  gen('sensing_key_pressed', function (b) {
    return ['isKeyPressed(' + JSON.stringify(b.getFieldValue('KEY')) + ')', ORD_FUNC];
  });

  defBlock({ type: 'sensing_mouse_down', message0: 'mouse down?', output: 'Boolean', colour: C_SENSING });
  gen('sensing_mouse_down', function () { return ['_mouseDown', ORD_ATOMIC]; });

  defBlock({ type: 'sensing_mouse_x', message0: 'mouse x', output: 'Number', colour: C_SENSING });
  gen('sensing_mouse_x', function () { return ['(_mouseX-200)', ORD_ATOMIC]; });

  defBlock({ type: 'sensing_mouse_y', message0: 'mouse y', output: 'Number', colour: C_SENSING });
  gen('sensing_mouse_y', function () { return ['(200-_mouseY)', ORD_ATOMIC]; });

  defBlock({
    type: 'sensing_set_drag_mode',
    message0: 'set drag mode %1',
    args0: [{ type: 'field_dropdown', name: 'DRAG_MODE', options: DRAG_MODE_OPTIONS }],
    previousStatement: null,
    nextStatement: null,
    colour: C_SENSING,
  });
  gen('sensing_set_drag_mode', function (b) {
    const draggable = b.getFieldValue('DRAG_MODE') === 'draggable';
    return 'setSpriteProp("draggable",' + draggable + ');\n';
  });

  defMonitorReporter(defBlock, null, {
    type: 'sensing_loudness',
    message0: 'loudness',
    output: 'Number',
    colour: C_SENSING,
    monitor: stageMonitor('loudness', 'loudness', C_SENSING, 'loudness'),
    gen,
    genFn: function () { return ['getStageSenseValue("loudness")', ORD_FUNC]; },
  });

  defMonitorReporter(defBlock, null, {
    type: 'sensing_timer',
    message0: 'timer',
    output: 'Number',
    colour: C_SENSING,
    monitor: stageMonitor('timer', 'timer', C_SENSING, 'timer'),
    gen,
    genFn: function () { return ['((performance.now()-_timerStart)/1000)', ORD_ATOMIC]; },
  });

  defBlock({
    type: 'sensing_reset_timer',
    message0: 'reset timer',
    previousStatement: null,
    nextStatement: null,
    colour: C_SENSING,
  });
  gen('sensing_reset_timer', function () {
    return '_timerStart = performance.now();\n';
  });

  defBlock({
    type: 'sensing_of',
    message0: '%1 of %2',
    args0: [
      { type: 'field_dropdown', name: 'PROPERTY', options: OF_PROPERTY_OPTIONS },
      { type: 'field_dropdown', name: 'OBJECT', options: OF_OBJECT_OPTIONS },
    ],
    output: null,
    colour: C_SENSING,
  });
  gen('sensing_of', function (b) {
    const prop = b.getFieldValue('PROPERTY');
    const obj = b.getFieldValue('OBJECT') || 'Player';
    if (obj === '_stage_' || obj === 'Stage') {
      if (prop === 'backdropIndex') return ['_backdropIndex+1', ORD_ADDITION];
      if (prop === 'backdropName') return ['getBackdropName()', ORD_FUNC];
      if (prop === 'volume') return ['_volume', ORD_ATOMIC];
      return ['0', ORD_ATOMIC];
    }
    const objLit = JSON.stringify(obj);
    if (prop === 'costumeName') {
      return ['(function(){const o=SpriteRegistry.get(' + objLit + ');return o?o.costumes[o.costumeIndex%o.costumes.length]:"";})()', ORD_FUNC];
    }
    if (prop === 'volume') {
      return ['_volume', ORD_ATOMIC];
    }
    if (prop === 'backdropIndex') return ['_backdropIndex+1', ORD_ADDITION];
    if (prop === 'backdropName') return ['getBackdropName()', ORD_FUNC];
    const key = JSON.stringify(prop);
    return ['(function(){const o=SpriteRegistry.get(' + objLit + ');if(!o)return 0;if(' + key + '==="costumeIndex")return o.costumeIndex+1;if(' + key + '==="size")return o.size/0.4;return o[' + key + ']||0;})()', ORD_FUNC];
  });

  defMonitorReporter(defBlock, null, {
    type: 'sensing_current',
    message0: 'current %1',
    args0: [{ type: 'field_dropdown', name: 'CURRENTMENU', options: CURRENT_OPTIONS }],
    output: 'Number',
    colour: C_SENSING,
    monitor: (block) => {
      const unit = block.getFieldValue('CURRENTMENU') || 'year';
      const labels = {
        year: 'year', month: 'month', date: 'date', dayofweek: 'day of week',
        hour: 'hour', minute: 'minute', second: 'second',
      };
      return stageMonitor('current-' + unit, labels[unit] || unit, C_SENSING, unit)();
    },
    gen,
    genFn: function (b) {
      const unit = b.getFieldValue('CURRENTMENU');
      if (unit === 'year') return ['(new Date().getFullYear())', ORD_FUNC];
      if (unit === 'month') return ['(new Date().getMonth()+1)', ORD_FUNC];
      if (unit === 'date') return ['(new Date().getDate())', ORD_FUNC];
      if (unit === 'dayofweek') return ['(new Date().getDay())', ORD_FUNC];
      if (unit === 'hour') return ['(new Date().getHours())', ORD_FUNC];
      if (unit === 'minute') return ['(new Date().getMinutes())', ORD_FUNC];
      if (unit === 'second') return ['(new Date().getSeconds())', ORD_FUNC];
      return ['0', ORD_ATOMIC];
    },
  });

  defBlock({ type: 'sensing_days_since_2000', message0: 'days since 2000', output: 'Number', colour: C_SENSING });
  gen('sensing_days_since_2000', function () {
    return ['Math.floor((Date.now()-946684800000)/86400000)', ORD_FUNC];
  });

  defMonitorReporter(defBlock, null, {
    type: 'sensing_username',
    message0: 'username',
    output: 'String',
    colour: C_SENSING,
    monitor: stageMonitor('username', 'username', C_SENSING, 'username'),
    gen,
    genFn: function () { return ['getUsername()', ORD_FUNC]; },
  });

  defMonitorReporter(defBlock, null, {
    type: 'sensing_online',
    message0: 'online?',
    output: 'Boolean',
    colour: C_SENSING,
    monitor: stageMonitor('online', 'online', C_SENSING, 'online'),
    gen,
    genFn: function () { return ['true', ORD_ATOMIC]; },
  });

  /* ===== PEN ===== */
  defBlock({
    type: 'pen_clear',
    message0: 'erase all',
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_clear', function () {
    return '_penTrails = []; renderStage();\n';
  });

  defBlock({
    type: 'pen_stamp',
    message0: 'stamp',
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_stamp', function () {
    return 'stampSprite();\n';
  });

  defBlock({
    type: 'pen_penDown',
    message0: 'pen down',
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_penDown', function () {
    return 'setSpriteProp("penDown", true);\n';
  });

  defBlock({
    type: 'pen_penUp',
    message0: 'pen up',
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_penUp', function () {
    return 'setSpriteProp("penDown", false);\n';
  });

  defBlock({
    type: 'pen_set_color',
    message0: 'set pen color to %1',
    args0: [{ type: 'input_value', name: 'COLOUR', check: 'Colour' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_set_color', function (b, g) {
    return 'setSpriteProp("penColour", ' + (g.valueToCode(b, 'COLOUR', ORD_NONE) || '"#000000"') + ');\n';
  });

  defBlock({
    type: 'pen_change_param',
    message0: 'change pen %1 by %2',
    args0: [
      { type: 'field_dropdown', name: 'PARAM', options: PEN_PARAM_OPTIONS },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_change_param', function (b, g) {
    const param = b.getFieldValue('PARAM');
    const delta = val(g, b, 'VALUE');
    if (param === 'color') {
      return '(function(){const s=getActive();if(!s)return;s.penParams=s.penParams||{};s.penParams.color=(s.penParams.color||0)+Number(' + delta + ');renderStage();})();\n';
    }
    return '(function(){const s=getActive();if(!s)return;s.penParams=s.penParams||{};s.penParams[' + JSON.stringify(param) + ']=(s.penParams[' + JSON.stringify(param) + ']||0)+Number(' + delta + ');renderStage();})();\n';
  });

  defBlock({
    type: 'pen_set_param',
    message0: 'set pen %1 to %2',
    args0: [
      { type: 'field_dropdown', name: 'PARAM', options: PEN_PARAM_OPTIONS },
      { type: 'input_value', name: 'VALUE', check: 'Number' },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_set_param', function (b, g) {
    const param = b.getFieldValue('PARAM');
    const v = val(g, b, 'VALUE');
    return '(function(){const s=getActive();if(!s)return;s.penParams=s.penParams||{};s.penParams[' + JSON.stringify(param) + ']=Number(' + v + ');renderStage();})();\n';
  });

  defBlock({
    type: 'pen_change_size',
    message0: 'change pen size by %1',
    args0: [{ type: 'input_value', name: 'DELTA', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_change_size', function (b, g) {
    return 'changeSpriteProp("penSize", ' + val(g, b, 'DELTA') + ');\n';
  });

  defBlock({
    type: 'pen_set_size',
    message0: 'set pen size to %1',
    args0: [{ type: 'input_value', name: 'SIZE', check: 'Number' }],
    previousStatement: null,
    nextStatement: null,
    colour: C_PEN,
  });
  gen('pen_set_size', function (b, g) {
    return 'setSpriteProp("penSize", ' + val(g, b, 'SIZE') + ');\n';
  });
}
