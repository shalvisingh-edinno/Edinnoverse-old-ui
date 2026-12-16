import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const SATELLITE_ASSEMBLY_SESSION_KEY = 'class10-smart-satellite-landing-v1';
export const SATELLITE_BLOCK_STORAGE_KEY = 'class10-blocks-smart-satellite-landing';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${SATELLITE_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-smart-satellite-landing';

export interface SatelliteLocalStage {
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

export function saveSatelliteAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    SATELLITE_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      SATELLITE_ASSEMBLY_SESSION_KEY,
      'smart-satellite-landing',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadSatelliteAssembly() {
  return loadAssemblySnapshot(SATELLITE_ASSEMBLY_SESSION_KEY);
}

export function readSatelliteBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(SATELLITE_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writeSatelliteBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(SATELLITE_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(SATELLITE_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: SatelliteLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readSatelliteLocalStage(): SatelliteLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<SatelliteLocalStage>;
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

export function writeSatelliteLocalStage(patch: Partial<SatelliteLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readSatelliteLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearSmartSatelliteLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${SATELLITE_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writeSatelliteBlockProgram(null);
  } catch {
    /* ignore */
  }
}
