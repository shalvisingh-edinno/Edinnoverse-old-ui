import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const FLOOR_ASSEMBLY_SESSION_KEY = 'class10-smart-floor-cleaning-v1';
export const FLOOR_BLOCK_STORAGE_KEY = 'class10-blocks-smart-floor-cleaning';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${FLOOR_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-smart-floor-cleaning';

export interface FloorLocalStage {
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

export function saveFloorAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    FLOOR_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      FLOOR_ASSEMBLY_SESSION_KEY,
      'smart-floor-cleaning',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadFloorAssembly() {
  return loadAssemblySnapshot(FLOOR_ASSEMBLY_SESSION_KEY);
}

export function readFloorBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(FLOOR_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writeFloorBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(FLOOR_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(FLOOR_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: FloorLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readFloorLocalStage(): FloorLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<FloorLocalStage>;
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

export function writeFloorLocalStage(patch: Partial<FloorLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readFloorLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearSmartFloorLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${FLOOR_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writeFloorBlockProgram(null);
  } catch {
    /* ignore */
  }
}
