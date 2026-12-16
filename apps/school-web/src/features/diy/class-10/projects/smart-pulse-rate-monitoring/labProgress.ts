import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const PULSE_ASSEMBLY_SESSION_KEY = 'class10-smart-pulse-rate-monitoring-v1';
export const PULSE_BLOCK_STORAGE_KEY = 'class10-blocks-smart-pulse-rate-monitoring';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${PULSE_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-smart-pulse-rate-monitoring';

export interface PulseLocalStage {
  quiz: boolean;
  assembly: boolean;
  programming: boolean;
  simulation: boolean;
}

const EMPTY_LAYOUT: AssemblyLayoutSnapshot = {
  components: [],
  wires: [],
  platform: { position: [0, 0, 0], size: [1, 1, 1] },
};

export function savePulseAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    PULSE_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      PULSE_ASSEMBLY_SESSION_KEY,
      'smart-pulse-rate-monitoring',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadPulseAssembly() {
  return loadAssemblySnapshot(PULSE_ASSEMBLY_SESSION_KEY);
}

export function readPulseBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(PULSE_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writePulseBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(PULSE_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(PULSE_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: PulseLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readPulseLocalStage(): PulseLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<PulseLocalStage>;
    return {
      quiz: Boolean(parsed.quiz),
      assembly: Boolean(parsed.assembly),
      programming: Boolean(parsed.programming),
      simulation: Boolean(parsed.simulation),
    };
  } catch {
    return { ...EMPTY_LOCAL_STAGE };
  }
}

export function writePulseLocalStage(patch: Partial<PulseLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readPulseLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearPulseLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${PULSE_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writePulseBlockProgram(null);
  } catch {
    /* ignore */
  }
}
