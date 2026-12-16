/* AI / Teachable Machine blocks — predictions come from teachableEngine via runtime. */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';

const COLOUR = '#0B6E4F';
let _registered = false;

export function registerAiBlocks() {
  if (_registered) return;
  _registered = true;

  const JS = javascriptGenerator;
  function defBlock(json) { Blockly.defineBlocksWithJsonArray([json]); }
  function gen(type, fn) { JS.forBlock[type] = fn; }

  defBlock({
    type: 'ai_open_trainer',
    message0: 'open AI trainer',
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Opens the Train AI panel (or use the header button)',
  });
  gen('ai_open_trainer', () => 'openAiTrainer();\n');

  defBlock({
    type: 'ai_start_camera',
    message0: 'start AI camera recognition',
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Starts live prediction (model must be trained first)',
  });
  gen('ai_start_camera', () => 'await startAiRecognition();\n');

  defBlock({
    type: 'ai_stop_camera',
    message0: 'stop AI camera recognition',
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('ai_stop_camera', () => 'stopAiRecognition();\n');

  defBlock({
    type: 'ai_when_detect',
    message0: 'when AI sees %1',
    args0: [{ type: 'field_input', name: 'LABEL', text: 'shoot' }],
    nextStatement: null,
    colour: COLOUR,
    tooltip: 'Runs when the trained model detects this class above the confidence threshold',
  });
  gen('ai_when_detect', () => '');

  defBlock({
    type: 'ai_is_class',
    message0: 'AI sees %1 ?',
    args0: [{ type: 'field_input', name: 'LABEL', text: 'shoot' }],
    output: 'Boolean',
    colour: COLOUR,
  });
  gen('ai_is_class', (b) => [
    'aiIsClass(' + JSON.stringify(b.getFieldValue('LABEL') || '') + ')',
    Order.FUNCTION_CALL,
  ]);

  defBlock({
    type: 'ai_top_class',
    message0: 'AI top class',
    output: 'String',
    colour: COLOUR,
  });
  gen('ai_top_class', () => ['aiTopClass()', Order.FUNCTION_CALL]);

  defBlock({
    type: 'ai_confidence',
    message0: 'AI confidence',
    output: 'Number',
    colour: COLOUR,
    tooltip: 'Confidence 0–1 for the current top class',
  });
  gen('ai_confidence', () => ['aiConfidence()', Order.FUNCTION_CALL]);

  defBlock({
    type: 'ai_confidence_of',
    message0: 'AI confidence of %1',
    args0: [{ type: 'field_input', name: 'LABEL', text: 'shoot' }],
    output: 'Number',
    colour: COLOUR,
  });
  gen('ai_confidence_of', (b) => [
    'aiConfidenceOf(' + JSON.stringify(b.getFieldValue('LABEL') || '') + ')',
    Order.FUNCTION_CALL,
  ]);

  defBlock({
    type: 'ai_set_threshold',
    message0: 'set AI confidence threshold to %1 %%',
    args0: [{ type: 'field_number', name: 'PCT', value: 60, min: 10, max: 99 }],
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('ai_set_threshold', (b) =>
    'setAiThreshold(' + (Number(b.getFieldValue('PCT')) || 60) / 100 + ');\n');

  defBlock({
    type: 'ai_model_ready',
    message0: 'AI model trained?',
    output: 'Boolean',
    colour: COLOUR,
  });
  gen('ai_model_ready', () => ['aiModelReady()', Order.FUNCTION_CALL]);

  defBlock({
    type: 'ai_say_prediction',
    message0: 'say AI prediction',
    previousStatement: null,
    nextStatement: null,
    colour: COLOUR,
  });
  gen('ai_say_prediction', () =>
    'saySprite(aiTopClass() + " " + Math.round(aiConfidence()*100) + "%");\n' +
    'logToConsole("AI → " + aiTopClass() + " (" + Math.round(aiConfidence()*100) + "%)");\n');
}
