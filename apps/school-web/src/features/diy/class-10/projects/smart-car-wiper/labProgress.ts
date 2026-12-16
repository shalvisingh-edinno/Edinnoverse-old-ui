import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const WIPER_ASSEMBLY_SESSION_KEY = 'class10-smart-car-wiper-v1';
export const WIPER_BLOCK_STORAGE_KEY = 'class10-blocks-smart-car-wiper';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${WIPER_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-smart-car-wiper';

export interface WiperLocalStage {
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

export function saveWiperAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    WIPER_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      WIPER_ASSEMBLY_SESSION_KEY,
      'smart-car-wiper',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadWiperAssembly() {
  return loadAssemblySnapshot(WIPER_ASSEMBLY_SESSION_KEY);
}

export function readWiperBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(WIPER_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writeWiperBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(WIPER_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(WIPER_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: WiperLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readWiperLocalStage(): WiperLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<WiperLocalStage>;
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

export function writeWiperLocalStage(patch: Partial<WiperLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readWiperLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearSmartWiperLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${WIPER_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writeWiperBlockProgram(null);
  } catch {
    /* ignore */
  }
}
