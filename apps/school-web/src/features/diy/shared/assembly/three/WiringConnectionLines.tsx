'use client';

import type { Vec3 } from './types';
import { isValidVec3 } from '../wiringConnectionUtils';
import { WiringWire } from './WiringWire';

interface WiringConnectionLinesProps {
  connections: Record<string, string>;
  terms: Record<string, Vec3 | undefined>;
  pins: Record<string, Vec3 | undefined>;
  wireColors: Record<string, string>;
}

export function WiringConnectionLines({
  connections,
  terms,
  pins,
  wireColors,
}: WiringConnectionLinesProps) {
  return (
    <>
      {Object.entries(connections).map(([termId, pinId]) => {
        const from = terms[termId];
        const to = pins[pinId];
        if (!isValidVec3(from) || !isValidVec3(to)) return null;

        return (
          <WiringWire
            key={termId}
            from={from}
            to={to}
            color={wireColors[termId] ?? '#ffffff'}
          />
        );
      })}
    </>
  );
}
