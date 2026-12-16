/* Sample project catalog — only projects that load and run in BlockyCode. */
import { GAME_TEMPLATES, STARTER_XML } from '../toolboxAndTemplates.js';

function xy(x, y) { return ' x="' + x + '" y="' + y + '"'; }
function num(n) {
  return '<shadow type="math_number"><field name="NUM">' + n + '</field></shadow>';
}
function txt(t) {
  return '<shadow type="text"><field name="TEXT">' + t + '</field></shadow>';
}

/* ---- Arduino projects (latest Uno blocks: setup/loop + Sensors/Output) ---- */
function setupLoop(setupInner, loopInner, x = 40, y = 40) {
  return (
    '<xml>' +
    '<block type="arduino_setup_loop"' + xy(x, y) + '>' +
      '<statement name="SETUP">' + setupInner + '</statement>' +
      '<statement name="LOOP">' + loopInner + '</statement>' +
    '</block>' +
    '</xml>'
  );
}

const ARDUINO_BLINK = setupLoop(
  '<block type="arduino_setup_led"><field name="PIN">13</field>' +
    '<next><block type="arduino_serial_begin"><field name="BAUD">9600</field></block></next>' +
  '</block>',
  '<block type="arduino_set_led"><field name="PIN">13</field><field name="STATE">HIGH</field>' +
    '<next><block type="arduino_delay"><value name="MS">' + num(1000) + '</value>' +
      '<next><block type="arduino_set_led"><field name="PIN">13</field><field name="STATE">LOW</field>' +
        '<next><block type="arduino_delay"><value name="MS">' + num(1000) + '</value></block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>',
);

const ARDUINO_IR = setupLoop(
  '<block type="arduino_setup_ir"><field name="PIN">2</field>' +
    '<next><block type="arduino_setup_led"><field name="PIN">13</field>' +
      '<next><block type="arduino_serial_begin"><field name="BAUD">9600</field></block></next>' +
    '</block></next>' +
  '</block>',
  '<block type="controls_if"><mutation else="1"></mutation>' +
    '<value name="IF0"><block type="arduino_read_ir"><field name="PIN">2</field><field name="STATE">HIGH</field></block></value>' +
    '<statement name="DO0">' +
      '<block type="arduino_set_led"><field name="PIN">13</field><field name="STATE">HIGH</field>' +
        '<next><block type="arduino_serial_println"><value name="TEXT">' + txt('Object near!') + '</value></block></next>' +
      '</block>' +
    '</statement>' +
    '<statement name="ELSE">' +
      '<block type="arduino_set_led"><field name="PIN">13</field><field name="STATE">LOW</field></block>' +
    '</statement>' +
    '<next><block type="arduino_delay"><value name="MS">' + num(100) + '</value></block></next>' +
  '</block>',
);

const ARDUINO_LDR = setupLoop(
  '<block type="arduino_setup_ldr"><field name="PIN">A0</field>' +
    '<next><block type="arduino_setup_led"><field name="PIN">13</field></block></next>' +
  '</block>',
  '<block type="controls_if"><mutation else="1"></mutation>' +
    '<value name="IF0"><block type="arduino_ldr_is"><field name="PIN">A0</field><field name="OP">GT</field><field name="VALUE">500</field></block></value>' +
    '<statement name="DO0">' +
      '<block type="arduino_set_led"><field name="PIN">13</field><field name="STATE">HIGH</field></block>' +
    '</statement>' +
    '<statement name="ELSE">' +
      '<block type="arduino_set_led"><field name="PIN">13</field><field name="STATE">LOW</field></block>' +
    '</statement>' +
    '<next><block type="arduino_delay"><value name="MS">' + num(80) + '</value></block></next>' +
  '</block>',
);

const ARDUINO_POT = setupLoop(
  '<block type="arduino_setup_led"><field name="PIN">9</field></block>',
  '<block type="arduino_set_pwm"><field name="PIN">9</field>' +
    '<value name="VALUE"><block type="math_arithmetic"><field name="OP">DIVIDE</field>' +
      '<value name="A"><block type="arduino_analog_read_pin"><field name="PIN">A0</field></block></value>' +
      '<value name="B"><shadow type="math_number"><field name="NUM">4</field></shadow></value>' +
    '</block></value>' +
    '<next><block type="arduino_delay"><value name="MS">' + num(30) + '</value></block></next>' +
  '</block>',
);

