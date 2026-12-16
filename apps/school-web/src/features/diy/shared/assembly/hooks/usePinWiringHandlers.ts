'use client';

import { useMemo } from 'react';
import { useWiringLabSession } from '../wiringLabSession';

export interface PinWiringConfig {
  correctConnections: Record<string, string>;
  termMeta: Record<string, { label: string; color: string }>;
  pinMeta: Record<string, { label: string; color: string }>;
  totalConnections: number;
}

/** Pin is complete only when every terminal that should land on it is wired. */
export function buildCompletedPins(
  connections: Record<string, string>,
  correctConnections: Record<string, string>,
): Set<string> {
  const requiredByPin = new Map<string, string[]>();
  for (const [term, pin] of Object.entries(correctConnections)) {
    const list = requiredByPin.get(pin) ?? [];
    list.push(term);
    requiredByPin.set(pin, list);
  }
  const completed = new Set<string>();
  for (const [pin, terms] of requiredByPin) {
    if (terms.every((t) => connections[t] === pin)) completed.add(pin);
  }
  return completed;
}

export function usePinWiringHandlers(
  config: PinWiringConfig,
  onStatus: (msg: string, ok: boolean) => void,
) {
  const { selected, setSelected, connections, setConnections } = useWiringLabSession();
  const { correctConnections, termMeta, pinMeta } = config;
  const totalConnections = Object.keys(correctConnections).length;

  const handlePin = (pinId: string) => {
    if (!selected) {
      onStatus('Step 1: click a glowing terminal on a component first.', false);
      return;
    }
    if (correctConnections[selected] === pinId) {
      const next = { ...connections, [selected]: pinId };
      setConnections(next);
      const requiredOnPin = Object.entries(correctConnections)
        .filter(([, p]) => p === pinId)
        .map(([t]) => t);
      const doneOnPin = requiredOnPin.filter((t) => next[t] === pinId).length;
      const pinComplete = doneOnPin === requiredOnPin.length;
      const pinLabel = pinMeta[pinId].label;
      if (requiredOnPin.length > 1 && !pinComplete) {
        onStatus(
          `✓ ${termMeta[selected].label} → ${pinLabel} (${doneOnPin}/${requiredOnPin.length} on ${pinLabel}). Keep wiring this pin. (${Object.keys(next).length}/${totalConnections})`,
          true,
        );
      } else {
        onStatus(
          `✓ ${termMeta[selected].label} → ${pinLabel} connected! (${Object.keys(next).length}/${totalConnections})`,
          true,
        );
      }
      setSelected(null);
    } else {
      onStatus(
        `✗ ${termMeta[selected].label} does not go to ${pinMeta[pinId].label}. Try the glowing pin.`,
        false,
      );
    }
  };

  const handleTerminal = (termId: string) => {
    if (connections[termId]) {
      onStatus(`${termMeta[termId].label} is already connected.`, true);
      return;
    }
    setSelected(termId);
    onStatus(
      `${termMeta[termId].label} selected — now click the correct Arduino pin on the board.`,
      true,
    );
  };

  const completedPins = useMemo(
    () => buildCompletedPins(connections, correctConnections),
    [connections, correctConnections],
  );

  return {
    handlePin,
    handleTerminal,
    selected,
    connections,
    doneCount: Object.keys(connections).length,
    /** Any pin that has at least one wire (legacy — greens too early for shared rails). */
    usedPins: new Set(Object.values(connections)),
    /** Pin is green only when all required terminals for that pin are wired. */
    completedPins,
  };
}
