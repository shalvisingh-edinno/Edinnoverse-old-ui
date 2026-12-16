export interface WiringLabSessionSnapshot {
  placedComponents: Set<string>;
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
}

export interface CircuitWiringSpec {
  correctConnections: Record<string, string>;
  requiredComponentIds: string[];
  probeModuleConnections?: Record<string, string>;
}

export function isWiringCircuitComplete(
  session: WiringLabSessionSnapshot,
  spec: CircuitWiringSpec,
): boolean {
  const { placedComponents, connections, probeConnections } = session;

  if (!spec.requiredComponentIds.every((id) => placedComponents.has(id))) {
    return false;
  }

  for (const [termId, pinId] of Object.entries(spec.correctConnections)) {
    if (connections[termId] !== pinId) {
      return false;
    }
  }

  if (spec.probeModuleConnections) {
    for (const [probeId, moduleId] of Object.entries(spec.probeModuleConnections)) {
      if (probeConnections[probeId] !== moduleId) {
        return false;
      }
    }
  }

  return true;
}

export function createWiringEvaluateComplete(spec: CircuitWiringSpec) {
  return (session: WiringLabSessionSnapshot) => isWiringCircuitComplete(session, spec);
}

export function countRequiredConnections(spec: CircuitWiringSpec): number {
  return (
    Object.keys(spec.correctConnections).length +
    Object.keys(spec.probeModuleConnections ?? {}).length
  );
}