const ARDUINO_FAN = setupLoop(
  '<block type="arduino_setup_l293d"><field name="EN">9</field><field name="IN1">8</field><field name="IN2">7</field>' +
    '<next><block type="arduino_serial_begin"><field name="BAUD">9600</field>' +
      '<next><block type="arduino_serial_println"><value name="TEXT">' + txt('Fan demo ready') + '</value></block></next>' +
    '</block></next>' +
  '</block>',
  '<block type="arduino_l293d_dir"><field name="DIR">FORWARD</field><field name="IN1">8</field><field name="IN2">7</field>' +
    '<next><block type="arduino_l293d_speed"><field name="EN">9</field><value name="SPEED">' + num(180) + '</value>' +
      '<next><block type="arduino_delay"><value name="MS">' + num(2000) + '</value>' +
        '<next><block type="arduino_l293d_stop"><field name="EN">9</field><field name="IN1">8</field><field name="IN2">7</field>' +
          '<next><block type="arduino_delay"><value name="MS">' + num(1000) + '</value></block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>',
);

const ARDUINO_SERVO = setupLoop(
  '<block type="arduino_setup_servo"><field name="MODEL">SG90</field><field name="PIN">9</field>' +
    '<next><block type="arduino_serial_begin"><field name="BAUD">9600</field></block></next>' +
  '</block>',
  '<block type="arduino_servo_move"><field name="PIN">9</field>' +
    '<value name="ANGLE">' + num(0) + '</value><value name="SPEED">' + num(0) + '</value>' +
    '<next><block type="arduino_delay"><value name="MS">' + num(500) + '</value>' +
      '<next><block type="arduino_servo_move"><field name="PIN">9</field>' +
        '<value name="ANGLE">' + num(90) + '</value><value name="SPEED">' + num(0) + '</value>' +
        '<next><block type="arduino_delay"><value name="MS">' + num(500) + '</value>' +
          '<next><block type="arduino_servo_move"><field name="PIN">9</field>' +
            '<value name="ANGLE">' + num(180) + '</value><value name="SPEED">' + num(0) + '</value>' +
            '<next><block type="arduino_delay"><value name="MS">' + num(500) + '</value></block></next>' +
          '</block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>',
);

const ARDUINO_BUZZER = setupLoop(
  '<block type="arduino_setup_buzzer"><field name="PIN">8</field></block>',
  '<block type="arduino_buzzer_tone"><field name="PIN">8</field>' +
    '<value name="FREQ">' + num(440) + '</value><value name="MS">' + num(200) + '</value>' +
    '<next><block type="arduino_delay"><value name="MS">' + num(300) + '</value>' +
      '<next><block type="arduino_buzzer_tone"><field name="PIN">8</field>' +
        '<value name="FREQ">' + num(660) + '</value><value name="MS">' + num(200) + '</value>' +
        '<next><block type="arduino_delay"><value name="MS">' + num(500) + '</value></block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>',
);

/* ---- Edinno Robobuild ---- */
const EDINNO_HELLO = STARTER_XML.edinno;

