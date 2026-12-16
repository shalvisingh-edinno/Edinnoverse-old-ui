/* Step-by-step platform tutorials per creation module.
   Each step can spotlight a DOM target via data-tour="…" or #id. */

export const TUTORIAL_STORAGE_KEY = 'blockycode-tutorial-done-v1';

/**
 * @typedef {object} TourStep
 * @property {string} id
 * @property {string} title
 * @property {string} body
 * @property {string} [example]
 * @property {string} [target]
 * @property {'auto'|'top'|'bottom'|'left'|'right'|'center'} [place]
 */

/** Games & Animations — Scratch stage + sprites. */
export const GAMES_TOUR_STEPS = [
  {
    id: 'welcome',
    title: 'Hi! Welcome to Games & Animations 👋',
    body:
      'This is your coding playground. Snap colourful blocks together — like building bricks — to make characters move, talk, and play. Let’s take a short tour!',
    example: 'Think of it like giving toys a list of jobs: walk, talk, dance, then stop.',
    place: 'center',
  },
  {
    id: 'big-picture',
    title: 'Two main places',
    body:
      'On the LEFT you build with blocks. On the RIGHT is the Stage — the little world where sprites move. Coding left, show right.',
    example: 'Like writing a play script (left), then watching actors on stage (right).',
    target: '#app-body',
    place: 'center',
  },
  {
    id: 'header',
    title: 'The top toolbar',
    body:
      'Save and Load keep your project. Theme switches light/dark. More tools live in the workspace bar below.',
    example: 'Like a remote control — important buttons in one row.',
    target: '#app-header',
    place: 'bottom',
  },
  {
    id: 'run',
    title: '▶ Run — start the show!',
    body:
      'Press green Run when you want your blocks to wake up. Sprites on the Stage will move, talk, or play sounds.',
    example: 'Like pressing Play on a cartoon.',
    target: '[data-tour="run"]',
    place: 'bottom',
  },
  {
    id: 'stop',
    title: '■ Stop — pause everything',
    body:
      'Press Stop to freeze the Stage. Fix your blocks, then Run again. You will not lose your blocks.',
    example: 'Like pausing a video game.',
    target: '[data-tour="stop"]',
    place: 'bottom',
  },
  {
    id: 'workspace',
    title: 'Your building area',
    body:
      'Drag blocks from the toolbox onto this workspace and snap them together. They run top to bottom.',
    example: 'Like lining up building instructions step by step.',
    target: '#workspace-panel',
    place: 'right',
  },
  {
    id: 'toolbox',
    title: 'The toolbox',
    body:
      'Coloured categories (Motion, Looks, Events, Control…) hold your blocks. Tap a category, then drag a block out.',
    example: 'Like craft drawers with labels.',
    target: '.blocklyToolboxDiv',
    place: 'right',
  },
  {
    id: 'events',
    title: 'Events — how a story starts',
    body:
      'Most programs begin with a start hat like “when flag clicked”. Put other blocks under it, then press Run.',
    example: 'Like a race whistle — when it blows, everyone starts.',
    target: '#blocklyDiv',
    place: 'right',
  },
  {
    id: 'motion',
    title: 'Motion — make things move',
    body:
      'Move steps, turn, go to, glide, bounce on edge — point first, then move.',
    example: '“Face right, then move 10 steps” drives a toy car across the Stage.',
    target: '#blocklyDiv',
    place: 'right',
  },
  {
    id: 'control',
    title: 'Control — forever, wait, if',
    body:
      'forever repeats, wait pauses, if only runs when a rule is true.',
    example: 'Forever is like a spinning washing machine until you Stop.',
    target: '#blocklyDiv',
    place: 'right',
  },
  {
    id: 'stage',
    title: 'The Stage',
    body:
      'The square Stage is where sprites act. Drag them when not running. Centre is (0, 0).',
    example: 'The Stage is a school play stage; sprites are the actors.',
    target: '#stage-wrap',
    place: 'left',
  },
  {
    id: 'sprites',
    title: 'Sprites — your characters',
    body:
      'Click a sprite chip to select it. New blocks mostly control that friend.',
    example: 'Like choosing which doll to dress up.',
    target: '#sprite-panel',
    place: 'left',
  },
  {
    id: 'backdrops',
    title: 'Backdrops — the scenery',
    body:
      'Backdrops are the background. Switch chips or use Looks blocks to change scenes while the story runs.',
    example: 'Beach today, castle tomorrow.',
    target: '#backdrop-panel',
    place: 'left',
  },
  {
    id: 'templates',
    title: 'Sample Projects',
    body:
      'Open Sample Projects for ready-made games and demos. Load one, then press Run.',
    example: 'Like a colouring book page already sketched.',
    target: '[data-tour="samples"]',
    place: 'bottom',
  },
  {
    id: 'save-load',
    title: 'Save and Load',
    body:
      'Save downloads your project. Load opens a file you saved before.',
    example: 'Like saving a drawing, then opening it another day.',
    target: '[data-tour="save"]',
    place: 'bottom',
  },
  {
    id: 'first-project',
    title: 'Your first tiny project',
    body:
      '1) Add a sprite. 2) Events → when flag clicked. 3) Looks → say Hello! 4) Press Run. Then try Motion → move 10 steps.',
    example: 'Say hello, then take a few steps.',
    target: '#stage-wrap',
    place: 'left',
  },
  {
    id: 'done',
    title: 'You are ready! 🌟',
    body:
      'You know the Stage, sprites, blocks, Run/Stop, and save. Open Tutorial anytime from the top bar. Happy building!',
    example: 'Every expert pressed Run for the first time once.',
    place: 'center',
  },
];

