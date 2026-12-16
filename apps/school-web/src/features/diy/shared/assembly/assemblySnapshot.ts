import type { Vec3 } from '../virtual-deployment-arena/types';

export interface ComponentLayoutEntry {
  id: string;
  modelUrl: string;
  position: Vec3;
  rotation?: Vec3;
  scale?: number;
}

export interface WireLayoutEntry {
  id: string;
  from: Vec3;
  to: Vec3;
  color: string;
}

export interface AssemblyLayoutSnapshot {
  components: ComponentLayoutEntry[];
  wires: WireLayoutEntry[];
  platform: { position: Vec3; size: Vec3 };
}

export interface AssemblySnapshot {
  projectId: string;
  sessionKey: string;
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  layout: AssemblyLayoutSnapshot;
  assemblyComplete: boolean;
  savedAt: string;
}

const STORAGE_PREFIX = 'edinnoverse:assembly-snapshot:';

export function saveAssemblySnapshot(sessionKey: string, snapshot: AssemblySnapshot) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${sessionKey}`, JSON.stringify(snapshot));
  } catch {
    /* quota / private mode */
  }
}

export function loadAssemblySnapshot(sessionKey: string): AssemblySnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${sessionKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AssemblySnapshot;
    if (!Array.isArray(parsed.placedComponents) || !parsed.layout) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildSnapshotFromSession(
  sessionKey: string,
  projectId: string,
  placedComponents: string[],
  connections: Record<string, string>,
  probeConnections: Record<string, string>,
  layout: AssemblyLayoutSnapshot,
  assemblyComplete: boolean,
): AssemblySnapshot {
  return {
    projectId,
    sessionKey,
    placedComponents,
    connections,
    probeConnections,
    layout,
    assemblyComplete,
    savedAt: new Date().toISOString(),
  };
}
