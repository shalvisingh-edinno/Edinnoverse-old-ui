import type { Vec3 } from './three/types';

/**
 * Fan Arduino pin labels away from the board edge and stagger them vertically
 * so adjacent pins (e.g. 5V, GND, GND) do not overlap in the HTML overlay.
 */
export function computeArduinoPinLabelOffsets(
  pins: Record<string, Vec3>,
  visibleIds: Iterable<string>,
  options?: {
    /** Horizontal push from the pin (default 0.78). Use ~0.4 for tighter labs. */
    fanX?: number;
    /** Base height above the pin (default 0.95). */
    baseY?: number;
    /** Vertical stagger between labels (default auto). */
    yStep?: number;
  },
): Record<string, Vec3> {
  const items = Array.from(visibleIds)
    .filter((id) => pins[id])
    .map((id) => ({ id, pos: pins[id]! }));

  if (items.length === 0) return {};

  const xs = items.map((item) => item.pos[0]);
  const midX = (Math.min(...xs) + Math.max(...xs)) / 2;

  const left = items
    .filter((item) => item.pos[0] < midX)
    .sort((a, b) => b.pos[2] - a.pos[2] || a.pos[1] - b.pos[1]);
  const right = items
    .filter((item) => item.pos[0] >= midX)
    .sort((a, b) => b.pos[2] - a.pos[2] || a.pos[1] - b.pos[1]);

  const offsets: Record<string, Vec3> = {};
  const fanDist = options?.fanX ?? 0.78;
  const baseY = options?.baseY ?? 0.95;

  const assignGroup = (group: typeof items, side: 'left' | 'right') => {
    const count = group.length;
    if (count === 0) return;

    const fanX = side === 'left' ? -fanDist : fanDist;
    const yStep =
      options?.yStep ?? Math.max(0.52, Math.min(0.68, 3.2 / count));

    group.forEach((item, index) => {
      const y = baseY + (index - (count - 1) / 2) * yStep;
      const zigzagX = (index % 2 === 0 ? 0.12 : -0.06) * (side === 'left' ? -1 : 1);
      offsets[item.id] = [fanX + zigzagX, y, 0];
    });
  };

  assignGroup(left, 'left');
  assignGroup(right, 'right');

  return offsets;
}
