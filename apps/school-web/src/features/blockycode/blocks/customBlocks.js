/* Custom Blockly block definitions + JS generators — ported from standalone-html.
   These generator functions only ever produce STRINGS of code; the identifiers
   they reference (moveSteps, setSpriteProp, registerStartScript, _tempo, _score, ...)
   are resolved later, when that generated code is eval()'d inside engine/runtime.js.
   Direct eval sees the full lexical scope of the function it's called from, so it
   can read AND reassign runtime.js's module-scope `let` bindings exactly like the
   original standalone build's global `var`s. */
import * as Blockly from 'blockly';
import { javascriptGenerator, Order } from 'blockly/javascript';
import { installAllBlocks as installColourBlocks } from '@blockly/field-colour';
import { installAllBlocks as installMultilineTextBlock } from '@blockly/field-multilineinput';
import { COSTUME_NAMES, getBackdropDropdownOptions } from '../engine/runtime.js';
import { registerScratchBlocks } from './scratchBlocks.js';
import { registerScratchDataBlocks } from './scratchDataBlocks.js';
import { registerArduinoBlocks } from './arduinoBlocks.js';
import { registerArduinoIoBlocks } from './arduinoIoBlocks.js';
import { registerArduinoVariableBlocks } from './arduinoVariables.js';
import { registerEdinnoBlocks } from './edinnoBlocks.js';
import { registerAiBlocks } from './aiBlocks.js';
import { registerMyBlocks } from './myBlocks.js';

let _registered = false;

