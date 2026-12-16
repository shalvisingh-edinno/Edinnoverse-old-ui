/* Runtime engine — ported from the standalone-html build.
   Framework-agnostic: React components subscribe via on(event, cb) instead of
   the engine touching the DOM directly. The generated Blockly program is
   executed via eval() called from inside this module, so it resolves all the
   bare function names below (moveSteps, setSpriteProp, registerStartScript, ...)
   through this module's own lexical scope — the same trick the standalone
   build used, just module-scoped instead of global-script-scoped. */
import { javascriptGenerator } from 'blockly/javascript';
import { generateArduinoSketch, workspaceHasArduinoHats } from '../blocks/arduinoBlocks.js';
import { MY_BLOCK_DEFINITION_TYPE } from '../blocks/myBlocks.js';
import {
  onAi, startPredictLoop, stopPredictLoop, getLastPrediction, getAiState,
  setConfidenceThreshold as setEngineThreshold,
} from '../ai/teachableEngine.js';
import {
  simConnect, simMotor, simMotorStop, simDrive, simServo, simBuzzer,
  simMatrixPixel, simMatrixFill, simMatrixClear, simMatrixBrightness, simMatrixRow,
  simLed, simDisplay, resetSim, setSimBoard,
  simPinMode, simDigitalWrite, simAnalogWrite, simDigitalRead, simAnalogRead,
  simSerialBegin, simSerialPrint, simTone, simNoTone,
} from '../simulator/hardwareSim.js';
import {
  findLibraryBackdrop, getAllBackdropEntries, getBackdropLibraryOptions,
} from '../sprites/backdropLibrary.js';
import {
  setStageMonitor, hideStageMonitor, isStageMonitorVisible, drawStageMonitors,
  setMonitorRenderHook, syncStageMonitorDom,
} from './stageMonitors.js';
import { getMicrophoneLoudness } from './microphoneLoudness.js';

// Re-export board sync helpers for App
export { setSimBoard, resetSim };
export {
  setStageMonitor, hideStageMonitor, isStageMonitorVisible, syncStageMonitorDom,
};

/* ---------------- event bus ---------------- */
const listeners = {};
export function on(event, cb) {
  (listeners[event] = listeners[event] || []).push(cb);
  return () => { listeners[event] = (listeners[event] || []).filter((f) => f !== cb); };
}
function emit(event, payload) { (listeners[event] || []).forEach((cb) => cb(payload)); }

function StopScriptSignal(){}

/* ---------- My Blocks (custom procedures) ---------- */
const _myBlocks = new Map();
let _warpDepth = 0, _warpDeadline = 0;
function registerMyBlock(proccode, warp, fn){
  _myBlocks.set(String(proccode), { warp: !!warp, fn: fn });
}
async function callMyBlock(proccode, me, args){
  const def = _myBlocks.get(String(proccode));
  if (!def) return;
  const caller = _activeSpriteId;
  const values = {};
  Object.keys(args || {}).forEach(function(k){
    const v = args[k];
    values[k] = (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v))) ? Number(v) : v;
  });
  if (def.warp) {
    if (_warpDepth === 0) _warpDeadline = performance.now() + 500;
    _warpDepth++;
  }
  try {
    await def.fn(me, values);
  } finally {
    if (def.warp) _warpDepth--;
    _activeSpriteId = caller;
  }
}
/* Polls _running in short chunks instead of one bare setTimeout(ms), so any
   `await sleep(...)` (control_wait, sound_play_note, sound_rest_beats,
   looks_say_for_seconds, event_broadcast_and_wait) aborts within ~50ms of the
   Stop button being clicked, rather than running to completion regardless. */
function sleep(ms){
  /* "Run without screen refresh" custom blocks skip loop yields (capped like Scratch). */
  if (_warpDepth > 0 && ms <= 16 && _running && performance.now() < _warpDeadline) {
    return Promise.resolve();
  }
  return new Promise(function(resolve, reject){
    const deadline = performance.now() + Math.max(0, ms);
    (function tick(){
      if (!_running) { reject(new StopScriptSignal()); return; }
      const remaining = deadline - performance.now();
      if (remaining <= 0) { resolve(); return; }
      setTimeout(tick, Math.min(remaining, 50));
    })();
  });
}

let canvas = null, ctx = null;
let workspace = null;
let _running = false, _gameLoopOn = false, _rafId = null;
let _frameCount = 0, _startTime = 0, _lastFrameTime = 0, _fps = 0;
let _tempo = 60, _gravity = 0.5, _fpsTarget = 60;
let _score = 0, _lives = 3, _health = 100, _maxHealth = 100;
let _timerStart = performance.now();
let _bgName = 'blank', _bgColour = '#ffffff', _platforms = [];
/** Stage backdrop list (Scratch stage costumes), ordered. */
let _backdrops = ['blank'];
let _backdropIndex = 0;
/** Image URLs for library / SVG backdrops — keyed by backdrop id. */
export const IMAGE_BACKDROPS = Object.create(null);
let _penTrails = [];
/** Scratch-style named lists (1-based item indexing in blocks). */
let _lists = Object.create(null);
let _hiddenVars = Object.create(null);
let _hiddenLists = Object.create(null);
/** Scratch variable values (display-name keyed) for monitors + scripts. */
let _varValues = Object.create(null);
let _messages = []; // {text, until}
let _keys = {}, _keysThisFrame = {};
let _mouseX = 0, _mouseY = 0, _mouseDown = false;
let _username = '';
let _answer = '';
let _volume = 100;
let _activeOscillators = [];
let _onFrameHandlers = [], _keyHandlers = [], _messageHandlers = {}, _stageClickHandlers = [];
let _spriteClickHandlers = [];
let _cloneStartHandlers = [];
let _backdropSwitchHandlers = [];
let _greaterThanHandlers = [];
let _startScripts = [];
let _prevBgName = 'blank';
let _lastGreaterFire = {};
let _aiClassHandlers = [];
let _aiOpenTrainerCb = null;
let _aiBridgeAttached = false;
let _drawStyle = { fill: '#4C97FF', stroke: '#000000', lineWidth: 2 };
let _drawShapes = [];
let _paused = false;
let _win = false, _over = false, _endMessage = '';
let _cloneCounter = 0;
let _keyListenerAttached = false;

export const COSTUME_NAMES = ['arrow','cat','ball','star','robot','spaceship','bat','coin','heart','explosion'];

/** Image-based costumes (EdiBot mascots etc.) — keyed by costume id. */
export const IMAGE_COSTUMES = {
  'edibot': '/sprites/edibot/edibot.png',
  'edibot-agritech': '/sprites/edibot/edibot-agritech.png',
  'edibot-smart-infra': '/sprites/edibot/edibot-smart-infra.png',
  'edibot-it-ai': '/sprites/edibot/edibot-it-ai.png',
  'edibot-defencetech': '/sprites/edibot/edibot-defencetech.png',
  'edibot-health-tech': '/sprites/edibot/edibot-health-tech.png',
  'edibot-automotive-tech': '/sprites/edibot/edibot-automotive-tech.png',
  'edibot-aerospace-tech': '/sprites/edibot/edibot-aerospace-tech.png',
};

