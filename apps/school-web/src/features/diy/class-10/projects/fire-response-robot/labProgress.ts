import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const FIRE_ASSEMBLY_SESSION_KEY = 'class10-fire-response-robot-v1';
export const FIRE_BLOCK_STORAGE_KEY = 'class10-blocks-fire-response-robot';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${FIRE_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-fire-response-robot';

export interface FireLocalStage {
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

export function saveFireAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    FIRE_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      FIRE_ASSEMBLY_SESSION_KEY,
      'fire-response-robot',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadFireAssembly() {
  return loadAssemblySnapshot(FIRE_ASSEMBLY_SESSION_KEY);
}

export function readFireBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(FIRE_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writeFireBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(FIRE_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(FIRE_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: FireLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readFireLocalStage(): FireLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<FireLocalStage>;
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

export function writeFireLocalStage(patch: Partial<FireLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readFireLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearFireResponseLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${FIRE_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writeFireBlockProgram(null);
  } catch {
    /* ignore */
  }
}