const EDINNO_DRIVE =
  '<xml>' +
  '<block type="edinno_on_start"' + xy(20, 20) + '>' +
    '<next><block type="edinno_connect_motor"><field name="PORT">M1</field>' +
      '<next><block type="edinno_connect_motor"><field name="PORT">M2</field>' +
        '<next><block type="edinno_say"><value name="TEXT">' + txt('Drive demo') + '</value></block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '<block type="edinno_forever"' + xy(20, 180) + '>' +
    '<next><block type="edinno_motors_drive"><field name="DIR">forward</field>' +
      '<value name="SPEED">' + num(140) + '</value>' +
      '<next><block type="edinno_wait"><value name="MS">' + num(800) + '</value>' +
        '<next><block type="edinno_motors_drive"><field name="DIR">stop</field>' +
          '<value name="SPEED">' + num(0) + '</value>' +
          '<next><block type="edinno_wait"><value name="MS">' + num(400) + '</value>' +
            '<next><block type="edinno_motors_drive"><field name="DIR">left</field>' +
              '<value name="SPEED">' + num(120) + '</value>' +
              '<next><block type="edinno_wait"><value name="MS">' + num(600) + '</value></block></next>' +
            '</block></next>' +
          '</block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const EDINNO_MATRIX =
  '<xml>' +
  '<block type="edinno_on_start"' + xy(20, 20) + '>' +
    '<next><block type="edinno_say"><value name="TEXT">' + txt('RGB matrix show') + '</value>' +
      '<next><block type="edinno_matrix_brightness"><value name="LEVEL">' + num(90) + '</value></block></next>' +
    '</block></next>' +
  '</block>' +
  '<block type="edinno_forever"' + xy(20, 140) + '>' +
    '<next><block type="edinno_matrix_fill">' +
      '<value name="R">' + num(255) + '</value><value name="G">' + num(40) + '</value><value name="B">' + num(0) + '</value>' +
      '<next><block type="edinno_wait"><value name="MS">' + num(400) + '</value>' +
        '<next><block type="edinno_matrix_fill">' +
          '<value name="R">' + num(0) + '</value><value name="G">' + num(120) + '</value><value name="B">' + num(255) + '</value>' +
          '<next><block type="edinno_wait"><value name="MS">' + num(400) + '</value>' +
            '<next><block type="edinno_matrix_clear">' +
              '<next><block type="edinno_wait"><value name="MS">' + num(200) + '</value></block></next>' +
            '</block></next>' +
          '</block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const EDINNO_IR_LED =
  '<xml>' +
  '<block type="edinno_on_start"' + xy(20, 20) + '>' +
      '<next><block type="edinno_connect_sensor_s"><field name="PORT">S1</field><field name="KIND">IR</field>' +
      '<next><block type="edinno_say"><value name="TEXT">' + txt('Watch IR + matrix') + '</value></block></next>' +
    '</block></next>' +
  '</block>' +
  '<block type="edinno_forever"' + xy(20, 160) + '>' +
    '<next><block type="control_if_else">' +
      '<value name="CONDITION"><block type="edinno_ir_sensor"><field name="PORT">S1</field></block></value>' +
      '<statement name="SUBSTACK">' +
        '<block type="edinno_matrix_fill"><value name="R">' + num(0) + '</value><value name="G">' + num(255) + '</value><value name="B">' + num(0) + '</value></block>' +
      '</statement>' +
      '<statement name="SUBSTACK2">' +
        '<block type="edinno_matrix_fill"><value name="R">' + num(40) + '</value><value name="G">' + num(0) + '</value><value name="B">' + num(0) + '</value></block>' +
      '</statement>' +
      '<next><block type="edinno_wait"><value name="MS">' + num(120) + '</value></block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

const EDINNO_BUZZER =
  '<xml>' +
  '<block type="edinno_on_start"' + xy(20, 20) + '>' +
    '<next><block type="edinno_say"><value name="TEXT">' + txt('Beep pattern') + '</value></block></next>' +
  '</block>' +
  '<block type="edinno_forever"' + xy(20, 120) + '>' +
    '<next><block type="edinno_buzzer_beep"><value name="MS">' + num(150) + '</value>' +
      '<next><block type="edinno_wait"><value name="MS">' + num(200) + '</value>' +
        '<next><block type="edinno_buzzer_beep"><value name="MS">' + num(150) + '</value>' +
          '<next><block type="edinno_wait"><value name="MS">' + num(600) + '</value></block></next>' +
        '</block></next>' +
      '</block></next>' +
    '</block></next>' +
  '</block>' +
  '</xml>';

function thumb(emoji, bg1, bg2, label) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0%" stop-color="' + bg1 + '"/><stop offset="100%" stop-color="' + bg2 + '"/>' +
    '</linearGradient></defs>' +
    '<rect width="320" height="180" rx="12" fill="url(#g)"/>' +
    '<rect x="16" y="16" width="140" height="148" rx="8" fill="rgba(255,255,255,.92)"/>' +
    '<rect x="28" y="32" width="70" height="18" rx="4" fill="#4C97FF"/>' +
    '<rect x="28" y="58" width="90" height="14" rx="3" fill="#FFAB19"/>' +
    '<rect x="28" y="80" width="60" height="14" rx="3" fill="#59C059"/>' +
    '<rect x="28" y="102" width="80" height="14" rx="3" fill="#9966FF"/>' +
    '<rect x="170" y="40" width="130" height="100" rx="8" fill="#1a1a2e"/>' +
    '<text x="235" y="100" text-anchor="middle" font-size="36">' + emoji + '</text>' +
    '<text x="160" y="168" text-anchor="middle" font-size="11" fill="#fff" font-family="sans-serif" font-weight="700">' +
    label +
    '</text></svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