const _imageCache = new Map();
function getCostumeImage(url) {
  if (!url) return null;
  if (_imageCache.has(url)) return _imageCache.get(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  img.onload = function(){ renderStage(); };
  _imageCache.set(url, img);
  return img;
}

function emojiToDataUrl(emoji) {
  try {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.font = '96px "Segoe UI Emoji","Apple Color Emoji",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(emoji, 64, 70);
    return c.toDataURL('image/png');
  } catch (_) {
    return null;
  }
}

/** Built-in procedural backdrop ids drawn by canvas code (not SVG). */
const PROCEDURAL_BACKDROPS = {
  grid: true, sky: true, space: true, underwater: true, city: true, blank: true,
  'xy-grid': true, 'xy-grid-20px': true, 'xy-grid-30px': true,
};

function resolveBackdropId(name) {
  if (!name) return _bgName;
  const n = String(name);
  if (_backdrops.indexOf(n) !== -1 || IMAGE_BACKDROPS[n] || PROCEDURAL_BACKDROPS[n]) return n;
  const hit = findLibraryBackdrop(n);
  if (hit) return hit.id;
  return n;
}

function seedBackdropImages(entries) {
  (entries || []).forEach(function(e) {
    if (e && e.id && e.image && !IMAGE_BACKDROPS[e.id]) {
      IMAGE_BACKDROPS[e.id] = e.image;
    }
  });
}

seedBackdropImages(getAllBackdropEntries());

function setBackdrop(name) {
  const id = resolveBackdropId(name);
  if (_backdrops.indexOf(id) === -1) _backdrops.push(id);
  _backdropIndex = _backdrops.indexOf(id);
  _bgName = id;
  if (IMAGE_BACKDROPS[id]) getCostumeImage(IMAGE_BACKDROPS[id]);
  renderStage();
  notifyBackdropChanged();
  emit('backdrops');
}

function nextBackdrop() {
  if (!_backdrops.length) return;
  _backdropIndex = (_backdropIndex + 1) % _backdrops.length;
  _bgName = _backdrops[_backdropIndex];
  if (IMAGE_BACKDROPS[_bgName]) getCostumeImage(IMAGE_BACKDROPS[_bgName]);
  renderStage();
  notifyBackdropChanged();
  emit('backdrops');
}

function getBackdropName(){ return _bgName; }
function getBackdropNumber(){ return _backdropIndex + 1; }
function getBackdropList(){ return _backdrops.slice(); }

function SpriteState(id){
  this.id = id;
  this.x = 0; this.y = 0;
  this.vx = 0; this.vy = 0;
  this.dir = 90;
  this.size = 40;
  this.visible = true;
  this.penDown = false;
  this.penColour = '#000000';
  this.penSize = 2;
  this.costumeIndex = 0;
  this.costumes = ['edibot'];
  this.sayText = ''; this.sayUntil = 0;
  this.isClone = false;
  this.cloneOf = null;
  this.colour = '#4C97FF';
  this.tags = [];
  this.alive = true;
  this.rotationStyle = 'all around';
  this.layer = 0;
}

const SpriteRegistry = new Map();
let _spriteOrder = [];
let _activeSpriteId = 'Player';
/** Sprites added from the sprite pane (name → creation options); re-created on every reset. */
const _projectSprites = new Map();
/** Where the default Player sprite starts on the next Run (x, y, dir). */
let _playerPlacement = { x: 0, y: 0 };
/** While set, this sprite follows the mouse until the user clicks to place it. */
let _followSpriteId = null;

function createSprite(id, opts){
  id = id || ('Sprite' + (_spriteOrder.length + 1));
  if (SpriteRegistry.has(id)) { _activeSpriteId = id; return SpriteRegistry.get(id); }
  const s = new SpriteState(id);
  if (opts) Object.assign(s, opts);
  SpriteRegistry.set(id, s);
  _spriteOrder.push(id);
  _activeSpriteId = id;
  emit('sprites');
  return s;
}
function deleteSprite(id){
  if (!SpriteRegistry.has(id)) return;
  SpriteRegistry.delete(id);
  _spriteOrder = _spriteOrder.filter(function(x){ return x !== id; });
  if (_activeSpriteId === id) _activeSpriteId = _spriteOrder[0] || null;
  emit('sprites');
}
function getActive(){ return SpriteRegistry.get(_activeSpriteId); }
function switchTo(id){ if (SpriteRegistry.has(id)) { _activeSpriteId = id; emit('sprites'); emit('costumes'); } }
function cloneSpriteAs(sourceId, newId){
  const src = SpriteRegistry.get(sourceId);
  if (!src) return null;
  const clone = new SpriteState(newId);
  Object.assign(clone, JSON.parse(JSON.stringify(src)));
  clone.id = newId;
  SpriteRegistry.set(newId, clone);
  _spriteOrder.push(newId);
  emit('sprites');
  return clone;
}

export function resetRuntime(){
  SpriteRegistry.clear(); _spriteOrder = [];
  _followSpriteId = null;
  createSprite('Player', Object.assign({ costumes: ['edibot'], costumeIndex: 0 }, _playerPlacement));
  // Warm the default EdiBot image so the stage shows it immediately
  if (IMAGE_COSTUMES.edibot) getCostumeImage(IMAGE_COSTUMES.edibot);
  _projectSprites.forEach(function(opts, name){
    createSprite(name, Object.assign({}, opts, { costumes: opts.costumes.slice() }));
  });
  _activeSpriteId = 'Player';
  // Preserve stage backdrops across program reset (Scratch keeps stage costumes)
  const savedBackdrops = _backdrops.slice();
  const savedBg = _bgName;
  _score = 0; _lives = 3; _health = 100; _maxHealth = 100;
  _bgColour = '#ffffff'; _platforms = [];
  _backdrops = savedBackdrops.length ? savedBackdrops : ['blank'];
  _backdropIndex = Math.max(0, _backdrops.indexOf(savedBg));
  if (_backdropIndex < 0) _backdropIndex = 0;
  _bgName = _backdrops[_backdropIndex] || 'blank';
  _penTrails = []; _drawShapes = []; _messages = [];
  _lists = Object.create(null);
  _hiddenVars = Object.create(null);
  _hiddenLists = Object.create(null);
  _keys = {}; _mouseX = 0; _mouseY = 0; _mouseDown = false;
  _onFrameHandlers = []; _keyHandlers = []; _messageHandlers = {}; _stageClickHandlers = [];
  _spriteClickHandlers = []; _cloneStartHandlers = [];
  _backdropSwitchHandlers = []; _greaterThanHandlers = [];
  _lastGreaterFire = {};
  _prevBgName = _bgName;
  _startScripts = [];
  _aiClassHandlers = [];
  _myBlocks.clear(); _warpDepth = 0;
  _tempo = 60; _gravity = 0.5; _fpsTarget = 60;
  _timerStart = performance.now();
  _frameCount = 0; _win = false; _over = false; _endMessage = '';
  _running = false; _paused = false;
  _answer = ''; _volume = 100;
  if (typeof window !== 'undefined') window._soundEffects = {};
  stopAllSounds();
  emit('sprites'); emit('costumes'); emit('backdrops');
  renderStage();
}

/* ---------- Stage rendering ---------- */
function spriteToCanvas(sx, sy){ return { x: 200 + sx, y: 200 - sy }; }

/** Plain Scratch-like stage fill: white in light theme, dark gray in dark theme. */
function stagePlainFill() {
  const colour = (_bgColour || '#ffffff').toLowerCase();
  const isDefaultWhite = colour === '#ffffff' || colour === '#fff' || colour === 'white';
  if (!isDefaultWhite) return _bgColour || '#ffffff';
  try {
    if (document.getElementById('blockycode-root')?.classList.contains('dark')) return '#2c2c2c';
  } catch (_) { /* ignore */ }
  return '#ffffff';
}

function drawBackground(){
  ctx.save();
  const imgUrl = IMAGE_BACKDROPS[_bgName];
  const preferImage = imgUrl && !PROCEDURAL_BACKDROPS[_bgName];
  if (preferImage) {
    const img = getCostumeImage(imgUrl);
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, 0, 0, 400, 400);
    } else {
      ctx.fillStyle = stagePlainFill();
      ctx.fillRect(0, 0, 400, 400);
    }
  } else if (_bgName === 'sky'){
    const g = ctx.createLinearGradient(0,0,0,400);
    g.addColorStop(0,'#87CEEB'); g.addColorStop(1,'#e0f7ff');
    ctx.fillStyle = g; ctx.fillRect(0,0,400,400);
    ctx.fillStyle = '#4caf50'; ctx.fillRect(0,360,400,40);
  } else if (_bgName === 'space'){
    ctx.fillStyle = '#05050f'; ctx.fillRect(0,0,400,400);
    ctx.fillStyle = '#fff';
    for (let i=0;i<60;i++){ const sx=(i*97)%400, sy=(i*53)%400; ctx.fillRect(sx, sy, (i%3===0?2:1), (i%3===0?2:1)); }
  } else if (_bgName === 'underwater'){
    const g2 = ctx.createLinearGradient(0,0,0,400);
    g2.addColorStop(0,'#0288d1'); g2.addColorStop(1,'#01579b');
    ctx.fillStyle = g2; ctx.fillRect(0,0,400,400);
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
    for (let w=0; w<400; w+=40){ ctx.beginPath(); ctx.moveTo(0,w); ctx.quadraticCurveTo(100,w-10,200,w); ctx.quadraticCurveTo(300,w+10,400,w); ctx.stroke(); }
  } else if (_bgName === 'city'){
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0,0,400,400);
    ctx.fillStyle = '#33334d';
    for (let b=0; b<8; b++){ const bw=30+((b*37)%30), bh=80+((b*61)%180); ctx.fillRect(b*50, 400-bh, bw, bh); }
  } else if (_bgName === 'grid' || _bgName === 'xy-grid' || _bgName === 'xy-grid-20px' || _bgName === 'xy-grid-30px'){
    ctx.fillStyle = _bgColour || '#ffffff'; ctx.fillRect(0,0,400,400);
    const step = _bgName === 'xy-grid-30px' ? 30 : 20;
    ctx.strokeStyle = '#e5e5f0'; ctx.lineWidth = 1;
    for (let gx=0; gx<=400; gx+=step){ ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,400); ctx.stroke(); }
    for (let gy=0; gy<=400; gy+=step){ ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(400,gy); ctx.stroke(); }
    if (_bgName === 'xy-grid') {
      ctx.strokeStyle = '#4C97FF'; ctx.beginPath(); ctx.moveTo(0,200); ctx.lineTo(400,200); ctx.stroke();
      ctx.strokeStyle = '#FF6680'; ctx.beginPath(); ctx.moveTo(200,0); ctx.lineTo(200,400); ctx.stroke();
    }
  } else if (_bgName === 'blank'){
    ctx.fillStyle = stagePlainFill(); ctx.fillRect(0,0,400,400);
  } else if (imgUrl) {
    const img = getCostumeImage(imgUrl);
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, 0, 0, 400, 400);
    } else {
      ctx.fillStyle = stagePlainFill();
      ctx.fillRect(0, 0, 400, 400);
    }
  } else {
    ctx.fillStyle = stagePlainFill(); ctx.fillRect(0,0,400,400);
  }
  _platforms.forEach(function(p){
    const c1 = spriteToCanvas(p.x - p.w/2, p.y + p.h/2);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(c1.x, c1.y, p.w, p.h);
  });
  ctx.restore();
}

function drawStarPath(cctx, cx, cy, points, outerR, innerR){
  cctx.beginPath();
  for (let i=0;i<points*2;i++){
    const r = i%2===0 ? outerR : innerR;
    const a = (Math.PI*i)/points - Math.PI/2;
    const px = cx + Math.cos(a)*r, py = cy + Math.sin(a)*r;
    if (i===0) cctx.moveTo(px,py); else cctx.lineTo(px,py);
  }
  cctx.closePath();
}

