/**
 * Snapshot of the DIY lab the student is looking at.
 * The chatbot sends this text with each question. It does not inspect the screen.
 */

export type DiyActivityIdentity = {
  projectTitle: string;
  grade: number | null;
  step: string;
};

let identity: DiyActivityIdentity | null = null;
let detail = '';

export function setDiyActivityIdentity(next: DiyActivityIdentity | null): void {
  identity = next;
}

export function setDiyActivityDetail(next: string): void {
  detail = next.trim();
}

export function clearDiyActivityContext(): void {
  identity = null;
  detail = '';
}

export function getDiyActivityContextText(): string {
  if (!identity && !detail) return '';
  const lines = ['Current student activity:'];
  if (identity?.projectTitle) lines.push(`Project: ${identity.projectTitle}`);
  if (identity?.grade != null) lines.push(`Grade: ${identity.grade}`);
  if (identity?.step) lines.push(`Step: ${identity.step}`);
  if (detail) {
    lines.push('');
    lines.push(detail);
  }
  return lines.join('\n');
}

const LIST_LIMIT = 24;

const WIRE_ACRONYMS = new Set(['sda', 'scl', 'vcc', 'gnd', 'lcd', 'led', 'ir', 'dc', 'usb']);

function humanizeWireId(id: string): string {
  const prefixed = id
    .replace(/^key-/, 'Keypad ')
    .replace(/^oled-/, 'LCD ')
    .replace(/^lcd-/, 'LCD ')
    .replace(/^led-/, 'LED ')
    .replace(/^btn-/, 'Button ')
    .replace(/^buzzer-/, 'Buzzer ')
    .replace(/^servo-/, 'Servo ')
    .replace(/^ultra-/, 'Ultrasonic ')
    .replace(/^dht-/, 'DHT ')
    .replace(/[-_]/g, ' ')
    .trim();
  return prefixed
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (WIRE_ACRONYMS.has(lower)) return word.toUpperCase();
      if (/^d\d+$/i.test(word) || /^a\d+$/i.test(word) || /^\d+v$/i.test(word)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function humanizePin(pin: string): string {
  if (/^GND\d+$/i.test(pin)) return 'GND';
  return pin;
}

function formatLimitedList(items: string[], empty: string): string {
  if (items.length === 0) return empty;
  const shown = items.slice(0, LIST_LIMIT);
  const lines = shown.map((item) => `- ${item}`);
  const extra = items.length - shown.length;
  if (extra > 0) lines.push(`- and ${extra} more`);
  return lines.join('\n');
}

function wireLabel(termId: string, pinId: string): string {
  return `${humanizeWireId(termId)} → ${humanizePin(pinId)}`;
}

export function formatCircuitAssemblyDetail(input: {
  components: { id: string; label: string }[];
  placedIds: string[];
  connections: Record<string, string>;
  correctConnections?: Record<string, string>;
  probeConnections?: Record<string, string>;
  correctProbeConnections?: Record<string, string>;
  statusMessage?: string | null;
  wiringGuide?: string[];
  completeToken?: string;
}): string {
  const placed = new Set(input.placedIds);
  const placedLabels = input.components.filter((part) => placed.has(part.id)).map((part) => part.label);
  const missingLabels = input.components.filter((part) => !placed.has(part.id)).map((part) => part.label);

  const expected = input.correctConnections ?? {};
  const expectedEntries = Object.entries(expected);
  const connected = Object.entries(input.connections);
  const matched: string[] = [];
  const mismatched: string[] = [];
  for (const [termId, pinId] of connected) {
    const line = wireLabel(termId, pinId);
    if (expected[termId] === pinId) matched.push(line);
    else if (expected[termId]) mismatched.push(`${line} (guide expects ${humanizePin(expected[termId])})`);
    else mismatched.push(`${line} (not in the wiring guide)`);
  }
  const stillNeeded = expectedEntries
    .filter(([termId, pinId]) => input.connections[termId] !== pinId)
    .map(([termId, pinId]) => wireLabel(termId, pinId));

  const lines = [
    `Placed parts (${placedLabels.length}/${input.components.length}):`,
    formatLimitedList(placedLabels, '- none yet'),
    `Parts not placed:`,
    formatLimitedList(missingLabels, '- none'),
  ];

  const expectedCount = expectedEntries.length || connected.length;
  lines.push(
    `Correct wires (${matched.length}/${expectedCount || matched.length}):`,
    formatLimitedList(matched, '- none yet'),
  );
  if (mismatched.length > 0) {
    lines.push('Wires that do not match the guide:', formatLimitedList(mismatched, '- none'));
  }
  if (expectedEntries.length > 0) {
    lines.push('Wires still needed:', formatLimitedList(stillNeeded, '- none'));
  }

  const probeExpected = input.correctProbeConnections ?? {};
  const probeExpectedEntries = Object.entries(probeExpected);
  if (probeExpectedEntries.length > 0) {
    const probeConnected = input.probeConnections ?? {};
    const probeDone = probeExpectedEntries
      .filter(([probeId, moduleId]) => probeConnected[probeId] === moduleId)
      .map(([probeId, moduleId]) => wireLabel(probeId, moduleId));
    const probeLeft = probeExpectedEntries
      .filter(([probeId, moduleId]) => probeConnected[probeId] !== moduleId)
      .map(([probeId, moduleId]) => wireLabel(probeId, moduleId));
    lines.push(
      `Probe wires connected (${probeDone.length}/${probeExpectedEntries.length}):`,
      formatLimitedList(probeDone, '- none yet'),
      'Probe wires still needed:',
      formatLimitedList(probeLeft, '- none'),
    );
  }

  lines.push(`Last status: ${input.statusMessage?.trim() || 'none yet'}`);
  if (input.completeToken && stillNeeded.length === 0 && mismatched.length === 0 && missingLabels.length === 0 && expectedEntries.length > 0) {
    lines.push(`Circuit complete: ${input.completeToken}`);
  }

  const guide = (input.wiringGuide ?? []).map((line) => line.trim()).filter(Boolean);
  if (guide.length > 0) {
    lines.push('Expected wiring guide:', formatLimitedList(guide, '- none'));
  }

  return lines.join('\n');
}

function zoneSection(title: string, labels: string[] | undefined): string | null {
  if (!labels) return null;
  return [`${title} (${labels.length}):`, formatLimitedList(labels, '- empty')].join('\n');
}

export function formatBlockProgrammingDetail(input: {
  variableLabels?: string[];
  setupLabels: string[];
  loopLabels: string[];
  functionLabels?: string[];
  hint?: string;
  checkResult: 'correct' | 'wrong' | null;
  failHint?: string | null;
  previewRunning?: boolean;
}): string {
  const zones = [
    zoneSection('Variables', input.variableLabels),
    zoneSection('Setup', input.setupLabels),
    zoneSection('Loop', input.loopLabels),
    zoneSection('Functions', input.functionLabels),
  ].filter((section): section is string => Boolean(section));

  const check =
    input.checkResult === 'correct'
      ? 'Last check: the program is correct'
      : input.checkResult === 'wrong'
        ? 'Last check: the program still needs changes'
        : 'Last check: the student has not checked the program yet';

  const lines = [
    'Blocks currently in the workspace:',
    ...zones,
    check,
  ];
  if (input.checkResult === 'wrong' && input.failHint?.trim()) {
    lines.push(`Message shown after the check: ${input.failHint.trim()}`);
  }
  if (input.hint?.trim()) lines.push(`On-screen hint: ${input.hint.trim()}`);
  lines.push(input.previewRunning ? 'Block preview: running' : 'Block preview: stopped');
  return lines.join('\n');
}

export function formatStoryActivityDetail(): string {
  return 'The student is reading the problem story before building the project.';
}

export function formatQuizIntroActivityDetail(): string {
  return 'The student is on the quiz introduction, before the pre-assembly quiz.';
}

export function formatQuizActivityDetail(): string {
  return 'The student is taking the pre-assembly quiz.';
}

export function formatSimulationActivityDetail(input: {
  hasSimulation: boolean;
  assemblyCompleted: boolean;
  blockCompleted: boolean;
  simulationCompleted: boolean;
}): string {
  const yesNo = (done: boolean) => (done ? 'yes' : 'no');
  const lines = [
    input.hasSimulation
      ? 'The student is in the virtual simulation.'
      : 'The student opened Simulation. This project does not have a simulation yet.',
    `Assembly finished: ${yesNo(input.assemblyCompleted)}`,
    `Block programming finished: ${yesNo(input.blockCompleted)}`,
    `Simulation finished: ${yesNo(input.simulationCompleted)}`,
  ];
  return lines.join('\n');
}