export function registerCustomBlocks(){
  if (_registered) return;
  _registered = true;

  /* colour_picker/colour_random/colour_rgb/colour_blend and text_multiline were
     removed from Blockly core's bundled block library in this version (an
     audit of every block type referenced in the toolbox against Blockly.Blocks
     found exactly these missing) — without registering them, the first time
     Blockly needs to instantiate one (e.g. opening "Looks", which has a
     colour-picker shadow input) it throws and permanently corrupts the
     toolbox's internal flyout bookkeeping, breaking every category click after. */
  installColourBlocks({ javascript: javascriptGenerator });
  installMultilineTextBlock({ javascript: javascriptGenerator });

  /* Scratch 3.0 core (Motion→Operators + Pen) — exact Scratch order & opcodes. */
  registerScratchBlocks();
  registerScratchDataBlocks();

  registerArduinoBlocks();
  registerArduinoIoBlocks();
  registerArduinoVariableBlocks();
  registerEdinnoBlocks();
  registerAiBlocks();
  registerMyBlocks();

  const JS = javascriptGenerator;
  const ORD_ATOMIC = Order.ATOMIC, ORD_NONE = Order.NONE, ORD_FUNC = Order.FUNCTION_CALL;

  function defBlock(json){ Blockly.defineBlocksWithJsonArray([json]); }
  function gen(type, fn){ JS.forBlock[type] = fn; }
  function val(g,b,name){ return g.valueToCode(b,name,ORD_NONE) || '0'; }

  /* Legacy aliases still used by some templates / extra categories */
  defBlock({type:'looks_set_colour',message0:'set colour to %1',args0:[{type:'input_value',name:'COLOUR',check:'Colour'}],previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_set_colour', function(b,g){ return 'setSpriteProp("colour", ' + val(g,b,'COLOUR') + ');\n'; });
  defBlock({type:'looks_clear_stage',message0:'clear pen trails',previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_clear_stage', function(){ return '_penTrails = []; renderStage();\n'; });
  defBlock({type:'looks_pen_down',message0:'pen down',previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_pen_down', function(){ return 'setSpriteProp("penDown", true);\n'; });
  defBlock({type:'looks_pen_up',message0:'pen up',previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_pen_up', function(){ return 'setSpriteProp("penDown", false);\n'; });
  defBlock({type:'looks_set_pen_colour',message0:'set pen colour to %1',args0:[{type:'input_value',name:'COLOUR',check:'Colour'}],previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_set_pen_colour', function(b,g){ return 'setSpriteProp("penColour", ' + val(g,b,'COLOUR') + ');\n'; });
  defBlock({type:'looks_set_pen_size',message0:'set pen size to %1',args0:[{type:'input_value',name:'SIZE',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_set_pen_size', function(b,g){ return 'setSpriteProp("penSize", ' + val(g,b,'SIZE') + ');\n'; });
  defBlock({type:'looks_stamp',message0:'stamp',previousStatement:null,nextStatement:null,colour:'#9966FF'});
  gen('looks_stamp', function(){ return 'stampSprite();\n'; });

  defBlock({type:'sound_play_note',message0:'play note %1 for %2 beats',args0:[{type:'input_value',name:'NOTE',check:'Number'},{type:'input_value',name:'BEATS',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#CF63CF'});
  gen('sound_play_note', function(b,g){ return 'await playNote(' + val(g,b,'NOTE') + ',' + val(g,b,'BEATS') + ');\n'; });
  defBlock({type:'sound_rest_beats',message0:'rest for %1 beats',args0:[{type:'input_value',name:'BEATS',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#CF63CF'});
  gen('sound_rest_beats', function(b,g){ return 'await sleep((60/_tempo)*(' + val(g,b,'BEATS') + ')*1000);\n'; });
  defBlock({type:'sound_set_tempo',message0:'set tempo to %1',args0:[{type:'input_value',name:'TEMPO',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#CF63CF'});
  gen('sound_set_tempo', function(b,g){ return '_tempo = ' + val(g,b,'TEMPO') + ';\n'; });
  defBlock({type:'sound_change_tempo',message0:'change tempo by %1',args0:[{type:'input_value',name:'DELTA',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#CF63CF'});
  gen('sound_change_tempo', function(b,g){ return '_tempo += ' + val(g,b,'DELTA') + ';\n'; });
  defBlock({type:'sound_get_tempo',message0:'tempo',output:'Number',colour:'#CF63CF'});
  gen('sound_get_tempo', function(){ return ['_tempo', ORD_ATOMIC]; });
  defBlock({type:'sound_play_beep',message0:'play beep',previousStatement:null,nextStatement:null,colour:'#CF63CF'});
  gen('sound_play_beep', function(){ return 'await playBeep();\n'; });

  defBlock({type:'event_when_stage_clicked',message0:'when stage clicked',nextStatement:null,colour:'#FFBF00'});
  defBlock({type:'sensing_touching_edge',message0:'touching edge?',output:'Boolean',colour:'#5CB1D6'});
  gen('sensing_touching_edge', function(){ return ['touchingEdge()', ORD_FUNC]; });
  defBlock({type:'sensing_distance_to_center',message0:'distance to center',output:'Number',colour:'#5CB1D6'});
  gen('sensing_distance_to_center', function(){ return ['distanceToCenter()', ORD_FUNC]; });

  /* SPRITES */
  defBlock({type:'sprite_create',message0:'create sprite named %1',args0:[{type:'field_input',name:'NAME',text:'Enemy'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_create', function(b){ return 'createSprite(' + JSON.stringify(b.getFieldValue('NAME')) + ');\n'; });
  defBlock({type:'sprite_delete',message0:'delete this sprite',previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_delete', function(){ return 'deleteSprite(_activeSpriteId);\n'; });
  defBlock({type:'sprite_switch_to',message0:'switch to sprite %1',args0:[{type:'field_input',name:'NAME',text:'Player'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_switch_to', function(b){ return 'switchTo(' + JSON.stringify(b.getFieldValue('NAME')) + ');\n'; });
  defBlock({type:'sprite_clone',message0:'clone myself as %1',args0:[{type:'field_input',name:'NAME',text:'Clone1'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_clone', function(b){ return 'cloneSpriteAs(_activeSpriteId,' + JSON.stringify(b.getFieldValue('NAME')) + ');\n'; });
  defBlock({type:'sprite_delete_clone',message0:'delete clone named %1',args0:[{type:'field_input',name:'NAME',text:'Clone1'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_delete_clone', function(b){ return 'deleteSprite(' + JSON.stringify(b.getFieldValue('NAME')) + ');\n'; });
  defBlock({type:'sprite_set_tag',message0:'set my tag to %1',args0:[{type:'field_input',name:'TAG',text:'enemy'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_set_tag', function(b){ return 'addTag(' + JSON.stringify(b.getFieldValue('TAG')) + ');\n'; });
  defBlock({type:'sprite_touching_tag',message0:'touching a sprite tagged %1 ?',args0:[{type:'field_input',name:'TAG',text:'enemy'}],output:'Boolean',colour:'#FF6680'});
  gen('sprite_touching_tag', function(b){ return ['touchingTag(' + JSON.stringify(b.getFieldValue('TAG')) + ')', ORD_FUNC]; });
  defBlock({type:'sprite_touching_sprite',message0:'touching sprite %1 ?',args0:[{type:'field_input',name:'NAME',text:'Player'}],output:'Boolean',colour:'#FF6680'});
  gen('sprite_touching_sprite', function(b){ return ['touchingSpriteId(' + JSON.stringify(b.getFieldValue('NAME')) + ')', ORD_FUNC]; });
  defBlock({type:'sprite_distance_to',message0:'distance to sprite %1',args0:[{type:'field_input',name:'NAME',text:'Player'}],output:'Number',colour:'#FF6680'});
  gen('sprite_distance_to', function(b){ return ['distanceToSprite(' + JSON.stringify(b.getFieldValue('NAME')) + ')', ORD_FUNC]; });
  defBlock({type:'sprite_send_message_to',message0:'send message %1 to sprite %2',args0:[{type:'field_input',name:'MSG',text:'hit'},{type:'field_input',name:'NAME',text:'Player'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_send_message_to', function(b){ return 'broadcast(' + JSON.stringify(b.getFieldValue('MSG')+':'+b.getFieldValue('NAME')) + ');\n'; });
  defBlock({type:'sprite_spawn_clone_at',message0:'spawn clone of %1 at x: %2 y: %3',args0:[{type:'field_input',name:'NAME',text:'Bullet'},{type:'input_value',name:'X',check:'Number'},{type:'input_value',name:'Y',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_spawn_clone_at', function(b,g){ return 'spawnCloneAt(' + JSON.stringify(b.getFieldValue('NAME')) + ',' + val(g,b,'X') + ',' + val(g,b,'Y') + ');\n'; });
  defBlock({type:'sprite_destroy_self',message0:'destroy myself',previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_destroy_self', function(){ return 'destroySelf();\n'; });
  defBlock({type:'sprite_destroy_all_with_tag',message0:'destroy all sprites tagged %1',args0:[{type:'field_input',name:'TAG',text:'bullet'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_destroy_all_with_tag', function(b){ return 'destroyAllWithTag(' + JSON.stringify(b.getFieldValue('TAG')) + ');\n'; });
  defBlock({type:'sprite_count_with_tag',message0:'count sprites tagged %1',args0:[{type:'field_input',name:'TAG',text:'enemy'}],output:'Number',colour:'#FF6680'});
  gen('sprite_count_with_tag', function(b){ return ['countWithTag(' + JSON.stringify(b.getFieldValue('TAG')) + ')', ORD_FUNC]; });
  defBlock({type:'sprite_for_each_with_tag',message0:'for each sprite tagged %1',args0:[{type:'field_input',name:'TAG',text:'enemy'}],message1:'do %1',args1:[{type:'input_statement',name:'DO'}],previousStatement:null,nextStatement:null,colour:'#FF6680'});
  gen('sprite_for_each_with_tag', function(b,g){
    const tag = JSON.stringify(b.getFieldValue('TAG'));
    const body = g.statementToCode(b,'DO');
    return 'for (const __id of spriteIdsWithTag(' + tag + ')) { switchTo(__id); ' + body + ' }\n';
  });

  /* GAME LOOP */
  defBlock({type:'game_on_start',message0:'🎮 when game starts',nextStatement:null,colour:'#FF4500'});
  defBlock({type:'game_on_frame',message0:'🎮 every frame',nextStatement:null,colour:'#FF4500'});
  defBlock({type:'game_set_fps',message0:'set fps to %1',args0:[{type:'input_value',name:'FPS',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF4500'});
  gen('game_set_fps', function(b,g){ return '_fpsTarget = ' + val(g,b,'FPS') + ';\n'; });
  defBlock({type:'game_pause',message0:'pause game',previousStatement:null,nextStatement:null,colour:'#FF4500'});
  gen('game_pause', function(){ return '_paused = true;\n'; });
  defBlock({type:'game_resume',message0:'resume game',previousStatement:null,nextStatement:null,colour:'#FF4500'});
  gen('game_resume', function(){ return '_paused = false;\n'; });
  defBlock({type:'game_restart',message0:'restart game',previousStatement:null,nextStatement:null,colour:'#FF4500'});
  gen('game_restart', function(){ return 'requestRestart();\n'; });
  defBlock({type:'game_over',message0:'game over: %1',args0:[{type:'input_value',name:'MESSAGE',check:'String'}],previousStatement:null,nextStatement:null,colour:'#FF4500'});
  gen('game_over', function(b,g){ return 'endGame(false, ' + val(g,b,'MESSAGE') + ');\n'; });
  defBlock({type:'game_win',message0:'win: %1',args0:[{type:'input_value',name:'MESSAGE',check:'String'}],previousStatement:null,nextStatement:null,colour:'#FF4500'});
  gen('game_win', function(b,g){ return 'endGame(true, ' + val(g,b,'MESSAGE') + ');\n'; });
  defBlock({type:'game_get_frame_count',message0:'frame count',output:'Number',colour:'#FF4500'});
  gen('game_get_frame_count', function(){ return ['_frameCount', ORD_ATOMIC]; });
  defBlock({type:'game_get_elapsed_secs',message0:'elapsed seconds',output:'Number',colour:'#FF4500'});
  gen('game_get_elapsed_secs', function(){ return ['((performance.now()-_startTime)/1000)', ORD_ATOMIC]; });

  /* PHYSICS */
  defBlock({type:'physics_set_velocity',message0:'set velocity vx: %1 vy: %2',args0:[{type:'input_value',name:'VX',check:'Number'},{type:'input_value',name:'VY',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_set_velocity', function(b,g){ return 'setSpriteProp("vx",' + val(g,b,'VX') + '); setSpriteProp("vy",' + val(g,b,'VY') + ');\n'; });
  defBlock({type:'physics_change_velocity',message0:'change velocity by dvx: %1 dvy: %2',args0:[{type:'input_value',name:'DVX',check:'Number'},{type:'input_value',name:'DVY',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_change_velocity', function(b,g){ return 'changeSpriteProp("vx",' + val(g,b,'DVX') + '); changeSpriteProp("vy",' + val(g,b,'DVY') + ');\n'; });
  defBlock({type:'physics_set_gravity',message0:'set gravity to %1',args0:[{type:'input_value',name:'G',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_set_gravity', function(b,g){ return '_gravity = ' + val(g,b,'G') + ';\n'; });
  defBlock({type:'physics_apply_gravity',message0:'apply gravity',previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_apply_gravity', function(){ return 'applyGravity();\n'; });
  defBlock({type:'physics_apply_velocity',message0:'apply velocity',previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_apply_velocity', function(){ return 'applyVelocity();\n'; });
  defBlock({type:'physics_bounce_x',message0:'bounce x velocity',previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_bounce_x', function(){ return 'setSpriteProp("vx", -getSpriteProp("vx"));\n'; });
  defBlock({type:'physics_bounce_y',message0:'bounce y velocity',previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_bounce_y', function(){ return 'setSpriteProp("vy", -getSpriteProp("vy"));\n'; });
  defBlock({type:'physics_friction',message0:'apply friction %1',args0:[{type:'input_value',name:'F',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_friction', function(b,g){ const f=val(g,b,'F'); return 'setSpriteProp("vx", getSpriteProp("vx")*(' + f + ')); setSpriteProp("vy", getSpriteProp("vy")*(' + f + '));\n'; });
  defBlock({type:'physics_get_vx',message0:'vx',output:'Number',colour:'#FF8C00'});
  gen('physics_get_vx', function(){ return ['getSpriteProp("vx")', ORD_FUNC]; });
  defBlock({type:'physics_get_vy',message0:'vy',output:'Number',colour:'#FF8C00'});
  gen('physics_get_vy', function(){ return ['getSpriteProp("vy")', ORD_FUNC]; });
  defBlock({type:'physics_land_on_floor',message0:'land on floor at y: %1',args0:[{type:'input_value',name:'Y',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF8C00'});
  gen('physics_land_on_floor', function(b,g){ return 'landOnFloor(' + val(g,b,'Y') + ');\n'; });

  /* COLLISIONS */
  defBlock({type:'collision_touching_edge',message0:'touching any edge?',output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_edge', function(){ return ['touchingEdge()', ORD_FUNC]; });
  defBlock({type:'collision_touching_left_edge',message0:'touching left edge?',output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_left_edge', function(){ return ['(getSpriteProp("x") <= -200+getSpriteProp("size")/2)', ORD_NONE]; });
  defBlock({type:'collision_touching_right_edge',message0:'touching right edge?',output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_right_edge', function(){ return ['(getSpriteProp("x") >= 200-getSpriteProp("size")/2)', ORD_NONE]; });
  defBlock({type:'collision_touching_top_edge',message0:'touching top edge?',output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_top_edge', function(){ return ['(getSpriteProp("y") >= 200-getSpriteProp("size")/2)', ORD_NONE]; });
  defBlock({type:'collision_touching_bottom_edge',message0:'touching bottom edge?',output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_bottom_edge', function(){ return ['(getSpriteProp("y") <= -200+getSpriteProp("size")/2)', ORD_NONE]; });
  defBlock({type:'collision_touching_sprite',message0:'touching sprite %1 ?',args0:[{type:'field_input',name:'NAME',text:'Player'}],output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_sprite', function(b){ return ['touchingSpriteId(' + JSON.stringify(b.getFieldValue('NAME')) + ')', ORD_FUNC]; });
  defBlock({type:'collision_touching_tag',message0:'touching tag %1 ?',args0:[{type:'field_input',name:'TAG',text:'enemy'}],output:'Boolean',colour:'#DC143C'});
  gen('collision_touching_tag', function(b){ return ['touchingTag(' + JSON.stringify(b.getFieldValue('TAG')) + ')', ORD_FUNC]; });
  defBlock({type:'collision_bounce_off_edges',message0:'bounce off edges',previousStatement:null,nextStatement:null,colour:'#DC143C'});
  gen('collision_bounce_off_edges', function(){ return 'bounceOffEdges();\n'; });
  defBlock({type:'collision_destroy_on_hit_tag',message0:'destroy myself if touching tag %1',args0:[{type:'field_input',name:'TAG',text:'wall'}],previousStatement:null,nextStatement:null,colour:'#DC143C'});
  gen('collision_destroy_on_hit_tag', function(b){ return 'if (touchingTag(' + JSON.stringify(b.getFieldValue('TAG')) + ')) destroySelf();\n'; });
  defBlock({type:'collision_distance_to_sprite',message0:'distance to sprite %1',args0:[{type:'field_input',name:'NAME',text:'Player'}],output:'Number',colour:'#DC143C'});
  gen('collision_distance_to_sprite', function(b){ return ['distanceToSprite(' + JSON.stringify(b.getFieldValue('NAME')) + ')', ORD_FUNC]; });

  /* BACKGROUNDS */
  defBlock({type:'bg_switch_to',message0:'switch backdrop to %1',args0:[{type:'field_dropdown',name:'BG',options:function(){ try{ return getBackdropDropdownOptions(); }catch(e){ return [['sky','sky'],['space','space'],['underwater','underwater'],['city','city'],['grid','grid']]; }}}],previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_switch_to', function(b){ return 'setBackdrop(' + JSON.stringify(b.getFieldValue('BG')) + ');\n'; });
  defBlock({type:'bg_set_colour',message0:'set backdrop colour to %1',args0:[{type:'input_value',name:'COLOUR',check:'Colour'}],previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_set_colour', function(b,g){ return '_bgColour = ' + val(g,b,'COLOUR') + '; setBackdrop("blank");\n'; });
  defBlock({type:'bg_draw_grid',message0:'draw grid backdrop',previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_draw_grid', function(){ return 'setBackdrop("grid");\n'; });
  defBlock({type:'bg_draw_ground',message0:'draw ground height %1',args0:[{type:'input_value',name:'HEIGHT',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_draw_ground', function(b,g){ return 'addPlatform(0,-200+(' + val(g,b,'HEIGHT') + ')/2,400,' + val(g,b,'HEIGHT') + ');\n'; });
  defBlock({type:'bg_draw_platforms',message0:'draw platforms',previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_draw_platforms', function(){ return 'renderStage();\n'; });
  defBlock({type:'bg_add_platform',message0:'add platform at x: %1 y: %2 w: %3 h: %4',args0:[{type:'input_value',name:'X',check:'Number'},{type:'input_value',name:'Y',check:'Number'},{type:'input_value',name:'W',check:'Number'},{type:'input_value',name:'H',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_add_platform', function(b,g){ return 'addPlatform(' + val(g,b,'X') + ',' + val(g,b,'Y') + ',' + val(g,b,'W') + ',' + val(g,b,'H') + ');\n'; });
  defBlock({type:'bg_clear_platforms',message0:'clear platforms',previousStatement:null,nextStatement:null,colour:'#6A5ACD'});
  gen('bg_clear_platforms', function(){ return '_platforms = []; renderStage();\n'; });
  defBlock({type:'bg_get_current_name',message0:'current backdrop name',output:'String',colour:'#6A5ACD'});
  gen('bg_get_current_name', function(){ return ['_bgName', ORD_ATOMIC]; });

  /* HUD */
  defBlock({type:'hud_set_score',message0:'set score to %1',args0:[{type:'input_value',name:'SCORE',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_set_score', function(b,g){ return '_score = ' + val(g,b,'SCORE') + ';\n'; });
  defBlock({type:'hud_change_score',message0:'change score by %1',args0:[{type:'input_value',name:'DELTA',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_change_score', function(b,g){ return '_score += ' + val(g,b,'DELTA') + ';\n'; });
  defBlock({type:'hud_get_score',message0:'score',output:'Number',colour:'#DAA520'});
  gen('hud_get_score', function(){ return ['_score', ORD_ATOMIC]; });
  defBlock({type:'hud_set_lives',message0:'set lives to %1',args0:[{type:'input_value',name:'LIVES',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_set_lives', function(b,g){ return '_lives = ' + val(g,b,'LIVES') + ';\n'; });
  defBlock({type:'hud_change_lives',message0:'change lives by %1',args0:[{type:'input_value',name:'DELTA',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_change_lives', function(b,g){ return '_lives += ' + val(g,b,'DELTA') + '; if(_lives<=0) endGame(false,"Game Over!");\n'; });
  defBlock({type:'hud_get_lives',message0:'lives',output:'Number',colour:'#DAA520'});
  gen('hud_get_lives', function(){ return ['_lives', ORD_ATOMIC]; });
  defBlock({type:'hud_set_health',message0:'set health to %1',args0:[{type:'input_value',name:'HP',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_set_health', function(b,g){ return '_health = ' + val(g,b,'HP') + ';\n'; });
  defBlock({type:'hud_change_health',message0:'change health by %1',args0:[{type:'input_value',name:'DELTA',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_change_health', function(b,g){ return '_health += ' + val(g,b,'DELTA') + '; if(_health<=0) endGame(false,"Game Over!");\n'; });
  defBlock({type:'hud_show_message',message0:'show message %1 for %2 seconds',args0:[{type:'input_value',name:'TEXT',check:'String'},{type:'input_value',name:'SECS',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#DAA520'});
  gen('hud_show_message', function(b,g){ return 'showMessage(' + val(g,b,'TEXT') + ',' + val(g,b,'SECS') + ');\n'; });

  /* ANIMATION */
  defBlock({type:'anim_switch_costume',message0:'switch costume to %1',args0:[{type:'field_dropdown',name:'NAME',options:COSTUME_NAMES.map(function(c){return [c,c];})}],previousStatement:null,nextStatement:null,colour:'#FF69B4'});
  gen('anim_switch_costume', function(b){ return 'switchCostume(' + JSON.stringify(b.getFieldValue('NAME')) + ');\n'; });
  defBlock({type:'anim_next_costume',message0:'next costume',previousStatement:null,nextStatement:null,colour:'#FF69B4'});
  gen('anim_next_costume', function(){ return 'nextCostume();\n'; });
  defBlock({type:'anim_set_costume_index',message0:'set costume index to %1',args0:[{type:'input_value',name:'IDX',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#FF69B4'});
  gen('anim_set_costume_index', function(b,g){ return 'setSpriteProp("costumeIndex",' + val(g,b,'IDX') + ');\n'; });
  defBlock({type:'anim_get_costume_name',message0:'costume name',output:'String',colour:'#FF69B4'});
  gen('anim_get_costume_name', function(){ return ['getCostumeName()', ORD_FUNC]; });
  defBlock({type:'anim_get_costume_index',message0:'costume index',output:'Number',colour:'#FF69B4'});
  gen('anim_get_costume_index', function(){ return ['getSpriteProp("costumeIndex")', ORD_FUNC]; });

  /* CONTROLS (keyboard/mouse/gamepad) */
  defBlock({type:'key_is_pressed',message0:'key %1 is held?',args0:[{type:'field_dropdown',name:'KEY',options:[['up','ArrowUp'],['down','ArrowDown'],['left','ArrowLeft'],['right','ArrowRight'],['space','space'],['w','w'],['a','a'],['s','s'],['d','d']]}],output:'Boolean',colour:'#20B2AA'});
  gen('key_is_pressed', function(b){ return ['isKeyPressed(' + JSON.stringify(b.getFieldValue('KEY')) + ')', ORD_FUNC]; });
  defBlock({type:'key_is_just_pressed',message0:'key %1 just pressed?',args0:[{type:'field_dropdown',name:'KEY',options:[['up','ArrowUp'],['down','ArrowDown'],['left','ArrowLeft'],['right','ArrowRight'],['space','space']]}],output:'Boolean',colour:'#20B2AA'});
  gen('key_is_just_pressed', function(b){ return ['isKeyJustPressed(' + JSON.stringify(b.getFieldValue('KEY')) + ')', ORD_FUNC]; });
  defBlock({type:'mouse_is_down',message0:'mouse is down?',output:'Boolean',colour:'#20B2AA'});
  gen('mouse_is_down', function(){ return ['_mouseDown', ORD_ATOMIC]; });
  defBlock({type:'mouse_x_on_stage',message0:'mouse x on stage',output:'Number',colour:'#20B2AA'});
  gen('mouse_x_on_stage', function(){ return ['(_mouseX-200)', ORD_ATOMIC]; });
  defBlock({type:'mouse_y_on_stage',message0:'mouse y on stage',output:'Number',colour:'#20B2AA'});
  gen('mouse_y_on_stage', function(){ return ['(200-_mouseY)', ORD_ATOMIC]; });
  defBlock({type:'mouse_distance_to_sprite',message0:'mouse distance to sprite',output:'Number',colour:'#20B2AA'});
  gen('mouse_distance_to_sprite', function(){ return ['mouseDistanceToSprite()', ORD_FUNC]; });
  defBlock({type:'gamepad_button_pressed',message0:'gamepad button %1 pressed?',args0:[{type:'field_number',name:'IDX',value:0,min:0,max:15}],output:'Boolean',colour:'#20B2AA'});
  gen('gamepad_button_pressed', function(b){ return ['gamepadButton(' + b.getFieldValue('IDX') + ')', ORD_FUNC]; });
  defBlock({type:'gamepad_axis_value',message0:'gamepad axis %1 value',args0:[{type:'field_number',name:'IDX',value:0,min:0,max:3}],output:'Number',colour:'#20B2AA'});
  gen('gamepad_axis_value', function(b){ return ['gamepadAxis(' + b.getFieldValue('IDX') + ')', ORD_FUNC]; });

  /* DRAWING */
  defBlock({type:'draw_line',message0:'draw line from x1: %1 y1: %2 to x2: %3 y2: %4',args0:[{type:'input_value',name:'X1',check:'Number'},{type:'input_value',name:'Y1',check:'Number'},{type:'input_value',name:'X2',check:'Number'},{type:'input_value',name:'Y2',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_line', function(b,g){ return 'drawLineAbs(' + val(g,b,'X1') + ',' + val(g,b,'Y1') + ',' + val(g,b,'X2') + ',' + val(g,b,'Y2') + ');\n'; });
  defBlock({type:'draw_rect',message0:'draw rect at x: %1 y: %2 w: %3 h: %4',args0:[{type:'input_value',name:'X',check:'Number'},{type:'input_value',name:'Y',check:'Number'},{type:'input_value',name:'W',check:'Number'},{type:'input_value',name:'H',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_rect', function(b,g){ return 'drawRectAbs(' + val(g,b,'X') + ',' + val(g,b,'Y') + ',' + val(g,b,'W') + ',' + val(g,b,'H') + ');\n'; });
  defBlock({type:'draw_circle',message0:'draw circle at x: %1 y: %2 r: %3',args0:[{type:'input_value',name:'X',check:'Number'},{type:'input_value',name:'Y',check:'Number'},{type:'input_value',name:'R',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_circle', function(b,g){ return 'drawCircleAbs(' + val(g,b,'X') + ',' + val(g,b,'Y') + ',' + val(g,b,'R') + ');\n'; });
  defBlock({type:'draw_polygon',message0:'draw %1 -sided polygon here',args0:[{type:'input_value',name:'SIDES',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_polygon', function(b,g){ return 'drawPolygonAbs(getSpriteProp("x"),getSpriteProp("y"),' + val(g,b,'SIDES') + ',30);\n'; });
  defBlock({type:'draw_star',message0:'draw %1 -point star here',args0:[{type:'input_value',name:'POINTS',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_star', function(b,g){ return 'drawStarAbs(getSpriteProp("x"),getSpriteProp("y"),' + val(g,b,'POINTS') + ',30,14);\n'; });
  defBlock({type:'draw_text',message0:'draw text %1 at x: %2 y: %3',args0:[{type:'input_value',name:'TEXT',check:'String'},{type:'input_value',name:'X',check:'Number'},{type:'input_value',name:'Y',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_text', function(b,g){ return 'drawTextAbs(' + val(g,b,'TEXT') + ',' + val(g,b,'X') + ',' + val(g,b,'Y') + ');\n'; });
  defBlock({type:'draw_set_fill',message0:'set fill colour to %1',args0:[{type:'input_value',name:'COLOUR',check:'Colour'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_set_fill', function(b,g){ return '_drawStyle.fill = ' + val(g,b,'COLOUR') + ';\n'; });
  defBlock({type:'draw_set_stroke',message0:'set stroke colour to %1',args0:[{type:'input_value',name:'COLOUR',check:'Colour'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_set_stroke', function(b,g){ return '_drawStyle.stroke = ' + val(g,b,'COLOUR') + ';\n'; });
  defBlock({type:'draw_set_line_width',message0:'set line width to %1',args0:[{type:'input_value',name:'W',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_set_line_width', function(b,g){ return '_drawStyle.lineWidth = ' + val(g,b,'W') + ';\n'; });
  defBlock({type:'draw_clear',message0:'clear drawing',previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_clear', function(){ return '_penTrails=[]; _drawShapes=[]; renderStage();\n'; });
  defBlock({type:'draw_rotate',message0:'rotate my sprite by %1 degrees',args0:[{type:'input_value',name:'DEG',check:'Number'}],previousStatement:null,nextStatement:null,colour:'#8B4513'});
  gen('draw_rotate', function(b,g){ return 'turn(' + val(g,b,'DEG') + ');\n'; });
}