function drawCostumeShape(cctx, name, size, colour, frame){
  cctx.save();
  cctx.fillStyle = colour || '#4C97FF';
  cctx.strokeStyle = '#ffffff'; cctx.lineWidth = 2;
  const s = size;
  switch(name){
    case 'cat':
      cctx.beginPath(); cctx.arc(0,0,s/2,0,Math.PI*2); cctx.fill(); cctx.stroke();
      cctx.beginPath(); cctx.moveTo(-s/3,-s/3); cctx.lineTo(-s/2,-s*0.8); cctx.lineTo(-s/8,-s/3); cctx.closePath(); cctx.fill();
      cctx.beginPath(); cctx.moveTo(s/3,-s/3); cctx.lineTo(s/2,-s*0.8); cctx.lineTo(s/8,-s/3); cctx.closePath(); cctx.fill();
      cctx.fillStyle = '#222';
      cctx.beginPath(); cctx.arc(-s/6,-s/12,2,0,Math.PI*2); cctx.arc(s/6,-s/12,2,0,Math.PI*2); cctx.fill();
      break;
    case 'ball': {
      const rg = cctx.createRadialGradient(-s/6,-s/6,2,0,0,s/2);
      rg.addColorStop(0,'#fff'); rg.addColorStop(0.15,colour||'#4C97FF'); rg.addColorStop(1,'#00000055');
      cctx.beginPath(); cctx.arc(0,0,s/2,0,Math.PI*2); cctx.fillStyle = rg; cctx.fill(); cctx.stroke();
      break; }
    case 'star':
      drawStarPath(cctx, 0, 0, 5, s/2, s/4.5); cctx.fill(); cctx.stroke();
      break;
    case 'robot':
      cctx.fillRect(-s/3, -s/3, s*0.66, s*0.5); cctx.strokeRect(-s/3, -s/3, s*0.66, s*0.5);
      cctx.fillRect(-s/4, -s/2, s/2, s/4); cctx.strokeRect(-s/4, -s/2, s/2, s/4);
      cctx.fillStyle = '#fff';
      cctx.beginPath(); cctx.arc(-s/10,-s/2.6,1.6,0,Math.PI*2); cctx.arc(s/10,-s/2.6,1.6,0,Math.PI*2); cctx.fill();
      break;
    case 'spaceship':
      cctx.rotate(Math.PI/2);
      cctx.beginPath(); cctx.moveTo(0,-s/2); cctx.lineTo(s/3,s/3); cctx.lineTo(0,s/5); cctx.lineTo(-s/3,s/3); cctx.closePath();
      cctx.fill(); cctx.stroke();
      break;
    case 'bat':
      cctx.beginPath();
      cctx.moveTo(0,0); cctx.quadraticCurveTo(-s/2,-s/3,-s/2,0); cctx.quadraticCurveTo(-s/5,-s/6,0,0);
      cctx.quadraticCurveTo(s/5,-s/6,s/2,0); cctx.quadraticCurveTo(s/2,-s/3,0,0);
      cctx.fill(); cctx.stroke();
      cctx.fillStyle = '#ff4444';
      cctx.beginPath(); cctx.arc(-3,-3,1.5,0,Math.PI*2); cctx.arc(3,-3,1.5,0,Math.PI*2); cctx.fill();
      break;
    case 'coin':
      cctx.fillStyle = '#ffd700';
      cctx.beginPath(); cctx.arc(0,0,s/2.4,0,Math.PI*2); cctx.fill();
      cctx.strokeStyle = '#c9a400'; cctx.lineWidth = 3; cctx.stroke();
      cctx.fillStyle = '#c9a400'; cctx.font = (s/2.5)+'px Nunito'; cctx.textAlign='center'; cctx.textBaseline='middle';
      cctx.fillText('$', 0, 1);
      break;
    case 'heart':
      cctx.beginPath();
      cctx.moveTo(0, s/4);
      cctx.bezierCurveTo(-s/2, -s/6, -s/4, -s/2, 0, -s/6);
      cctx.bezierCurveTo(s/4, -s/2, s/2, -s/6, 0, s/4);
      cctx.fillStyle = '#ff4d6d'; cctx.fill(); cctx.stroke();
      break;
    case 'explosion': {
      const spikes = 8, burstR = s/2 * (0.6 + (frame||0)*0.2);
      cctx.beginPath();
      for (let i=0;i<spikes*2;i++){
        const r = i%2===0 ? burstR : burstR*0.5;
        const a = (Math.PI*i)/spikes;
        cctx.lineTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      cctx.closePath();
      cctx.fillStyle = frame===2 ? '#ffeb3b' : '#ff5722';
      cctx.fill();
      break; }
    default: // arrow, pointing right like direction 90
      cctx.rotate(Math.PI/2);
      cctx.beginPath();
      cctx.moveTo(0, -s/2); cctx.lineTo(s/3, s/2); cctx.lineTo(0, s/3); cctx.lineTo(-s/3, s/2);
      cctx.closePath(); cctx.fill(); cctx.stroke();
  }
  cctx.restore();
}

function roundRect(cctx,x,y,w,h,r){
  cctx.beginPath();
  cctx.moveTo(x+r,y); cctx.arcTo(x+w,y,x+w,y+h,r); cctx.arcTo(x+w,y+h,x,y+h,r);
  cctx.arcTo(x,y+h,x,y,r); cctx.arcTo(x,y,x+w,y,r); cctx.closePath();
}

function drawHUD(){
  /* Score / lives / hearts are Scratch variables — not painted on the stage. */
}

function getVar(name) {
  const key = String(name || 'item');
  return Object.prototype.hasOwnProperty.call(_varValues, key) ? _varValues[key] : 0;
}
function setVar(name, value) {
  _varValues[String(name || 'item')] = value;
  return value;
}
function changeVar(name, delta) {
  const key = String(name || 'item');
  const cur = Object.prototype.hasOwnProperty.call(_varValues, key) ? _varValues[key] : 0;
  const n = (typeof cur === 'number' ? cur : Number(cur) || 0) + Number(delta || 0);
  _varValues[key] = n;
  return n;
}

function showVariable(name) {
  const key = String(name || 'item');
  delete _hiddenVars[key];
  setStageMonitor('var:' + key, {
    visible: true,
    label: key,
    colour: '#FF8C1A',
    getValue: () => getVar(key),
  });
}
function hideVariable(name) {
  const key = String(name || 'item');
  _hiddenVars[key] = true;
  hideStageMonitor('var:' + key);
}
export { showVariable, hideVariable, getVar, setVar, changeVar };

/** Active sprite display name for monitor labels (Scratch: "Sprite1: x position"). */
export function getActiveSpriteLabel() {
  return _activeSpriteId || 'Sprite';
}

export function getSpritePropValue(prop, spriteId) {
  const s = SpriteRegistry.get(spriteId || _activeSpriteId);
  if (!s) return 0;
  if (prop === 'x') return s.x;
  if (prop === 'y') return s.y;
  if (prop === 'dir') return s.dir;
  if (prop === 'size') return s.size / 0.4;
  if (prop === 'costumeIndex') return s.costumeIndex + 1;
  if (prop === 'costumeName') return s.costumes[s.costumeIndex % s.costumes.length] || '';
  if (prop === 'volume') return _volume;
  return 0;
}

export function getStageSenseValue(kind) {
  if (kind === 'volume') return _volume;
  if (kind === 'answer') return _answer;
  if (kind === 'loudness') return getMicrophoneLoudness();
  if (kind === 'timer') return (performance.now() - _timerStart) / 1000;
  if (kind === 'username') return _username || '';
  if (kind === 'online') return true;
  if (kind === 'backdropNumber') return _backdropIndex + 1;
  if (kind === 'backdropName') return _bgName;
  if (kind === 'year') return new Date().getFullYear();
  if (kind === 'month') return new Date().getMonth() + 1;
  if (kind === 'date') return new Date().getDate();
  if (kind === 'dayofweek') return new Date().getDay();
  if (kind === 'hour') return new Date().getHours();
  if (kind === 'minute') return new Date().getMinutes();
  if (kind === 'second') return new Date().getSeconds();
  return 0;
}

export function renderStage(){
  if (!ctx) return;
  ctx.clearRect(0,0,400,400);
  drawBackground();

  _penTrails.forEach(function(t){
    const a = spriteToCanvas(t.x1,t.y1), b = spriteToCanvas(t.x2,t.y2);
    ctx.strokeStyle = t.colour; ctx.lineWidth = t.size; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  });

  drawPersistedShapes();

  const order = _spriteOrder.slice().sort(function(a,b){
    const sa = SpriteRegistry.get(a), sb = SpriteRegistry.get(b);
    return (sa?sa.layer:0) - (sb?sb.layer:0);
  });
  order.forEach(function(id){
    const s = SpriteRegistry.get(id);
    if (!s || !s.alive || !s.visible) return;
    const c = spriteToCanvas(s.x, s.y);
    ctx.save();
    ctx.translate(c.x, c.y);
    if (s.rotationStyle === 'left-right') {
      if (wrapDirection(s.dir) < 0) ctx.scale(-1, 1);
    } else if (s.rotationStyle !== "don't rotate") {
      ctx.rotate((s.dir - 90) * Math.PI/180);
    }
    const costume = s.costumes[s.costumeIndex % s.costumes.length] || 'arrow';
    const imgUrl = IMAGE_COSTUMES[costume];
    if (imgUrl) {
      const img = getCostumeImage(imgUrl);
      if (img && img.complete && img.naturalWidth) {
        const sSize = Math.max(24, s.size * 1.6);
        ctx.drawImage(img, -sSize / 2, -sSize / 2, sSize, sSize);
      } else {
        drawCostumeShape(ctx, 'robot', s.size, s.colour, s.costumeIndex);
      }
    } else {
      drawCostumeShape(ctx, costume, s.size, s.colour, s.costumeIndex);
    }
    ctx.restore();
    if (s.sayText && performance.now() < s.sayUntil){
      ctx.save();
      ctx.font = '12px Nunito, sans-serif';
      const w = ctx.measureText(s.sayText).width + 16;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
      roundRect(ctx, c.x - w/2, c.y - s.size/2 - 34, w, 24, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#222'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText(s.sayText, c.x, c.y - s.size/2 - 22);
      ctx.restore();
    } else if (s.sayText){ s.sayText = ''; }
  });

  drawHUD();
  drawStageMonitors(ctx);
  try { syncStageMonitorDom(); } catch (_) { /* ignore */ }

  _messages = _messages.filter(function(m){ return performance.now() < m.until; });
  if (_messages.length){
    ctx.save();
    ctx.font = 'bold 20px Nunito, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='rgba(0,0,0,.6)'; ctx.fillRect(60,170,280,60);
    ctx.fillStyle='#fff'; ctx.fillText(_messages[_messages.length-1].text, 200, 200);
    ctx.restore();
  }
  if (_over || _win){
    ctx.save();
    ctx.fillStyle='rgba(0,0,0,.65)'; ctx.fillRect(0,0,400,400);
    ctx.fillStyle = _win ? '#8bffb0' : '#ff8080';
    ctx.font='bold 26px Nunito, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(_endMessage || (_win ? 'You Win!' : 'Game Over!'), 200, 200);
    ctx.restore();
  }
}

/* ---------- Pen ---------- */
function addPenTrail(x1,y1,x2,y2,colour,size){ _penTrails.push({x1:x1,y1:y1,x2:x2,y2:y2,colour:colour,size:size}); }

/* ---------- Scratch Variables / Lists ---------- */
function ensureList(name) {
  const key = String(name || 'list');
  if (!_lists[key]) _lists[key] = [];
  return _lists[key];
}
function listAdd(name, item) { ensureList(name).push(item); }
function listDelete(name, index) {
  const list = ensureList(name);
  const i = Math.floor(Number(index)) - 1;
  if (i >= 0 && i < list.length) list.splice(i, 1);
}
function listDeleteAll(name) { ensureList(name).length = 0; }
function listInsert(name, index, item) {
  const list = ensureList(name);
  let i = Math.floor(Number(index)) - 1;
  if (i < 0) i = 0;
  if (i > list.length) i = list.length;
  list.splice(i, 0, item);
}
function listReplace(name, index, item) {
  const list = ensureList(name);
  const i = Math.floor(Number(index)) - 1;
  if (i >= 0 && i < list.length) list[i] = item;
}
function listItem(name, index) {
  const list = ensureList(name);
  const i = Math.floor(Number(index)) - 1;
  return (i >= 0 && i < list.length) ? list[i] : '';
}
function listItemNum(name, item) {
  const list = ensureList(name);
  const idx = list.findIndex((v) => String(v) === String(item));
  return idx < 0 ? 0 : idx + 1;
}
function listLength(name) { return ensureList(name).length; }
function listContains(name, item) {
  return ensureList(name).some((v) => String(v) === String(item));
}
function showList(name) {
  const key = String(name || 'list');
  delete _hiddenLists[key];
  setStageMonitor('list:' + key, {
    visible: true,
    kind: 'list',
    label: key,
    colour: '#FC662C',
    getItems: () => ensureList(key),
  });
}
function hideList(name) {
  const key = String(name || 'list');
  _hiddenLists[key] = true;
  hideStageMonitor('list:' + key);
}

/* ---------- Motion helpers ----------
   Directions follow Scratch: 90 = right, 0 = up, 180 = down, -90 = left (clockwise). */
const STAGE_EDGE = 200;
function wrapDirection(dir){
  const d = Number(dir);
  if (!Number.isFinite(d)) return 90;
  const r = ((d + 180) % 360 + 360) % 360 - 180;
  return r === -180 ? 180 : r;
}
/** Keep the sprite's centre on the stage, so at worst half of it shows at the edge. */
function keepOnStage(s){
  s.x = Math.max(-STAGE_EDGE, Math.min(STAGE_EDGE, Number(s.x) || 0));
  s.y = Math.max(-STAGE_EDGE, Math.min(STAGE_EDGE, Number(s.y) || 0));
}
function moveSteps(steps){
  const s = getActive(); if (!s) return;
  const rad = s.dir * Math.PI/180;
  const ox = s.x, oy = s.y;
  s.x += steps * (Math.round(Math.sin(rad) * 1e10) / 1e10);
  s.y += steps * (Math.round(Math.cos(rad) * 1e10) / 1e10);
  keepOnStage(s);
  if (s.penDown) addPenTrail(ox, oy, s.x, s.y, s.penColour, s.penSize);
  renderStage();
}
function turn(delta){ const s=getActive(); if(!s) return; s.dir = wrapDirection(s.dir + Number(delta || 0)); renderStage(); }
function bounceIfOnEdge(){
  const s = getActive(); if (!s) return;
  const half = s.size/2;
  if (s.x > 200-half){ s.x = 200-half; s.dir = wrapDirection(-s.dir); }
  if (s.x < -200+half){ s.x = -200+half; s.dir = wrapDirection(-s.dir); }
  if (s.y > 200-half){ s.y = 200-half; s.dir = wrapDirection(180 - s.dir); }
  if (s.y < -200+half){ s.y = -200+half; s.dir = wrapDirection(180 - s.dir); }
  renderStage();
}

function resolveTargetXY(target){
  if (target === '_mouse_') return { x: _mouseX - 200, y: 200 - _mouseY };
  if (target === '_random_') return { x: Math.random() * 400 - 200, y: Math.random() * 400 - 200 };
  const o = SpriteRegistry.get(target);
  if (o) return { x: o.x, y: o.y };
  return null;
}
function gotoTarget(target){
  const p = resolveTargetXY(target);
  if (p) gotoXY(p.x, p.y);
}
function pointTowards(target){
  const s = getActive(); if (!s) return;
  const p = resolveTargetXY(target);
  if (!p) return;
  if (p.x === s.x && p.y === s.y) return;
  s.dir = wrapDirection(90 - Math.atan2(p.y - s.y, p.x - s.x) * 180 / Math.PI);
  renderStage();
}
async function glideToXY(secs, x, y){
  const me = _activeSpriteId;
  const s = SpriteRegistry.get(me); if (!s) return;
  const sx = s.x, sy = s.y;
  x = Math.max(-STAGE_EDGE, Math.min(STAGE_EDGE, Number(x) || 0));
  y = Math.max(-STAGE_EDGE, Math.min(STAGE_EDGE, Number(y) || 0));
  const steps = Math.max(1, Math.round(Number(secs) * 60));
  for (let i = 1; i <= steps; i++){
    if (!_running || !SpriteRegistry.has(me)) return;
    _activeSpriteId = me;
    const sp = SpriteRegistry.get(me); if (!sp) return;
    sp.x = sx + (Number(x) - sx) * (i / steps);
    sp.y = sy + (Number(y) - sy) * (i / steps);
    renderStage();
    await sleep(1000 / 60);
  }
}
async function glideToTarget(secs, target){
  const p = resolveTargetXY(target);
  if (!p) return;
  await glideToXY(secs, p.x, p.y);
}

/* ---------- Sound ---------- */
let _audioCtx = null;
function getAudioCtx(){
  if (!_audioCtx){
    try { _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch(e){ console.warn('Web Audio not available'); }
  }
  return _audioCtx;
}
let _soundGeneration = 0;
function stopAllSounds(){
  _soundGeneration++;
  _activeOscillators.forEach(function(o){ try { o.stop(); } catch (_) { /* ignore */ } });
  _activeOscillators = [];
}
/** Scratch pitch effect: 10 units = one semitone, limited to ±3 octaves. */
function pitchEffectSemitones(){
  const pitch = Number((typeof window !== 'undefined' && window._soundEffects?.pitch) || 0);
  return Number.isFinite(pitch) ? Math.max(-360, Math.min(360, pitch)) / 10 : 0;
}
function playNote(midiNote, beats, semitoneShift){
  const ctxA = getAudioCtx(); if (!ctxA) return Promise.resolve();
  const osc = ctxA.createOscillator(), gain = ctxA.createGain();
  osc.connect(gain); gain.connect(ctxA.destination);
  osc.frequency.value = 440 * Math.pow(2, (Number(midiNote) + (semitoneShift || 0) - 69)/12);
  osc.type = 'triangle';
  const vol = Math.max(0.001, (_volume / 100) * 0.2);
  gain.gain.setValueAtTime(vol, ctxA.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctxA.currentTime + (60/_tempo)*beats);
  const duration = (60/_tempo) * beats;
  osc.start(); osc.stop(ctxA.currentTime + duration);
  _activeOscillators.push(osc);
  osc.onended = function(){ _activeOscillators = _activeOscillators.filter(function(x){ return x !== osc; }); };
  return sleep(duration*1000);
}
function playBeep(){ return playNote(69, 0.2, pitchEffectSemitones()); }
/** Recorded clips live in public/sounds/blockycode/<name>.mp3 (or .wav), e.g. meow.mp3. */
const NAMED_SOUND_DIR = '/sounds/blockycode/';
const NAMED_SOUND_EXTENSIONS = ['mp3', 'wav'];
const _namedSoundBuffers = new Map();
function loadNamedSound(ctxA, name){
  const key = String(name || '').toLowerCase();
  if (!_namedSoundBuffers.has(key)){
    const load = NAMED_SOUND_EXTENSIONS.reduce(function(prev, ext){
      return prev.then(function(buffer){
        if (buffer) return buffer;
        return fetch(NAMED_SOUND_DIR + encodeURIComponent(key) + '.' + ext)
          .then(function(res){ return res.ok ? res.arrayBuffer() : null; })
          .then(function(data){ return data ? ctxA.decodeAudioData(data) : null; })
          .catch(function(){ return null; });
      });
    }, Promise.resolve(null));
    _namedSoundBuffers.set(key, load);
  }
  return _namedSoundBuffers.get(key);
}
function playNamedSoundTone(name){
  const map = { Meow: 55, Cheer: 72, Boing: 40, Beep: 69, Pop: 80 };
  const note = map[name] || 60;
  const beats = name === 'Cheer' ? 0.8 : 0.35;
  return playNote(note, beats, pitchEffectSemitones());
}
function playNamedSound(name, wait){
  const ctxA = getAudioCtx();
  if (!ctxA) return Promise.resolve();
  const generation = _soundGeneration;
  const p = loadNamedSound(ctxA, name).then(function(buffer){
    if (generation !== _soundGeneration) return;
    if (!buffer) return playNamedSoundTone(name);
    const src = ctxA.createBufferSource(), gain = ctxA.createGain();
    src.buffer = buffer;
    src.playbackRate.value = Math.pow(2, pitchEffectSemitones() / 12);
    gain.gain.value = Math.max(0, Math.min(100, _volume)) / 100;
    src.connect(gain); gain.connect(ctxA.destination);
    src.start();
    _activeOscillators.push(src);
    return new Promise(function(resolve){
      src.onended = function(){
        _activeOscillators = _activeOscillators.filter(function(x){ return x !== src; });
        resolve();
      };
    });
  });
  return wait ? p : Promise.resolve();
}

/* ---------- Sensing ---------- */
function touchingEdge(){ const s=getActive(); if(!s) return false; const h=s.size/2; return s.x>200-h || s.x<-200+h || s.y>200-h || s.y<-200+h; }
function distanceToCenter(){ const s=getActive(); if(!s) return 0; return Math.sqrt(s.x*s.x+s.y*s.y); }
function distanceToTarget(target){
  const s = getActive(); if (!s) return 9999;
  if (target === '_mouse_') return Math.hypot((_mouseX - 200) - s.x, (200 - _mouseY) - s.y);
  return distanceToSprite(target);
}
function touchingTarget(target){
  const s = getActive(); if (!s) return false;
  if (target === '_edge_') return touchingEdge();
  if (target === '_mouse_') {
    const mx = _mouseX - 200, my = 200 - _mouseY;
    const h = s.size / 2;
    return Math.abs(mx - s.x) <= h && Math.abs(my - s.y) <= h;
  }
  return touchingSpriteId(target);
}
function hexToRgb(hex){
  const h = String(hex || '').replace('#','');
  if (h.length === 3) return { r: parseInt(h[0]+h[0],16), g: parseInt(h[1]+h[1],16), b: parseInt(h[2]+h[2],16) };
  if (h.length >= 6) return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
  return { r: 0, g: 0, b: 0 };
}
function touchingColour(colour){
  if (!ctx || !canvas) return false;
  const s = getActive(); if (!s) return false;
  const c = spriteToCanvas(s.x, s.y);
  const half = Math.max(4, Math.floor(s.size / 2));
  const x0 = Math.max(0, Math.floor(c.x - half));
  const y0 = Math.max(0, Math.floor(c.y - half));
  const w = Math.min(canvas.width - x0, half * 2);
  const h = Math.min(canvas.height - y0, half * 2);
  if (w <= 0 || h <= 0) return false;
  let data;
  try { data = ctx.getImageData(x0, y0, w, h).data; }
  catch (_) { return false; }
  const want = hexToRgb(colour);
  for (let i = 0; i < data.length; i += 16) {
    if (Math.abs(data[i] - want.r) < 40 && Math.abs(data[i+1] - want.g) < 40 && Math.abs(data[i+2] - want.b) < 40 && data[i+3] > 20) {
      return true;
    }
  }
  return false;
}
async function askAndWait(question){
  const me = _activeSpriteId;
  saySprite(String(question ?? ''));
  await sleep(50);
  const ans = window.prompt(String(question ?? 'Ask:'), '') ;
  _answer = ans == null ? '' : String(ans);
  _activeSpriteId = me;
  const s = SpriteRegistry.get(me);
  if (s) { s.sayText = ''; renderStage(); }
}

/* ---------- Physics / Collisions ---------- */
function spritesOverlap(a,b){
  if (!a||!b) return false;
  const halfA=a.size/2, halfB=b.size/2;
  return Math.abs(a.x-b.x) < halfA+halfB && Math.abs(a.y-b.y) < halfA+halfB;
}
function touchingTag(tag){
  const s = getActive(); if (!s) return false;
  for (let i=0;i<_spriteOrder.length;i++){
    const o = SpriteRegistry.get(_spriteOrder[i]);
    if (o && o!==s && o.alive && o.tags.indexOf(tag)!==-1 && spritesOverlap(s,o)) return true;
  }
  return false;
}
function touchingSpriteId(id){
  const s=getActive(), o=SpriteRegistry.get(id);
  return spritesOverlap(s,o);
}

/* ---------- Game loop ---------- */
function registerStartScript(fn){ _startScripts.push(fn); }
function registerFrameHandler(fn){ _onFrameHandlers.push(fn); }
function registerKeyHandler(key, fn){ _keyHandlers.push({key:key, fn:fn}); }
function registerStageClickHandler(fn){ _stageClickHandlers.push(fn); }
function registerSpriteClickHandler(fn){ _spriteClickHandlers.push(fn); }
function registerCloneStartHandler(fn){ _cloneStartHandlers.push(fn); }
function registerBackdropSwitchHandler(backdrop, fn){ _backdropSwitchHandlers.push({ backdrop: backdrop, fn: fn }); }
function registerGreaterThanHandler(kind, threshold, fn){
  _greaterThanHandlers.push({ kind: kind, threshold: Number(threshold) || 0, fn: fn, fired: false });
}
function notifyBackdropChanged(){
  if (_bgName === _prevBgName) return;
  _prevBgName = _bgName;
  _backdropSwitchHandlers.forEach(function(h){
    if (h.backdrop === _bgName || h.backdrop === 'any') runSafely(h.fn);
  });
}
function pollGreaterThanHats(){
  _greaterThanHandlers.forEach(function(h, i){
    let v = 0;
    if (h.kind === 'timer') v = (performance.now() - _timerStart) / 1000;
    else if (h.kind === 'loudness') v = getMicrophoneLoudness();
    if (v > h.threshold) {
      if (!h.fired) { h.fired = true; runSafely(h.fn); }
    } else {
      h.fired = false;
    }
  });
}
function registerMessageHandler(msg, fn){ (_messageHandlers[msg] = _messageHandlers[msg]||[]).push(fn); }
function broadcast(msg){ (_messageHandlers[msg]||[]).forEach(function(fn){ runSafely(fn); }); }
function registerAiClassHandler(label, fn){ _aiClassHandlers.push({ label: String(label || ''), fn: fn }); }

/* ---- AI helpers (resolved by eval'd Blockly code) ---- */
function aiTopClass(){ return (getLastPrediction().label || ''); }
function aiConfidence(){ return Number(getLastPrediction().confidence || 0); }
function aiConfidenceOf(label){
  const scores = getLastPrediction().scores || {};
  return Number(scores[label] || 0);
}
function aiIsClass(label){
  const st = getAiState();
  const pred = getLastPrediction();
  return pred.label === String(label || '') && pred.confidence >= (st.confidenceThreshold || 0.55);
}
function aiModelReady(){ return !!getAiState().trained; }
function setAiThreshold(v){ setEngineThreshold(v); }
function openAiTrainer(){ if (_aiOpenTrainerCb) _aiOpenTrainerCb(); }
async function startAiRecognition(){
  try {
    startPredictLoop();
    logToConsole('🤖 AI recognition running', 'log');
  } catch (e) {
    logToConsole('AI: ' + (e && e.message ? e.message : e) + ' — open Train AI, capture samples, and train first.', 'warn');
  }
}
function stopAiRecognition(){ stopPredictLoop(); logToConsole('🤖 AI recognition stopped', 'log'); }

export function setAiTrainerOpener(cb){ _aiOpenTrainerCb = cb; }

export function attachAiBridge(){
  if (_aiBridgeAttached) return;
  _aiBridgeAttached = true;
  onAi('classDetected', function(pred){
    if (!_running) return;
    _aiClassHandlers.forEach(function(h){
      if (h.label === pred.label) runSafely(h.fn);
    });
  });
  onAi('prediction', function(pred){
    emit('aiPrediction', pred);
  });
}

function runSafely(fn){
  try {
    const r = fn();
    if (r && typeof r.catch === 'function') r.catch(function(e){ if(!(e instanceof StopScriptSignal)) logError(e); });
  } catch(e){ if(!(e instanceof StopScriptSignal)) logError(e); }
}
function logError(e){ logToConsole('❌ ' + (e && e.message ? e.message : e), 'error'); }

function gameLoopTick(ts){
  if (!_running) return;
  if (!_paused){
    _frameCount++;
    const dt = ts - _lastFrameTime; _lastFrameTime = ts;
    if (dt > 0) _fps = Math.round(1000/dt);
    _onFrameHandlers.forEach(function(h){ runSafely(h); });
    pollGreaterThanHats();
    renderStage();
    emit('fps', _fps);
  }
  _rafId = requestAnimationFrame(gameLoopTick);
}
function startGameLoop(){
  if (_gameLoopOn) return;
  _gameLoopOn = true; _lastFrameTime = performance.now();
  _rafId = requestAnimationFrame(gameLoopTick);
}
function stopGameLoop(){ _gameLoopOn = false; if (_rafId) cancelAnimationFrame(_rafId); _rafId = null; }

/* ---------- Property helpers exposed to generated code ---------- */
function setSpriteProp(k,v){
  const s=getActive(); if(!s) return;
  s[k] = k === 'dir' ? wrapDirection(v) : v;
  if (k === 'x' || k === 'y') keepOnStage(s);
  renderStage();
}
function changeSpriteProp(k,v){
  const s=getActive(); if(!s) return;
  s[k]=(s[k]||0)+v;
  if (k === 'x' || k === 'y') keepOnStage(s);
  if (k === 'dir') s.dir = wrapDirection(s.dir);
  renderStage();
}
function getSpriteProp(k){ const s=getActive(); return s ? s[k] : 0; }
function gotoXY(x,y){ setSpriteProp('x',x); setSpriteProp('y',y); }
function saySprite(text){ const s=getActive(); if(!s) return; s.sayText=String(text); s.sayStyle='say'; s.sayUntil=performance.now()+9999999; renderStage(); }
function saySpriteFor(text,secs){ const s=getActive(); if(!s) return Promise.resolve(); s.sayText=String(text); s.sayStyle='say'; s.sayUntil=performance.now()+secs*1000; renderStage(); return sleep(secs*1000).then(function(){ s.sayText=''; renderStage(); }); }
function thinkSprite(text){ const s=getActive(); if(!s) return; s.sayText=String(text); s.sayStyle='think'; s.sayUntil=performance.now()+9999999; renderStage(); }
function thinkSpriteFor(text,secs){ const s=getActive(); if(!s) return Promise.resolve(); s.sayText=String(text); s.sayStyle='think'; s.sayUntil=performance.now()+secs*1000; renderStage(); return sleep(secs*1000).then(function(){ s.sayText=''; renderStage(); }); }
function colourTouchingColour(c1, c2){
  // Approximate: treat as touchingColour(c2) for curriculum use
  return touchingColour(c2);
}
function stampSprite(){ const s=getActive(); if(!s) return; addPenTrail(s.x,s.y,s.x,s.y,s.colour,s.size); renderStage(); }
function addTag(tag){ const s=getActive(); if(!s) return; if(s.tags.indexOf(tag)===-1) s.tags.push(tag); }
function distanceToSprite(name){ const s=getActive(), o=SpriteRegistry.get(name); if(!s||!o) return 9999; return Math.hypot(s.x-o.x,s.y-o.y); }
function isKeyPressed(k){ if(k==='any') return Object.keys(_keys).some(function(kk){return _keys[kk];}); if(k==='space') return !!_keys[' '] || !!_keys['space']; return !!_keys[k]; }
function isKeyJustPressed(k){ return !!_keysThisFrame[k]; }
function cloneActive(){ return cloneSpriteNamed(_activeSpriteId); }
function cloneSpriteNamed(name){
  const sourceId = name || _activeSpriteId;
  if (!SpriteRegistry.has(sourceId)) return null;
  _cloneCounter++;
  const id = sourceId + '_clone' + _cloneCounter;
  const clone = cloneSpriteAs(sourceId, id);
  if (!clone) return null;
  clone.isClone = true;
  clone.cloneOf = sourceId;
  /* Clone hats run synchronously up to their first await and switch the active
     sprite to the clone; hand it back so the creating script keeps moving itself. */
  const creator = _activeSpriteId;
  _cloneStartHandlers.forEach(function(fn){
    runSafely(async function(){
      try { await fn(id); }
      catch(e){ if(!(e instanceof StopScriptSignal)) logError(e); }
    });
    _activeSpriteId = creator;
  });
  return clone;
}
function deleteThisClone(){
  const s = getActive();
  if (!s) return;
  if (s.isClone) deleteSprite(s.id);
}
function spawnCloneAt(name,x,y){
  const template = SpriteRegistry.get(name);
  _cloneCounter++;
  const id = name+'_'+_cloneCounter;
  const clone = template ? cloneSpriteAs(name, id) : createSprite(id);
  clone.x = x; clone.y = y;
  _activeSpriteId = id;
  return clone;
}
function destroySelf(){ deleteSprite(_activeSpriteId); }
function destroyAllWithTag(tag){ _spriteOrder.slice().forEach(function(id){ const s=SpriteRegistry.get(id); if(s && s.tags.indexOf(tag)!==-1) deleteSprite(id); }); }
function countWithTag(tag){ return _spriteOrder.filter(function(id){ const s=SpriteRegistry.get(id); return s && s.tags.indexOf(tag)!==-1; }).length; }
function spriteIdsWithTag(tag){ return _spriteOrder.filter(function(id){ const s=SpriteRegistry.get(id); return s && s.tags.indexOf(tag)!==-1; }); }
function applyGravity(){ const s=getActive(); if(!s) return; s.vy -= _gravity; }
function applyVelocity(){ const s=getActive(); if(!s) return; s.x += s.vx; s.y += s.vy; renderStage(); }
function bounceOffEdges(){
  const s=getActive(); if(!s) return; const h=s.size/2;
  if (s.x>200-h){ s.x=200-h; s.vx=-Math.abs(s.vx); }
  if (s.x<-200+h){ s.x=-200+h; s.vx=Math.abs(s.vx); }
  if (s.y>200-h){ s.y=200-h; s.vy=-Math.abs(s.vy); }
  if (s.y<-200+h){ s.y=-200+h; s.vy=Math.abs(s.vy); }
}
function landOnFloor(floorY){ const s=getActive(); if(!s) return; const h=s.size/2; if (s.y-h<floorY){ s.y=floorY+h; s.vy=0; } }
function addPlatform(x,y,w,h){ _platforms.push({x:x,y:y,w:w,h:h}); renderStage(); }
function showMessage(text,secs){ _messages.push({text:text, until:performance.now()+secs*1000}); renderStage(); }
function switchCostume(name){ const s=getActive(); if(!s) return; let idx=s.costumes.indexOf(name); if(idx===-1){ s.costumes.push(name); idx=s.costumes.length-1; } s.costumeIndex=idx; renderStage(); emit('costumes'); }
function nextCostume(){ const s=getActive(); if(!s) return; s.costumeIndex=(s.costumeIndex+1)%s.costumes.length; renderStage(); }
function getCostumeName(){ const s=getActive(); return s ? s.costumes[s.costumeIndex%s.costumes.length] : ''; }
function mouseDistanceToSprite(){ const s=getActive(); if(!s) return 9999; return Math.hypot((_mouseX-200)-s.x, (200-_mouseY)-s.y); }
function gamepadButton(idx){ const gps=navigator.getGamepads?navigator.getGamepads():[]; const gp=gps&&gps[0]; return !!(gp && gp.buttons[idx] && gp.buttons[idx].pressed); }
function gamepadAxis(idx){ const gps=navigator.getGamepads?navigator.getGamepads():[]; const gp=gps&&gps[0]; return gp && gp.axes[idx] ? gp.axes[idx] : 0; }
function getUsername(){ if (!_username) _username = prompt('What is your name?') || 'Player'; return _username; }
function requestRestart(){ resetRuntime(); runProgram(); }
function endGame(win,message){ if (_over||_win) return; _win=win; _over=!win; _endMessage=message; _running=false; stopGameLoop(); renderStage(); }

/* Drawing-category blocks (draw_line, draw_rect, ...) record a persistent shape
   descriptor instead of painting the canvas directly — the continuous render
   loop clears and redraws the whole stage every frame, so a one-off ctx call
   here would be wiped within a few milliseconds. drawPersistedShapes() replays
   everything in _drawShapes on every renderStage() call, the same way pen
   trails already work. Each shape captures _drawStyle at the time it was
   drawn, so later set_fill/set_stroke calls don't retroactively recolour it. */
function pushShape(shape){ _drawShapes.push(Object.assign({ fill: _drawStyle.fill, stroke: _drawStyle.stroke, lineWidth: _drawStyle.lineWidth }, shape)); renderStage(); }
function drawLineAbs(x1,y1,x2,y2){ pushShape({ type:'line', x1,y1,x2,y2 }); }
function drawRectAbs(x,y,w,h){ pushShape({ type:'rect', x,y,w,h }); }
function drawCircleAbs(x,y,r){ pushShape({ type:'circle', x,y,r }); }
function drawPolygonAbs(x,y,sides,r){ pushShape({ type:'polygon', x,y,sides,r }); }
function drawStarAbs(x,y,points,outerR,innerR){ pushShape({ type:'star', x,y,points,outerR,innerR }); }
function drawTextAbs(text,x,y){ pushShape({ type:'text', text,x,y }); }

function drawPersistedShapes(){
  _drawShapes.forEach(function(sh){
    ctx.fillStyle = sh.fill; ctx.strokeStyle = sh.stroke; ctx.lineWidth = sh.lineWidth;
    if (sh.type === 'line'){
      const a = spriteToCanvas(sh.x1,sh.y1), b = spriteToCanvas(sh.x2,sh.y2);
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
    } else if (sh.type === 'rect'){
      const c = spriteToCanvas(sh.x - sh.w/2, sh.y + sh.h/2);
      ctx.fillRect(c.x,c.y,sh.w,sh.h); ctx.strokeRect(c.x,c.y,sh.w,sh.h);
    } else if (sh.type === 'circle'){
      const c = spriteToCanvas(sh.x, sh.y);
      ctx.beginPath(); ctx.arc(c.x,c.y,sh.r,0,Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (sh.type === 'polygon'){
      const c = spriteToCanvas(sh.x, sh.y);
      ctx.beginPath();
      for (let i=0;i<sh.sides;i++){ const a=(Math.PI*2*i)/sh.sides-Math.PI/2; const px=c.x+sh.r*Math.cos(a), py=c.y+sh.r*Math.sin(a); i===0?ctx.moveTo(px,py):ctx.lineTo(px,py); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (sh.type === 'star'){
      const c = spriteToCanvas(sh.x, sh.y);
      drawStarPath(ctx,c.x,c.y,sh.points,sh.outerR,sh.innerR); ctx.fill(); ctx.stroke();
    } else if (sh.type === 'text'){
      const c = spriteToCanvas(sh.x, sh.y);
      ctx.font = '14px Nunito, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(sh.text, c.x, c.y);
    }
  });
}

/* =========================================================================
   CODE GENERATION + EXECUTION
   ========================================================================= */
const JS = javascriptGenerator;
const HAT_TYPES = ['event_when_flag_clicked','game_on_start','game_on_frame','event_when_key_pressed','event_when_stage_clicked','event_when_this_sprite_clicked','event_when_backdrop_switches','event_when_greater_than','event_when_i_receive','control_start_as_clone','arduino_setup','arduino_loop','arduino_setup_loop','edinno_on_start','edinno_forever','ai_when_detect'];
/* Hat blocks are structural markers only — their own generated code is empty.
   generateCode() reads the next-stack (or SETUP/LOOP statement inputs) and wraps
   that body itself per hat type. */
HAT_TYPES.forEach(function(t){ JS.forBlock[t] = function(){ return ''; }; });

function wrapScriptBody(stmts, meExpr){
  return 'async function(){\nconst __me = ' + meExpr + ';\n_activeSpriteId=__me;\ntry{\n' + (stmts || '') + '\n}catch(e){if(!(e instanceof StopScriptSignal))throw e;}\n}';
}

function stackToCode(generator, block){
  if (!block) return '';
  try {
    const raw = generator.blockToCode(block);
    if (Array.isArray(raw)) return raw[0] || '';
    return raw || '';
  } catch (e) {
    logError(e);
    return '';
  }
}

function nextStackCode(generator, hat){
  return stackToCode(generator, hat && hat.getNextBlock ? hat.getNextBlock() : null);
}

function inputStackCode(generator, block, name){
  try {
    return generator.statementToCode(block, name) || '';
  } catch (e) {
    logError(e);
    return '';
  }
}

function foreverLoopBody(stmts){
  return 'while(_running){\n' + (stmts || '') + '\nawait sleep(1);\n}';
}

/* Scripts interleave at every await, so each statement re-selects its own sprite. */
const RUN_STATEMENT_PREFIX = "if(typeof __me!=='undefined')_activeSpriteId=__me;\n";

function generateCode(forRun){
  const generator = javascriptGenerator;
  const savedPrefix = generator.STATEMENT_PREFIX;
  generator.STATEMENT_PREFIX = forRun ? RUN_STATEMENT_PREFIX : savedPrefix;
  try {
    return generateScriptsCode(generator);
  } finally {
    generator.STATEMENT_PREFIX = savedPrefix;
  }
}

function generateScriptsCode(generator){
  generator.init(workspace);
  const topBlocks = workspace.getTopBlocks(true);
  let out = '';
  topBlocks.forEach(function(block){
    if (typeof block.isEnabled === 'function' && !block.isEnabled()) return;
    const stmts = nextStackCode(generator, block);
    switch(block.type){
      case 'event_when_flag_clicked':
      case 'game_on_start':
      case 'edinno_on_start':
      case 'arduino_setup':
        out += '\nregisterStartScript(' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break;
      case 'arduino_setup_loop': {
        const setupStmts = inputStackCode(generator, block, 'SETUP');
        const loopStmts = inputStackCode(generator, block, 'LOOP');
        out += '\nregisterStartScript(' + wrapScriptBody(setupStmts, '_activeSpriteId') + ');\n';
        out += '\nregisterStartScript(' + wrapScriptBody(foreverLoopBody(loopStmts), '_activeSpriteId') + ');\n';
        break;
      }
      case 'arduino_loop':
      case 'edinno_forever':
        /* Delay/wait blocks need a single async loop, not a per-frame handler. */
        out += '\nregisterStartScript(' + wrapScriptBody(foreverLoopBody(stmts), '_activeSpriteId') + ');\n';
        break;
      case 'game_on_frame':
        out += '\nregisterFrameHandler(' + wrapScriptBody(stmts, '_activeSpriteId').replace('throw e;','logError(e);') + ');\n';
        break;
      case 'event_when_key_pressed': {
        const key = block.getFieldValue('KEY') || 'space';
        out += '\nregisterKeyHandler(' + JSON.stringify(key) + ', ' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break; }
      case 'event_when_stage_clicked':
        out += '\nregisterStageClickHandler(' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break;
      case 'event_when_this_sprite_clicked':
        out += '\nregisterSpriteClickHandler(' + wrapScriptBody(stmts, 'arguments[0]') + ');\n';
        break;
      case 'event_when_backdrop_switches': {
        const bd = block.getFieldValue('BACKDROP') || 'blank';
        out += '\nregisterBackdropSwitchHandler(' + JSON.stringify(bd) + ', ' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break; }
      case 'event_when_greater_than': {
        const when = block.getFieldValue('WHEN') || 'timer';
        let thr = '10';
        try {
          thr = generator.valueToCode(block, 'VALUE', 99) || '10';
        } catch (_) { /* ignore */ }
        out += '\nregisterGreaterThanHandler(' + JSON.stringify(when) + ', ' + thr + ', ' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break; }
      case 'control_start_as_clone':
        out += '\nregisterCloneStartHandler(' + wrapScriptBody(stmts, 'arguments[0]') + ');\n';
        break;
      case 'event_when_i_receive': {
        const msg = block.getFieldValue('MESSAGE') || 'message1';
        out += '\nregisterMessageHandler(' + JSON.stringify(msg) + ', ' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break; }
      case 'ai_when_detect': {
        const label = block.getFieldValue('LABEL') || 'shoot';
        out += '\nregisterAiClassHandler(' + JSON.stringify(label) + ', ' + wrapScriptBody(stmts, '_activeSpriteId') + ');\n';
        break; }
      case MY_BLOCK_DEFINITION_TYPE: {
        const proto = typeof block.getMyBlockPrototype === 'function' ? block.getMyBlockPrototype() : null;
        if (!proto) break;
        out += '\nregisterMyBlock(' + JSON.stringify(proto.proccode) + ', ' + (proto.warp ? 'true' : 'false') +
          ', async function(__me, __args){\n_activeSpriteId=__me;\n' + stmts + '\n});\n';
        break; }
      default:
        out += '\n' + stackToCode(generator, block);
    }
  });
  return generator.finish(out);
}

function attachKeyListeners(){
  if (_keyListenerAttached) return;
  _keyListenerAttached = true;
  document.addEventListener('keydown', function(e){
    const k = e.key === ' ' ? 'space' : e.key;
    if (!_keys[k]) _keysThisFrame[k] = true;
    _keys[k] = true;
    if (_running){
      _keyHandlers.forEach(function(h){ if (h.key===k) runSafely(h.fn); });
    }
  });
  document.addEventListener('keyup', function(e){
    const k = e.key === ' ' ? 'space' : e.key;
    _keys[k] = false;
  });
  setInterval(function(){ _keysThisFrame = {}; }, 16);
}

function clearConsole(){ emit('consoleClear'); }
function logToConsole(msg, cls){ emit('console', { msg, cls: cls || 'log' }); }
function displayGeneratedCode(code){ emit('code', code); }

/* ---------------- Public API ---------------- */
export function initEngine(canvasEl){
  canvas = canvasEl;
  ctx = canvas.getContext('2d');
  setMonitorRenderHook(() => { try { renderStage(); } catch (_) { /* ignore */ } });
  attachKeyListeners();
  attachAiBridge();
  _projectSprites.clear();
  _playerPlacement = { x: 0, y: 0 };
  resetRuntime();
}
export function setWorkspace(ws){ workspace = ws; }

export function runProgram(){
  publishProgramBindings();
  stopProgram(false);
  carrySpritesIntoNextRun();
  resetRuntime();
  resetSim();
  clearConsole();
  if (!workspace) {
    logToConsole('❌ Workspace is not ready yet.', 'error');
    emit('started');
    return;
  }
  _running = true; _startTime = performance.now();
  let code, shownCode;
  try {
    code = generateCode(true);
    shownCode = generateCode(false);
  }
  catch(e){
    logError(e);
    _running = false;
    emit('started');
    return;
  }
  const arduinoSketch = generateArduinoSketch(workspace);
  if (arduinoSketch) {
    displayGeneratedCode(
      '/* ===== Arduino sketch (generated from blocks) ===== */\n' +
      arduinoSketch +
      '\n/* ===== Stage JavaScript ===== */\n' +
      shownCode
    );
    logToConsole('📡 Arduino sketch ready — press ⬆ Upload Uno to flash it over USB, or copy from the Code tab.', 'log');
  } else {
    displayGeneratedCode(shownCode);
  }
  /* Arduino hats still export .ino; JS also drives the live circuit stage. */
  if (workspaceHasArduinoHats(workspace)) {
    logToConsole('🔌 Live circuit: Arduino setup/loop updates the board stage while you Run.', 'log');
  }
  try {
    // eslint-disable-next-line no-eval
    eval(code);
  } catch(e){
    logError(e);
    _running = false;
    emit('started');
    return;
  }
  startGameLoop();
  _startScripts.forEach(function(fn){ runSafely(fn); });
  emit('started');
}

export function stopProgram(rerender){
  _running = false;
  stopGameLoop();
  if (rerender !== false) renderStage();
}

/* ---- UI-facing sprite/costume/canvas helpers ---- */
export function getSpriteOrder(){ return _spriteOrder.slice(); }
export function getActiveSpriteId(){ return _activeSpriteId; }
export function getSpriteById(id){ return SpriteRegistry.get(id); }
export function switchToSpriteUI(id){ switchTo(id); }
export function createSpriteUI(name, opts){
  const s = createSprite(name, opts);
  rememberProjectSprite(s);
  renderStage();
  return s;
}

function rememberProjectSprite(s){
  if (!s || s.id === 'Player') return;
  _projectSprites.set(s.id, {
    x: s.x, y: s.y, dir: s.dir, size: s.size, colour: s.colour,
    costumes: s.costumes.slice(), costumeIndex: s.costumeIndex,
    rotationStyle: s.rotationStyle,
  });
}

/** Add a sprite from the library catalog entry (always starts at stage centre). */
export function addSpriteFromLibrary(entry){
  if (!entry) return null;
  let base = String(entry.name || entry.id || 'Sprite').replace(/[^\w\s\-]/g, '').trim() || 'Sprite';
  let name = base;
  let n = 2;
  while (SpriteRegistry.has(name)) {
    name = base + ' ' + n;
    n += 1;
  }
  const costumeId = entry.id;
  if (entry.image && !IMAGE_COSTUMES[costumeId]) {
    IMAGE_COSTUMES[costumeId] = entry.image;
  } else if (entry.emoji && !IMAGE_COSTUMES[costumeId]) {
    const dataUrl = emojiToDataUrl(entry.emoji);
    if (dataUrl) IMAGE_COSTUMES[costumeId] = dataUrl;
  }
  const hasImg = !!IMAGE_COSTUMES[costumeId];
  const opts = {
    x: 0,
    y: 0,
    costumes: [costumeId],
    costumeIndex: 0,
    size: hasImg ? 56 : 40,
    rotationStyle: hasImg ? "don't rotate" : 'all around',
  };
  if (hasImg) getCostumeImage(IMAGE_COSTUMES[costumeId]);
  const s = createSprite(name, opts);
  s.x = 0;
  s.y = 0;
  rememberProjectSprite(s);
  beginSpriteFollow(name);
  renderStage();
  emit('costumes');
  emit('sprites');
  return s;
}

/** Add a backdrop from the library onto the stage (Scratch “choose a backdrop”). */
export function addBackdropFromLibrary(entry){
  if (!entry) return null;
  const id = entry.id || entry.name;
  if (entry.image) IMAGE_BACKDROPS[id] = entry.image;
  if (entry.image) getCostumeImage(entry.image);
  setBackdrop(id);
  return id;
}

export function getBackdrops(){ return _backdrops.slice(); }
export function getActiveBackdropId(){ return _bgName; }
export function getActiveBackdropLabel(){
  const hit = findLibraryBackdrop(_bgName);
  return hit ? hit.name : _bgName;
}
export function switchToBackdropUI(id){ setBackdrop(id); }
export function deleteBackdropUI(id){
  if (_backdrops.length <= 1) return;
  const idx = _backdrops.indexOf(id);
  if (idx === -1) return;
  _backdrops.splice(idx, 1);
  if (_bgName === id) {
    _backdropIndex = Math.min(idx, _backdrops.length - 1);
    _bgName = _backdrops[_backdropIndex];
  } else {
    _backdropIndex = _backdrops.indexOf(_bgName);
  }
  renderStage();
  notifyBackdropChanged();
  emit('backdrops');
}

/** Blockly dropdown options: stage backdrops first, then full library. */
export function getBackdropDropdownOptions(){
  const seen = new Set();
  const opts = [];
  _backdrops.forEach(function(id){
    if (seen.has(id)) return;
    seen.add(id);
    const hit = findLibraryBackdrop(id);
    opts.push([hit ? hit.name : id, id]);
  });
  getBackdropLibraryOptions().forEach(function(pair){
    if (seen.has(pair[1])) return;
    seen.add(pair[1]);
    opts.push(pair);
  });
  if (!opts.length) opts.push(['Blank', 'blank']);
  return opts;
}

/** While set, this sprite follows the mouse until placed with a click. */

export function beginSpriteFollow(id){
  if (!SpriteRegistry.has(id)) return;
  _followSpriteId = id;
  _activeSpriteId = id;
  emit('sprites');
}

export function isSpriteFollowing(){
  return !!_followSpriteId;
}

export function getFollowSpriteId(){
  return _followSpriteId;
}

/** Move the follow-sprite (or return false if none). Canvas pixel coords. */
export function updateSpriteFollow(cx, cy){
  if (!_followSpriteId || _running) return false;
  dragSpriteTo(_followSpriteId, cx - 200, 200 - cy);
  return true;
}

/** End follow/placement mode (sprite stays where it is). */
export function endSpriteFollow(){
  const id = _followSpriteId;
  _followSpriteId = null;
  rememberSpritePlacement(SpriteRegistry.get(id));
  return id;
}

export function deleteSpriteUI(id){
  if (_followSpriteId === id) _followSpriteId = null;
  _projectSprites.delete(id);
  deleteSprite(id);
  renderStage();
}
export function switchCostumeUI(name){ switchCostume(name); }
export function isKeyHeld(k){ return isKeyPressed(k); }
export function setMousePos(cx, cy){ _mouseX = cx; _mouseY = cy; }
export function setMouseDown(down){ _mouseDown = down; }
export function fireStageClick(){ if (_running) _stageClickHandlers.forEach(function(h){ runSafely(h); }); }
export function fireSpriteClick(spriteId){
  if (!_running || !spriteId) return;
  _spriteClickHandlers.forEach(function(h){ runSafely(function(){ return h(spriteId); }); });
}
export function isProgramRunning(){ return !!_running; }

function spriteHalfSize(s){
  const costume = s.costumes[s.costumeIndex % s.costumes.length] || 'arrow';
  // Generous hit target so image mascots are easy to grab
  return IMAGE_COSTUMES[costume] ? Math.max(28, (s.size * 1.6) / 2) : Math.max(14, s.size / 2);
}

/** Topmost visible sprite under canvas pixel (cx, cy), or null. */
export function hitTestSpriteAt(cx, cy){
  const order = _spriteOrder.slice().sort(function(a,b){
    const sa = SpriteRegistry.get(a), sb = SpriteRegistry.get(b);
    return (sa?sa.layer:0) - (sb?sb.layer:0);
  });
  for (let i = order.length - 1; i >= 0; i--){
    const id = order[i];
    const s = SpriteRegistry.get(id);
    if (!s || !s.alive || !s.visible) continue;
    const px = 200 + s.x;
    const py = 200 - s.y;
    const half = spriteHalfSize(s);
    if (Math.abs(cx - px) <= half && Math.abs(cy - py) <= half) return id;
  }
  return null;
}

/** Move a sprite to stage coords (origin centre, y up). Clamped to stage. */
export function dragSpriteTo(id, stageX, stageY){
  const s = SpriteRegistry.get(id);
  if (!s) return;
  const half = spriteHalfSize(s);
  const maxX = 200 - half * 0.2;
  const maxY = 200 - half * 0.2;
  s.x = Math.max(-maxX, Math.min(maxX, stageX));
  s.y = Math.max(-maxY, Math.min(maxY, stageY));
  if (!_running) rememberSpritePlacement(s);
  renderStage();
}

/** Like Scratch, a new Run continues from where the sprites ended up (clones are dropped). */
function carrySpritesIntoNextRun(){
  SpriteRegistry.forEach(function(s){
    const motion = { x: s.x, y: s.y, dir: s.dir };
    if (s.id === 'Player') { Object.assign(_playerPlacement, motion); return; }
    const placed = _projectSprites.get(s.id);
    if (placed) Object.assign(placed, motion);
  });
}

/** Keep an edit-time drop position so the sprite starts there on the next Run. */
function rememberSpritePlacement(s){
  if (!s) return;
  if (s.id === 'Player') { Object.assign(_playerPlacement, { x: s.x, y: s.y }); return; }
  const placed = _projectSprites.get(s.id);
  if (placed) { placed.x = s.x; placed.y = s.y; }
}

export function downloadScreenshot(){
  const link = document.createElement('a');
  link.download = 'blockycode-stage.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/* Production bundles rename these locals. Block programs are eval'd and
   still call the original names, so publish them on globalThis with string keys. */
function publishProgramBindings() {
  const g = globalThis;
  g["StopScriptSignal"] = StopScriptSignal;
  g["addBackdropFromLibrary"] = addBackdropFromLibrary;
  g["addPlatform"] = addPlatform;
  g["addSpriteFromLibrary"] = addSpriteFromLibrary;
  g["addTag"] = addTag;
  g["aiConfidence"] = aiConfidence;
  g["aiConfidenceOf"] = aiConfidenceOf;
  g["aiIsClass"] = aiIsClass;
  g["aiModelReady"] = aiModelReady;
  g["aiTopClass"] = aiTopClass;
  g["applyGravity"] = applyGravity;
  g["applyVelocity"] = applyVelocity;
  g["attachAiBridge"] = attachAiBridge;
  g["attachKeyListeners"] = attachKeyListeners;
  g["beginSpriteFollow"] = beginSpriteFollow;
  g["bounceIfOnEdge"] = bounceIfOnEdge;
  g["bounceOffEdges"] = bounceOffEdges;
  g["broadcast"] = broadcast;
  g["changeSpriteProp"] = changeSpriteProp;
  g["changeVar"] = changeVar;
  g["clearConsole"] = clearConsole;
  g["cloneActive"] = cloneActive;
  g["cloneSpriteAs"] = cloneSpriteAs;
  g["cloneSpriteNamed"] = cloneSpriteNamed;
  g["colourTouchingColour"] = colourTouchingColour;
  g["countWithTag"] = countWithTag;
  g["createSprite"] = createSprite;
  g["createSpriteUI"] = createSpriteUI;
  g["deleteBackdropUI"] = deleteBackdropUI;
  g["deleteSprite"] = deleteSprite;
  g["deleteSpriteUI"] = deleteSpriteUI;
  g["deleteThisClone"] = deleteThisClone;
  g["destroyAllWithTag"] = destroyAllWithTag;
  g["destroySelf"] = destroySelf;
  g["displayGeneratedCode"] = displayGeneratedCode;
  g["distanceToCenter"] = distanceToCenter;
  g["distanceToSprite"] = distanceToSprite;
  g["distanceToTarget"] = distanceToTarget;
  g["downloadScreenshot"] = downloadScreenshot;
  g["dragSpriteTo"] = dragSpriteTo;
  g["drawCircleAbs"] = drawCircleAbs;
  g["drawLineAbs"] = drawLineAbs;
  g["drawPolygonAbs"] = drawPolygonAbs;
  g["drawRectAbs"] = drawRectAbs;
  g["drawStarAbs"] = drawStarAbs;
  g["drawTextAbs"] = drawTextAbs;
  g["emit"] = emit;
  g["emojiToDataUrl"] = emojiToDataUrl;
  g["endGame"] = endGame;
  g["endSpriteFollow"] = endSpriteFollow;
  g["fireSpriteClick"] = fireSpriteClick;
  g["fireStageClick"] = fireStageClick;
  g["foreverLoopBody"] = foreverLoopBody;
  g["gamepadAxis"] = gamepadAxis;
  g["gamepadButton"] = gamepadButton;
  g["generateCode"] = generateCode;
  g["getActive"] = getActive;
  g["getActiveBackdropId"] = getActiveBackdropId;
  g["getActiveBackdropLabel"] = getActiveBackdropLabel;
  g["getActiveSpriteId"] = getActiveSpriteId;
  g["getActiveSpriteLabel"] = getActiveSpriteLabel;
  g["getBackdropDropdownOptions"] = getBackdropDropdownOptions;
  g["getBackdropName"] = getBackdropName;
  g["getBackdropNumber"] = getBackdropNumber;
  g["getBackdrops"] = getBackdrops;
  g["getCostumeImage"] = getCostumeImage;
  g["getCostumeName"] = getCostumeName;
  g["getFollowSpriteId"] = getFollowSpriteId;
  g["getSpriteById"] = getSpriteById;
  g["getSpriteOrder"] = getSpriteOrder;
  g["getSpriteProp"] = getSpriteProp;
  g["getSpritePropValue"] = getSpritePropValue;
  g["getStageSenseValue"] = getStageSenseValue;
  g["getUsername"] = getUsername;
  g["getVar"] = getVar;
  g["gotoTarget"] = gotoTarget;
  g["gotoXY"] = gotoXY;
  g["hideList"] = hideList;
  g["hideVariable"] = hideVariable;
  g["hitTestSpriteAt"] = hitTestSpriteAt;
  g["initEngine"] = initEngine;
  g["inputStackCode"] = inputStackCode;
  g["isKeyHeld"] = isKeyHeld;
  g["isKeyJustPressed"] = isKeyJustPressed;
  g["isKeyPressed"] = isKeyPressed;
  g["isProgramRunning"] = isProgramRunning;
  g["isSpriteFollowing"] = isSpriteFollowing;
  g["landOnFloor"] = landOnFloor;
  g["listAdd"] = listAdd;
  g["listContains"] = listContains;
  g["listDelete"] = listDelete;
  g["listDeleteAll"] = listDeleteAll;
  g["listInsert"] = listInsert;
  g["listItem"] = listItem;
  g["listItemNum"] = listItemNum;
  g["listLength"] = listLength;
  g["listReplace"] = listReplace;
  g["logError"] = logError;
  g["logToConsole"] = logToConsole;
  g["mouseDistanceToSprite"] = mouseDistanceToSprite;
  g["moveSteps"] = moveSteps;
  g["nextBackdrop"] = nextBackdrop;
  g["nextCostume"] = nextCostume;
  g["nextStackCode"] = nextStackCode;
  g["notifyBackdropChanged"] = notifyBackdropChanged;
  g["on"] = on;
  g["openAiTrainer"] = openAiTrainer;
  g["playBeep"] = playBeep;
  g["playNamedSound"] = playNamedSound;
  g["playNote"] = playNote;
  g["pointTowards"] = pointTowards;
  g["registerStartScript"] = registerStartScript;
  g["registerMyBlock"] = registerMyBlock;
  g["callMyBlock"] = callMyBlock;
  g["renderStage"] = renderStage;
  g["requestRestart"] = requestRestart;
  g["resetRuntime"] = resetRuntime;
  g["runProgram"] = runProgram;
  g["runSafely"] = runSafely;
  g["saySprite"] = saySprite;
  g["saySpriteFor"] = saySpriteFor;
  g["setAiThreshold"] = setAiThreshold;
  g["setBackdrop"] = setBackdrop;
  g["setMouseDown"] = setMouseDown;
  g["setMousePos"] = setMousePos;
  g["setSpriteProp"] = setSpriteProp;
  g["setVar"] = setVar;
  g["setWorkspace"] = setWorkspace;
  g["showList"] = showList;
  g["showMessage"] = showMessage;
  g["showVariable"] = showVariable;
  g["sleep"] = sleep;
  g["spawnCloneAt"] = spawnCloneAt;
  g["spriteHalfSize"] = spriteHalfSize;
  g["spriteIdsWithTag"] = spriteIdsWithTag;
  g["stackToCode"] = stackToCode;
  g["stampSprite"] = stampSprite;
  g["startGameLoop"] = startGameLoop;
  g["stopAiRecognition"] = stopAiRecognition;
  g["stopAllSounds"] = stopAllSounds;
  g["stopGameLoop"] = stopGameLoop;
  g["stopProgram"] = stopProgram;
  g["switchCostume"] = switchCostume;
  g["switchCostumeUI"] = switchCostumeUI;
  g["switchTo"] = switchTo;
  g["switchToBackdropUI"] = switchToBackdropUI;
  g["switchToSpriteUI"] = switchToSpriteUI;
  g["thinkSprite"] = thinkSprite;
  g["thinkSpriteFor"] = thinkSpriteFor;
  g["touchingColour"] = touchingColour;
  g["touchingEdge"] = touchingEdge;
  g["touchingSpriteId"] = touchingSpriteId;
  g["touchingTag"] = touchingTag;
  g["touchingTarget"] = touchingTarget;
  g["turn"] = turn;
  g["updateSpriteFollow"] = updateSpriteFollow;
  g["wrapScriptBody"] = wrapScriptBody;
  g["COSTUME_NAMES"] = COSTUME_NAMES;
  g["HAT_TYPES"] = HAT_TYPES;
  g["IMAGE_BACKDROPS"] = IMAGE_BACKDROPS;
  g["IMAGE_COSTUMES"] = IMAGE_COSTUMES;
  g["JS"] = JS;
  g["SpriteRegistry"] = SpriteRegistry;
  g["findLibraryBackdrop"] = findLibraryBackdrop;
  g["generateArduinoSketch"] = generateArduinoSketch;
  g["getBackdropLibraryOptions"] = getBackdropLibraryOptions;
  g["hideStageMonitor"] = hideStageMonitor;
  g["isStageMonitorVisible"] = isStageMonitorVisible;
  g["javascriptGenerator"] = javascriptGenerator;
  g["resetSim"] = resetSim;
  g["setMonitorRenderHook"] = setMonitorRenderHook;
  g["setStageMonitor"] = setStageMonitor;
  g["simAnalogRead"] = simAnalogRead;
  g["simAnalogWrite"] = simAnalogWrite;
  g["simBuzzer"] = simBuzzer;
  g["simConnect"] = simConnect;
  g["simDigitalRead"] = simDigitalRead;
  g["simDigitalWrite"] = simDigitalWrite;
  g["simDisplay"] = simDisplay;
  g["simDrive"] = simDrive;
  g["simLed"] = simLed;
  g["simMatrixBrightness"] = simMatrixBrightness;
  g["simMatrixClear"] = simMatrixClear;
  g["simMatrixFill"] = simMatrixFill;
  g["simMatrixPixel"] = simMatrixPixel;
  g["simMatrixRow"] = simMatrixRow;
  g["simMotor"] = simMotor;
  g["simMotorStop"] = simMotorStop;
  g["simNoTone"] = simNoTone;
  g["simPinMode"] = simPinMode;
  g["simSerialBegin"] = simSerialBegin;
  g["simSerialPrint"] = simSerialPrint;
  g["simServo"] = simServo;
  g["simTone"] = simTone;
  g["syncStageMonitorDom"] = syncStageMonitorDom;
  g["workspaceHasArduinoHats"] = workspaceHasArduinoHats;
  Object.defineProperty(g, "_activeSpriteId", { configurable: true, get() { return _activeSpriteId; }, set(v) { _activeSpriteId = v; } });
  Object.defineProperty(g, "_answer", { configurable: true, get() { return _answer; }, set(v) { _answer = v; } });
  Object.defineProperty(g, "_backdropIndex", { configurable: true, get() { return _backdropIndex; }, set(v) { _backdropIndex = v; } });
  Object.defineProperty(g, "_backdrops", { configurable: true, get() { return _backdrops; }, set(v) { _backdrops = v; } });
  Object.defineProperty(g, "_bgColour", { configurable: true, get() { return _bgColour; }, set(v) { _bgColour = v; } });
  Object.defineProperty(g, "_bgName", { configurable: true, get() { return _bgName; }, set(v) { _bgName = v; } });
  Object.defineProperty(g, "_drawShapes", { configurable: true, get() { return _drawShapes; }, set(v) { _drawShapes = v; } });
  Object.defineProperty(g, "_drawStyle", { configurable: true, get() { return _drawStyle; }, set(v) { _drawStyle = v; } });
  Object.defineProperty(g, "_followSpriteId", { configurable: true, get() { return _followSpriteId; }, set(v) { _followSpriteId = v; } });
  Object.defineProperty(g, "_fpsTarget", { configurable: true, get() { return _fpsTarget; }, set(v) { _fpsTarget = v; } });
  Object.defineProperty(g, "_frameCount", { configurable: true, get() { return _frameCount; }, set(v) { _frameCount = v; } });
  Object.defineProperty(g, "_gravity", { configurable: true, get() { return _gravity; }, set(v) { _gravity = v; } });
  Object.defineProperty(g, "_health", { configurable: true, get() { return _health; }, set(v) { _health = v; } });
  Object.defineProperty(g, "_keyHandlers", { configurable: true, get() { return _keyHandlers; }, set(v) { _keyHandlers = v; } });
  Object.defineProperty(g, "_keyListenerAttached", { configurable: true, get() { return _keyListenerAttached; }, set(v) { _keyListenerAttached = v; } });
  Object.defineProperty(g, "_keys", { configurable: true, get() { return _keys; }, set(v) { _keys = v; } });
  Object.defineProperty(g, "_keysThisFrame", { configurable: true, get() { return _keysThisFrame; }, set(v) { _keysThisFrame = v; } });
  Object.defineProperty(g, "_lives", { configurable: true, get() { return _lives; }, set(v) { _lives = v; } });
  Object.defineProperty(g, "_mouseDown", { configurable: true, get() { return _mouseDown; }, set(v) { _mouseDown = v; } });
  Object.defineProperty(g, "_mouseX", { configurable: true, get() { return _mouseX; }, set(v) { _mouseX = v; } });
  Object.defineProperty(g, "_mouseY", { configurable: true, get() { return _mouseY; }, set(v) { _mouseY = v; } });
  Object.defineProperty(g, "_paused", { configurable: true, get() { return _paused; }, set(v) { _paused = v; } });
  Object.defineProperty(g, "_penTrails", { configurable: true, get() { return _penTrails; }, set(v) { _penTrails = v; } });
  Object.defineProperty(g, "_platforms", { configurable: true, get() { return _platforms; }, set(v) { _platforms = v; } });
  Object.defineProperty(g, "_running", { configurable: true, get() { return _running; }, set(v) { _running = v; } });
  Object.defineProperty(g, "_score", { configurable: true, get() { return _score; }, set(v) { _score = v; } });
  Object.defineProperty(g, "_spriteClickHandlers", { configurable: true, get() { return _spriteClickHandlers; }, set(v) { _spriteClickHandlers = v; } });
  Object.defineProperty(g, "_spriteOrder", { configurable: true, get() { return _spriteOrder; }, set(v) { _spriteOrder = v; } });
  Object.defineProperty(g, "_stageClickHandlers", { configurable: true, get() { return _stageClickHandlers; }, set(v) { _stageClickHandlers = v; } });
  Object.defineProperty(g, "_startScripts", { configurable: true, get() { return _startScripts; }, set(v) { _startScripts = v; } });
  Object.defineProperty(g, "_startTime", { configurable: true, get() { return _startTime; }, set(v) { _startTime = v; } });
  Object.defineProperty(g, "_tempo", { configurable: true, get() { return _tempo; }, set(v) { _tempo = v; } });
  Object.defineProperty(g, "_timerStart", { configurable: true, get() { return _timerStart; }, set(v) { _timerStart = v; } });
  Object.defineProperty(g, "_volume", { configurable: true, get() { return _volume; }, set(v) { _volume = v; } });
  Object.defineProperty(g, "canvas", { configurable: true, get() { return canvas; }, set(v) { canvas = v; } });
  Object.defineProperty(g, "ctx", { configurable: true, get() { return ctx; }, set(v) { ctx = v; } });
  Object.defineProperty(g, "workspace", { configurable: true, get() { return workspace; }, set(v) { workspace = v; } });
}
publishProgramBindings();