/**
 * @typedef {object} SampleProject
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} more
 * @property {string} category
 * @property {string[]} tags
 * @property {string} xml
 * @property {string} [boardId]  auto-select board when loading
 * @property {string} thumb
 */

/** @type {{ id: string, name: string }[]} */
export const SAMPLE_CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'scratch', name: 'Starter Blocks' },
  { id: 'games', name: 'Games' },
  { id: 'art', name: 'Art & Music' },
  { id: 'ai', name: 'AI' },
  { id: 'arduino', name: 'Arduino' },
  { id: 'edinno', name: 'Edinno Robobuild' },
];

/** Same modality labels as AI Lab (Vision / Speech / Body Pose / Hand Gestures). */
export const AI_SAMPLE_CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'vision', name: 'Vision' },
  { id: 'audio', name: 'Speech' },
  { id: 'pose', name: 'Body Pose' },
  { id: 'hand', name: 'Hand Gestures' },
];

const AI_MODALITY_IDS = new Set(['vision', 'audio', 'pose', 'hand']);

/** Categories / projects that use only Scratch + Game toolbox blocks (Games & Animations). */
const GAMES_DOMAIN_CATEGORIES = new Set(['scratch', 'games', 'art']);

export function getSampleCategoriesForDomain(domain) {
  if (domain === 'games') {
    return SAMPLE_CATEGORIES.filter((c) => c.id === 'all' || GAMES_DOMAIN_CATEGORIES.has(c.id));
  }
  if (domain === 'ai') {
    return AI_SAMPLE_CATEGORIES;
  }
  if (domain === 'hardware') {
    return SAMPLE_CATEGORIES.filter((c) => c.id === 'all' || c.id === 'arduino' || c.id === 'edinno');
  }
  return SAMPLE_CATEGORIES;
}

export function filterSampleProjectsForDomain(domain, projects) {
  const list = projects || SAMPLE_PROJECTS;
  if (domain === 'games') {
    return list.filter((p) => GAMES_DOMAIN_CATEGORIES.has(p.category) && !p.boardId);
  }
  if (domain === 'ai') {
    return list.filter((p) => AI_MODALITY_IDS.has(p.modality) || AI_MODALITY_IDS.has(p.category));
  }
  if (domain === 'hardware') {
    return list.filter((p) => p.category === 'arduino' || p.category === 'edinno' || p.boardId);
  }
  return list;
}