/** Hardware & Robotics — boards, live circuit, upload. */
export const HARDWARE_TOUR_STEPS = [
  {
    id: 'hw-welcome',
    title: 'Welcome to Hardware & Robotics 🔧',
    body:
      'Here you build programs for real boards like Arduino Uno and Edinno kits. Blocks on the left drive a live circuit on the right, and you can upload to a real Uno.',
    example: 'Like practising with a pretend robot on screen before plugging in the real one.',
    place: 'center',
  },
  {
    id: 'hw-board',
    title: 'Choose your board',
    body:
      'Hardware starts with Select Board. Pick Arduino Uno for the live circuit stage, or Edinno Robobuild / Robospark for kit blocks. Your toolbox matches the board you choose.',
    example: 'Like picking which remote-control car you own before driving.',
    target: '#app-header',
    place: 'bottom',
  },
  {
    id: 'hw-layout',
    title: 'Blocks left · circuit right',
    body:
      'LEFT: Blockly workspace with Arduino / sensor / output blocks, plus Serial Monitor under the blocks. RIGHT: live Uno circuit and C++ preview. Snap blocks, press Run, watch the circuit react.',
    example: 'Script on the left, dress rehearsal on the right.',
    target: '#app-body',
    place: 'center',
  },
  {
    id: 'hw-toolbox',
    title: 'Hardware toolbox',
    body:
      'After you pick a board, categories for Arduino, Sensors, Outputs, and more appear. Drag setup and loop hats, then add LED, sensor, motor, or Serial blocks underneath.',
    example: 'Like drawers labelled Lights, Motors, and Sensors.',
    target: '.blocklyToolboxDiv',
    place: 'right',
  },
  {
    id: 'hw-setup-loop',
    title: 'Setup and Loop',
    body:
      'Arduino programs use Setup (runs once) and Loop (runs forever). Put pin setup and Serial.begin in Setup. Put blink, read sensor, or print in Loop.',
    example: 'Setup = get ready. Loop = keep doing the job.',
    target: '#blocklyDiv',
    place: 'right',
  },
  {
    id: 'hw-run',
    title: '▶ Run the live circuit',
    body:
      'Press Run to simulate. LEDs glow, wires and parts appear from your blocks, and Serial text shows in the monitor. Press Stop to freeze.',
    example: 'Like pressing Play on a pretend kit on your desk.',
    target: '[data-tour="run"]',
    place: 'bottom',
  },
  {
    id: 'hw-stage',
    title: 'Live circuit stage',
    body:
      'The circuit window shows your Uno and auto-wired parts. Use + / − (or the mouse wheel) to zoom. Fullscreen focuses the circuit.',
    example: 'Like leaning in to look closer at a breadboard.',
    target: '#stage-wrap',
    place: 'left',
  },
  {
    id: 'hw-cpp',
    title: 'C++ OUTPUT',
    body:
      'Under the circuit, C++ OUTPUT shows the Arduino sketch built from your blocks. It updates live — copy it whenever you need the text sketch.',
    example: 'Your blocks turn into the language the board understands.',
    target: '.cpp-output',
    place: 'left',
  },
  {
    id: 'hw-serial',
    title: 'Serial Monitor',
    body:
      'Under the blocks, Serial Monitor starts as a thin bar. After you Upload a sketch that uses Serial.print, click Show ↑ — live data streams from the Arduino. Hide ↓ closes the USB port again.',
    example: 'No need to press Run for real-board Serial — Show is enough.',
    target: '.ws-serial',
    place: 'top',
  },
  {
    id: 'hw-upload',
    title: 'Upload Uno',
    body:
      'When you are ready for a real board, plug the Uno in with USB and press Upload Uno. This browser compiles the sketch, then asks you to pick the board and flashes it.',
    example: 'Like printing a drawing on a real printer.',
    target: '[data-tour="upload-uno"]',
    place: 'bottom',
  },
  {
    id: 'hw-samples',
    title: 'Sample Projects',
    body:
      'Sample Projects has Arduino and Edinno starters (blink, IR, LDR, motors…). Load one to see a working pattern, then remix it.',
    example: 'Like a recipe book for blinking lights and sensors.',
    target: '[data-tour="samples"]',
    place: 'bottom',
  },
  {
    id: 'hw-save',
    title: 'Save and Load',
    body:
      'Save downloads your block project. Load opens a saved file so your hardware work is not lost.',
    example: 'Keep your robot recipes safe.',
    target: '[data-tour="save"]',
    place: 'bottom',
  },
  {
    id: 'hw-done',
    title: 'You are ready to build! ⚡',
    body:
      'Pick a board, stack setup/loop blocks, Run the live circuit, watch Serial, then Upload Uno when you have a real board. Open Tutorial anytime for this guide again.',
    example: 'Simulate first, flash second — that is the maker way.',
    place: 'center',
  },
];

