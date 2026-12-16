import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const SEED_ASSEMBLY_SESSION_KEY = 'class10-smart-seed-sorting-v2';
export const SEED_BLOCK_STORAGE_KEY = 'class10-blocks-smart-seed-sorting';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${SEED_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-smart-seed-sorting';

export interface SeedLocalStage {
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

export function saveSeedAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    SEED_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      SEED_ASSEMBLY_SESSION_KEY,
      'smart-seed-sorting',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadSeedAssembly() {
  return loadAssemblySnapshot(SEED_ASSEMBLY_SESSION_KEY);
}

export function readSeedBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(SEED_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writeSeedBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(SEED_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(SEED_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: SeedLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readSeedLocalStage(): SeedLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<SeedLocalStage>;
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

export function writeSeedLocalStage(patch: Partial<SeedLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readSeedLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearSmartSeedLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${SEED_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writeSeedBlockProgram(null);
  } catch {
    /* ignore */
  }
}
