import type { Vec3 } from './three/types';

const TERMINAL_PREFIX_ALIASES: Record<string, string> = {
  buzz: 'buzzer',
  us: 'ultrasonic',
  sensor: 'sensor-module',
  probe: 'sensor-probe',
  module: 'sensor-module',
  /** Password authentication — keypad terminals are `key-*`, component id is `keypad`. */
  key: 'keypad',
  /** Aerospace launch countdown — TM1637 display + servo */
  disp: 'seven-seg',
  seg: 'seven-seg',
  motor: 'servo',
  /** Smart rainwater — `rain-*` / `servo-*` terminals, component ids `rain-sensor` / `servo-motor`. */
  rain: 'rain-sensor',
  servo: 'servo-motor',
};

function matchComponentForTerminal(termId: string, componentIds: string[]): string | null {
  const componentSet = new Set(componentIds);

  const direct = componentIds.find((id) => termId === id || termId.startsWith(`${id}-`));
  if (direct) return direct;

  const prefix = termId.split('-')[0];
  const aliased = TERMINAL_PREFIX_ALIASES[prefix];
  if (aliased && componentSet.has(aliased)) return aliased;
  if (componentSet.has(prefix)) return prefix;

  return null;
}

export function buildComponentTerminalMap(
  componentIds: string[],
  terminalIds: Iterable<string>,
  probeModuleConnections?: Record<string, string>,
): Record<string, string[]> {
  const map = Object.fromEntries(componentIds.map((id) => [id, [] as string[]]));

  const assign = (termId: string) => {
    const componentId = matchComponentForTerminal(termId, componentIds);
    if (!componentId) return;
    map[componentId].push(termId);
  };

  for (const termId of Array.from(terminalIds)) assign(termId);

  if (probeModuleConnections) {
    for (const [probeId, moduleId] of Object.entries(probeModuleConnections)) {
      assign(probeId);
      assign(moduleId);
    }
  }

  for (const componentId of componentIds) {
    map[componentId] = Array.from(new Set(map[componentId]));
  }

  return map;
}

export function pruneConnectionEntries(
  connections: Record<string, string>,
  validTerminalIds: Set<string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [termId, pinId] of Object.entries(connections)) {
    if (validTerminalIds.has(termId)) next[termId] = pinId;
  }
  return next;
}

export function pruneProbeConnectionEntries(
  probeConnections: Record<string, string>,
  validTerminalIds: Set<string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [probeId, moduleId] of Object.entries(probeConnections)) {
    if (validTerminalIds.has(probeId) && validTerminalIds.has(moduleId)) {
      next[probeId] = moduleId;
    }
  }
  return next;
}

export function getActiveTerminalIds(
  componentTerminalMap: Record<string, string[]>,
  placedComponents: Set<string>,
): Set<string> {
  const active = new Set<string>();
  for (const [componentId, terminalIds] of Object.entries(componentTerminalMap)) {
    if (!placedComponents.has(componentId)) continue;
    for (const termId of terminalIds) active.add(termId);
  }
  return active;
}

export function isValidVec3(value: Vec3 | null | undefined): value is Vec3 {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))
  );
}