/** AI Model Training — modalities + Collect → Train → Test → Use. */
export const AI_TOUR_STEPS = [
  {
    id: 'ai-welcome',
    title: 'Welcome to AI Model Training 🤖',
    body:
      'Here you teach the computer with examples — then it recognises what it sees, hears, or how you move. No blocks: Collect → Train → Test → Use.',
    example: 'Like teaching a pet a trick by showing examples again and again.',
    place: 'center',
  },
  {
    id: 'ai-chrome',
    title: 'Project name, Save, Load',
    body:
      'Name your project at the top. Save downloads your trained model as a file. Load opens a model you saved before — same idea as other Edinno studios.',
    example: 'Give your AI a name, then keep it safe.',
    target: '.ailab-chrome',
    place: 'bottom',
  },
  {
    id: 'ai-pick',
    title: 'Choose what to teach',
    body:
      'Pick one training type: Vision (images), Speech (sounds), Body Pose (full body), or Hand Gestures. Each opens the matching camera or microphone tools.',
    example: 'Vision = eyes. Speech = ears. Pose / Hand = body language.',
    target: '.ailab-pick',
    place: 'top',
  },
  {
    id: 'ai-steps',
    title: 'Four steps',
    body:
      'Collect examples for each class → Train the model → Test it live → Use it (download or share). Tap the step buttons to move between them.',
    example: 'Gather photos, study, quiz, then show your friends.',
    target: '.ailab-steps',
    place: 'bottom',
  },
  {
    id: 'ai-classes',
    title: 'Classes — labels you teach',
    body:
      'On the left, add at least two class names (like Smile / Neutral, or Clap / Quiet). Select a class, then capture examples for it.',
    example: 'Folders labelled “cats” and “dogs” — fill each with examples.',
    target: '.ailab-side',
    place: 'right',
  },
  {
    id: 'ai-collect',
    title: 'Collect examples',
    body:
      'Hold the capture button (or record sound) while showing that class. Aim for several examples per class. Vision, Pose, and Hand can also upload images.',
    example: 'More clear examples = smarter AI.',
    target: '.ailab-stage',
    place: 'left',
  },
  {
    id: 'ai-train',
    title: 'Train',
    body:
      'When each class has enough examples, open Train and press Train model. Wait for it to finish — then you can Test.',
    example: 'Study time for the computer.',
    target: '.ailab-steps',
    place: 'bottom',
  },
  {
    id: 'ai-test',
    title: 'Test live',
    body:
      'In Test, the preview shows the predicted label and confidence bars. Move, speak, or gesture and watch scores change. Adjust the confidence slider if needed.',
    example: 'Quiz time — did it learn your trick?',
    target: '.ailab-stage',
    place: 'left',
  },
  {
    id: 'ai-use',
    title: 'Use — download or share',
    body:
      'In Use you can download the model file or create a share preview link on this device. Sample Projects also jump you into a modality with ideas to try.',
    example: 'Pack your trained brain and take it with you.',
    target: '.ailab-chrome-right',
    place: 'bottom',
  },
  {
    id: 'ai-samples',
    title: 'Sample Projects',
    body:
      'Sample Projects lists Vision, Speech, Body Pose, and Hand Gestures ideas (five each). Opening one selects that training type so you can start collecting.',
    example: 'Idea cards for what to teach next.',
    target: '[data-tour="samples"]',
    place: 'bottom',
  },
  {
    id: 'ai-done',
    title: 'Go teach something! ✨',
    body:
      'Pick a type, add classes, capture examples, Train, Test, then Save. Open Tutorial anytime from this bar if you want the tour again.',
    example: 'You are the teacher — the computer is the student.',
    place: 'center',
  },
];

/** @deprecated Prefer GAMES_TOUR_STEPS / getTourStepsForDomain. */
export const TOUR_STEPS = GAMES_TOUR_STEPS;

export function getTourStepsForDomain(domain) {
  if (domain === 'hardware') return HARDWARE_TOUR_STEPS;
  if (domain === 'ai') return AI_TOUR_STEPS;
  return GAMES_TOUR_STEPS;
}

export function isTutorialDone() {
  try {
    return localStorage.getItem(TUTORIAL_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialDone() {
  try {
    localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
  } catch {
    /* ignore */
  }
}