/** @type {SampleProject[]} */
export const SAMPLE_PROJECTS = [
  /* Scratch */
  {
    id: 'scratch-bounce',
    name: 'Forever Bounce',
    description: 'A sprite keeps moving and bouncing off the edges forever.',
    more: 'Press Run and watch it bounce. Change the move steps to go faster or slower.',
    category: 'scratch',
    tags: ['scratch', 'motion', 'beginner'],
    xml: GAME_TEMPLATES.scratchForever,
    thumb: thumb('⚽', '#4C97FF', '#9966FF', 'Starter'),
  },
  {
    id: 'scratch-follow',
    name: 'Follow the Mouse',
    description: 'Your sprite always points toward the mouse and crawls after it.',
    more: 'Move your mouse over the Stage after you press Run.',
    category: 'scratch',
    tags: ['scratch', 'sensing'],
    xml: GAME_TEMPLATES.scratchFollow,
    thumb: thumb('🖱️', '#4C97FF', '#5CB1D6', 'Starter'),
  },
  {
    id: 'scratch-ask',
    name: 'Ask & Answer',
    description: 'Asks your name, then says hello using your answer.',
    more: 'Type in the ask box that appears, then press OK.',
    category: 'scratch',
    tags: ['scratch', 'sensing'],
    xml: GAME_TEMPLATES.scratchAsk,
    thumb: thumb('💬', '#9966FF', '#CF63CF', 'Starter'),
  },

  /* Games */
  {
    id: 'pong',
    name: 'Pong Lite',
    description: 'Move the sprite up and down with the arrow keys.',
    more: 'Press Run, then use ↑ ↓. The sprite bounces if it hits the edge.',
    category: 'games',
    tags: ['game', 'keys'],
    xml: GAME_TEMPLATES.pong,
    thumb: thumb('🏓', '#FFAB19', '#4C97FF', 'Game'),
  },
  {
    id: 'flappy',
    name: 'Flappy Lite',
    description: 'Press space to flap upward while gravity pulls you down.',
    more: 'Press Run, then tap space to stay in the air. Edges bounce you back.',
    category: 'games',
    tags: ['game', 'physics'],
    xml: GAME_TEMPLATES.flappy,
    thumb: thumb('🐦', '#87CEEB', '#4caf50', 'Game'),
  },
  {
    id: 'maze',
    name: 'Maze Runner',
    description: 'Drive a sprite around the grid with arrow keys.',
    more: 'Use arrow keys to explore. Add walls later with more blocks.',
    category: 'games',
    tags: ['game', 'keys'],
    xml: GAME_TEMPLATES.maze,
    thumb: thumb('🗺️', '#59C059', '#4C97FF', 'Game'),
  },
  {
    id: 'catch-stars',
    name: 'Catch the Stars',
    description: 'Move left and right, then press space to catch a star.',
    more: '← → to move. Space makes the sprite say “Got a star!” and play a cheer.',
    category: 'games',
    tags: ['game', 'score'],
    xml: GAME_TEMPLATES.catchStars,
    thumb: thumb('⭐', '#FFBF00', '#FF8C1A', 'Game'),
  },
  {
    id: 'snake',
    name: 'Snake Lite',
    description: 'Keep moving and steer with the arrow keys.',
    more: 'Press Run — it slides on its own. Use arrows to change direction.',
    category: 'games',
    tags: ['game'],
    xml: GAME_TEMPLATES.snake,
    thumb: thumb('🐍', '#59C059', '#1a1a2e', 'Game'),
  },
  {
    id: 'breakout',
    name: 'Breakout Paddle',
    description: 'Slide a paddle left and right along the bottom.',
    more: '← → move the paddle. Add a ball next to finish the classic!',
    category: 'games',
    tags: ['game'],
    xml: GAME_TEMPLATES.breakout,
    thumb: thumb('🧱', '#FF6680', '#4C97FF', 'Game'),
  },
  {
    id: 'space-invaders',
    name: 'Space Shooter Lite',
    description: 'Move your ship and fire clones upward with space.',
    more: 'Press Run, then ← → and space to shoot clones upward.',
    category: 'games',
    tags: ['game', 'clones'],
    xml: GAME_TEMPLATES.spaceInvaders,
    thumb: thumb('🚀', '#05050f', '#4C97FF', 'Game'),
  },

  /* Art & Music */
  {
    id: 'drawing',
    name: 'Drawing Spiral',
    description: 'Draws a colourful pattern with the pen on the Stage.',
    more: 'Press Run and watch the pen art appear.',
    category: 'art',
    tags: ['art', 'pen'],
    xml: GAME_TEMPLATES.drawingCanvas,
    thumb: thumb('🎨', '#FF6680', '#9966FF', 'Art'),
  },
  {
    id: 'turtle',
    name: 'Turtle Spiral',
    description: 'A classic turtle-style spiral using move and turn.',
    more: 'Great for learning loops + angles.',
    category: 'art',
    tags: ['art', 'turtle'],
    xml: STARTER_XML.turtle,
    thumb: thumb('🐢', '#59C059', '#4C97FF', 'Art'),
  },
  {
    id: 'math-star',
    name: 'Math Star Pattern',
    description: 'Uses a counting loop to draw a star-like path.',
    more: 'Change the turn degrees to invent new shapes.',
    category: 'art',
    tags: ['math', 'pen'],
    xml: STARTER_XML.math,
    thumb: thumb('📐', '#5CB1D6', '#9966FF', 'Math'),
  },
  {
    id: 'music-loop',
    name: 'Music Beep Loop',
    description: 'Plays a short repeating note pattern.',
    more: 'Turn your volume up and press Run.',
    category: 'art',
    tags: ['music'],
    xml: STARTER_XML.music,
    thumb: thumb('🎵', '#CF63CF', '#FFAB19', 'Music'),
  },

  /* AI Lab — categories match Vision / Speech / Body Pose / Hand Gestures (5 each) */
  {
    id: 'ai-vision-rps',
    name: 'Rock · Paper · Scissors',
    description: 'Train the camera to tell rock, paper, and scissors apart.',
    more: 'Add 3 classes, hold Capture for each hand shape, then Train and Test.',
    category: 'vision',
    tags: ['ai', 'vision'],
    modality: 'vision',
    thumb: thumb('✋', '#8B5CF6', '#4C97FF', 'Vision'),
  },
  {
    id: 'ai-vision-smile',
    name: 'Smile vs Neutral',
    description: 'Teach Vision to spot a smile versus a calm face.',
    more: 'Make two classes, capture both expressions, Train, then Test live.',
    category: 'vision',
    tags: ['ai', 'vision', 'face'],
    modality: 'vision',
    thumb: thumb('😊', '#8B5CF6', '#F59E0B', 'Vision'),
  },
  {
    id: 'ai-vision-cards',
    name: 'Colour Cards',
    description: 'Recognise simple coloured cards or objects on camera.',
    more: 'Use Red / Blue / Green classes and show each card while capturing.',
    category: 'vision',
    tags: ['ai', 'vision', 'objects'],
    modality: 'vision',
    thumb: thumb('🎴', '#8B5CF6', '#22C55E', 'Vision'),
  },
  {
    id: 'ai-vision-mask',
    name: 'Mask On · Mask Off',
    description: 'Classify whether a face covering is on or off.',
    more: 'Capture examples with and without a mask, then Train and Test.',
    category: 'vision',
    tags: ['ai', 'vision'],
    modality: 'vision',
    thumb: thumb('😷', '#8B5CF6', '#06B6D4', 'Vision'),
  },
  {
    id: 'ai-vision-thumbs',
    name: 'Thumbs Up · Thumbs Down',
    description: 'Vision classifier for thumbs-up versus thumbs-down shapes.',
    more: 'Hold each gesture in frame, Capture examples, Train, then Test.',
    category: 'vision',
    tags: ['ai', 'vision'],
    modality: 'vision',
    thumb: thumb('👍', '#8B5CF6', '#EC4899', 'Vision'),
  },

  {
    id: 'ai-speech-clap',
    name: 'Clap vs Quiet',
    description: 'Teach Speech to hear a clap versus quiet.',
    more: 'Hold Capture Sound while clapping, then capture quiet, Train, and Test.',
    category: 'audio',
    tags: ['ai', 'speech'],
    modality: 'audio',
    thumb: thumb('👏', '#0EA5E9', '#8B5CF6', 'Speech'),
  },
  {
    id: 'ai-speech-snap',
    name: 'Snap vs Clap',
    description: 'Tell finger snaps apart from hand claps.',
    more: 'Capture several snaps and claps, Train, then Test with the mic.',
    category: 'audio',
    tags: ['ai', 'speech'],
    modality: 'audio',
    thumb: thumb('🫰', '#0EA5E9', '#F59E0B', 'Speech'),
  },
  {
    id: 'ai-speech-hello',
    name: 'Hello vs Silence',
    description: 'Detect a short “hello” cue versus silence.',
    more: 'Say hello while capturing, then capture quiet room examples.',
    category: 'audio',
    tags: ['ai', 'speech', 'voice'],
    modality: 'audio',
    thumb: thumb('🗣️', '#0EA5E9', '#22C55E', 'Speech'),
  },
  {
    id: 'ai-speech-knock',
    name: 'Knock vs Quiet',
    description: 'Recognise door knocks or table taps versus quiet.',
    more: 'Capture knock sounds and quiet samples, then Train and Test.',
    category: 'audio',
    tags: ['ai', 'speech'],
    modality: 'audio',
    thumb: thumb('🚪', '#0EA5E9', '#64748B', 'Speech'),
  },
  {
    id: 'ai-speech-whistle',
    name: 'Whistle vs Talk',
    description: 'Separate a whistle from ordinary talking.',
    more: 'Capture whistle bursts and talking clips, Train, then Test live.',
    category: 'audio',
    tags: ['ai', 'speech'],
    modality: 'audio',
    thumb: thumb('🎵', '#0EA5E9', '#EC4899', 'Speech'),
  },

  {
    id: 'ai-body-arms-up',
    name: 'Arms Up vs Still',
    description: 'Body Pose: recognise arms raised versus standing still.',
    more: 'Stand in frame, hold Capture for each pose, then Train.',
    category: 'pose',
    tags: ['ai', 'pose'],
    modality: 'pose',
    thumb: thumb('🧍', '#7C5CFF', '#4C97FF', 'Body'),
  },
  {
    id: 'ai-body-sit-stand',
    name: 'Sit vs Stand',
    description: 'Classify sitting and standing whole-body poses.',
    more: 'Capture sit and stand examples with your full body visible.',
    category: 'pose',
    tags: ['ai', 'pose'],
    modality: 'pose',
    thumb: thumb('🪑', '#7C5CFF', '#22C55E', 'Body'),
  },
  {
    id: 'ai-body-tpose',
    name: 'T-Pose vs Relax',
    description: 'Spot a T-pose versus a relaxed standing pose.',
    more: 'Hold arms out for T-pose samples, then relax for the other class.',
    category: 'pose',
    tags: ['ai', 'pose'],
    modality: 'pose',
    thumb: thumb('✝️', '#7C5CFF', '#F59E0B', 'Body'),
  },
  {
    id: 'ai-body-wave',
    name: 'Wave vs Still',
    description: 'Detect a waving motion versus standing still.',
    more: 'Wave one arm while capturing, then capture still frames.',
    category: 'pose',
    tags: ['ai', 'pose'],
    modality: 'pose',
    thumb: thumb('👋', '#7C5CFF', '#06B6D4', 'Body'),
  },
  {
    id: 'ai-body-squat',
    name: 'Squat vs Stand',
    description: 'Recognise a squat pose versus standing upright.',
    more: 'Capture squat and stand examples, Train, then Test in Preview.',
    category: 'pose',
    tags: ['ai', 'pose'],
    modality: 'pose',
    thumb: thumb('🏋️', '#7C5CFF', '#EC4899', 'Body'),
  },

  {
    id: 'ai-hand-peace-fist',
    name: 'Peace & Fist',
    description: 'Hand Gestures: peace sign versus closed fist.',
    more: 'Show your hand clearly, hold Capture for each gesture, then Train.',
    category: 'hand',
    tags: ['ai', 'hand', 'gesture'],
    modality: 'hand',
    thumb: thumb('✌️', '#06B6D4', '#8B5CF6', 'Hand'),
  },
  {
    id: 'ai-hand-open-closed',
    name: 'Open Palm vs Closed',
    description: 'Tell an open palm apart from a closed hand.',
    more: 'Capture open and closed examples, keeping the hand in frame.',
    category: 'hand',
    tags: ['ai', 'hand'],
    modality: 'hand',
    thumb: thumb('🖐️', '#06B6D4', '#22C55E', 'Hand'),
  },
  {
    id: 'ai-hand-point',
    name: 'Point vs Open',
    description: 'Classify pointing with one finger versus an open hand.',
    more: 'Point at the camera for one class, open palm for the other.',
    category: 'hand',
    tags: ['ai', 'hand'],
    modality: 'hand',
    thumb: thumb('👉', '#06B6D4', '#F59E0B', 'Hand'),
  },
  {
    id: 'ai-hand-ok-thumbs',
    name: 'OK vs Thumbs Up',
    description: 'Recognise an OK sign versus a thumbs-up.',
    more: 'Capture clear OK and thumbs-up samples, then Train and Test.',
    category: 'hand',
    tags: ['ai', 'hand'],
    modality: 'hand',
    thumb: thumb('👌', '#06B6D4', '#4C97FF', 'Hand'),
  },
  {
    id: 'ai-hand-count',
    name: 'One Finger vs Two',
    description: 'Count gestures — one finger versus two fingers.',
    more: 'Hold up one finger, then two, capturing several examples each.',
    category: 'hand',
    tags: ['ai', 'hand'],
    modality: 'hand',
    thumb: thumb('☝️', '#06B6D4', '#EC4899', 'Hand'),
  },

  /* Arduino */
  {
    id: 'arduino-blink',
    name: 'Blink LED',
    description: 'Classic Arduino blink — pin 13 LED on and off every second.',
    more: 'Watch the live circuit LED and built-in L while Running.',
    category: 'arduino',
    tags: ['arduino', 'led'],
    xml: ARDUINO_BLINK,
    boardId: 'arduino',
    thumb: thumb('💡', '#00979D', '#1a1a2e', 'Arduino'),
  },
  {
    id: 'arduino-ir',
    name: 'IR Sensor',
    description: 'Turns an LED on when the IR sensor detects something nearby.',
    more: 'Click the IR part on the circuit to toggle detection while Running.',
    category: 'arduino',
    tags: ['arduino', 'sensor'],
    xml: ARDUINO_IR,
    boardId: 'arduino',
    thumb: thumb('📡', '#00979D', '#5CB1D6', 'Arduino'),
  },
  {
    id: 'arduino-ldr',
    name: 'Light Sensor',
    description: 'Turns pin 13 on when light on A0 is brighter than 500.',
    more: 'Drag the LDR slider on the circuit while Running to flip the LED.',
    category: 'arduino',
    tags: ['arduino', 'sensor', 'ldr'],
    xml: ARDUINO_LDR,
    boardId: 'arduino',
    thumb: thumb('☀️', '#00979D', '#FFAB19', 'Arduino'),
  },
  {
    id: 'arduino-pot',
    name: 'Potentiometer',
    description: 'Controls LED brightness using a rotating potentiometer value.',
    more: 'Use analog A0 on the circuit — PWM LED follows the value.',
    category: 'arduino',
    tags: ['arduino', 'sensor'],
    xml: ARDUINO_POT,
    boardId: 'arduino',
    thumb: thumb('🎛️', '#00979D', '#9966FF', 'Arduino'),
  },
  {
    id: 'arduino-fan',
    name: 'Simple Fan Control',
    description: 'Runs a DC / BO motor like a fan, then stops, on a timer.',
    more: 'See the motor spin on the live circuit: on, wait, stop, repeat.',
    category: 'arduino',
    tags: ['arduino', 'motor'],
    xml: ARDUINO_FAN,
    boardId: 'arduino',
    thumb: thumb('🌀', '#00979D', '#FF8C1A', 'Arduino'),
  },
  {
    id: 'arduino-servo',
    name: 'Servo Sweep',
    description: 'Sweeps a servo arm from 0° to 90° to 180° and back.',
    more: 'Watch the servo horn rotate on the live circuit while it runs.',
    category: 'arduino',
    tags: ['arduino', 'servo'],
    xml: ARDUINO_SERVO,
    boardId: 'arduino',
    thumb: thumb('🦾', '#00979D', '#E85D04', 'Arduino'),
  },
  {
    id: 'arduino-buzzer',
    name: 'Buzzer Beeps',
    description: 'Plays two tones in a loop on a buzzer pin.',
    more: 'The buzzer part reacts when a tone plays — check Serial under the blocks.',
    category: 'arduino',
    tags: ['arduino', 'sound'],
    xml: ARDUINO_BUZZER,
    boardId: 'arduino',
    thumb: thumb('🔔', '#00979D', '#CF63CF', 'Arduino'),
  },

  /* Edinno */
  {
    id: 'edinno-hello',
    name: 'Hello Robobuild',
    description: 'Connects motors and runs a short motor + matrix starter.',
    more: 'Loads the Edinno board toolbox and starter blocks.',
    category: 'edinno',
    tags: ['edinno', 'starter'],
    xml: EDINNO_HELLO,
    boardId: 'edinno',
    thumb: thumb('🤖', '#E85D04', '#1a1a2e', 'Robobuild'),
  },
  {
    id: 'edinno-drive',
    name: 'Robot Drive Pattern',
    description: 'Drives forward, stops, then turns left in a forever loop.',
    more: 'Watch M1/M2 directions change while Running.',
    category: 'edinno',
    tags: ['edinno', 'motor'],
    xml: EDINNO_DRIVE,
    boardId: 'edinno',
    thumb: thumb('🚗', '#E85D04', '#4C97FF', 'Robobuild'),
  },
  {
    id: 'edinno-matrix',
    name: 'RGB Matrix Show',
    description: "Fills the brain's RGB matrix with colours, then clears.",
    more: 'A bright light show on the simulated matrix panel.',
    category: 'edinno',
    tags: ['edinno', 'display'],
    xml: EDINNO_MATRIX,
    boardId: 'edinno',
    thumb: thumb('🟦', '#E85D04', '#9966FF', 'Robobuild'),
  },
  {
    id: 'edinno-ir',
    name: 'IR + Matrix Alert',
    description: 'Turns the matrix green when IR detects, red when clear.',
    more: 'Simulated IR pulses so the matrix colour flips while running.',
    category: 'edinno',
    tags: ['edinno', 'sensor'],
    xml: EDINNO_IR_LED,
    boardId: 'edinno',
    thumb: thumb('📡', '#E85D04', '#5CB1D6', 'Robobuild'),
  },
  {
    id: 'edinno-buzzer',
    name: 'Robobuild Beeps',
    description: 'Plays a simple double-beep pattern forever.',
    more: 'Great first sound project on the Robobuild brain.',
    category: 'edinno',
    tags: ['edinno', 'sound'],
    xml: EDINNO_BUZZER,
    boardId: 'edinno',
    thumb: thumb('🔔', '#E85D04', '#FFAB19', 'Robobuild'),
  },
];

export function findSampleProject(id) {
  return SAMPLE_PROJECTS.find((p) => p.id === id) || null;
}
