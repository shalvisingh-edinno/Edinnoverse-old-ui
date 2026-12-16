import { useCallback, useRef, useState } from 'react';

export type ObstacleType = 'rock' | 'boulder' | 'debris' | 'astronaut';

export interface MarsObstacle {
  id: string;
  type: ObstacleType;
  x: number;
  z: number;
  scale: number;
}

export interface RoverState {
  x: number;
  z: number;
  heading: number;
  speed: number;
}

/** Curiosity rover footprint on the moon surface. */
export const ROVER_RADIUS = 1.35;
/** Keep rover + placements on the single moon crater. */
export const MOON_PLAY_RADIUS = 40;

let obstacleId = 0;

/** Half-extents on XZ — aligned with fitted GLB sizes in MarsEnvironment. */
export function obstacleHalfExtents(o: Pick<MarsObstacle, 'type' | 'scale'>): { hx: number; hz: number } {
  const s = o.scale;
  switch (o.type) {
    case 'boulder':
      return { hx: 1.5 * s, hz: 1.5 * s };
    case 'debris':
      return { hx: 1.1 * s, hz: 0.9 * s };
    case 'astronaut':
      return { hx: 0.45 * s, hz: 0.45 * s };
    default:
      return { hx: 0.9 * s, hz: 0.9 * s };
  }
}

export function resolveRoverCollision(
  x: number,
  z: number,
  obstacles: MarsObstacle[],
  radius = ROVER_RADIUS,
): { x: number; z: number; colliding: boolean } {
  let px = x;
  let pz = z;
  let colliding = false;

  for (let pass = 0; pass < 3; pass += 1) {
    let hitThisPass = false;
    for (const o of obstacles) {
      const { hx, hz } = obstacleHalfExtents(o);
      const minX = o.x - hx - radius;
      const maxX = o.x + hx + radius;
      const minZ = o.z - hz - radius;
      const maxZ = o.z + hz + radius;
      if (px <= minX || px >= maxX || pz <= minZ || pz >= maxZ) continue;

      colliding = true;
      hitThisPass = true;
      const penLeft = px - minX;
      const penRight = maxX - px;
      const penNear = pz - minZ;
      const penFar = maxZ - pz;
      const minPen = Math.min(penLeft, penRight, penNear, penFar);
      const eps = 0.02;
      if (minPen === penLeft) px = minX - eps;
      else if (minPen === penRight) px = maxX + eps;
      else if (minPen === penNear) pz = minZ - eps;
      else pz = maxZ + eps;
    }
    if (!hitThisPass) break;
  }

  return { x: px, z: pz, colliding };
}

function clampToBounds(x: number, z: number, bound = MOON_PLAY_RADIUS): { x: number; z: number; hitBound: boolean } {
  const r = Math.hypot(x, z);
  if (r <= bound) return { x, z, hitBound: false };
  const s = bound / r;
  return { x: x * s, z: z * s, hitBound: true };
}

export function useMarsRoverSim() {
  const [rover, setRover] = useState<RoverState>({ x: 0, z: 6, heading: 0, speed: 0 });
  const [obstacles, setObstacles] = useState<MarsObstacle[]>([]);
  const [activeTool, setActiveTool] = useState<ObstacleType | null>(null);
  const [playing, setPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);

  const phaseRef = useRef<'drive' | 'stop' | 'turn'>('drive');
  const scanDirRef = useRef(1);
  const stopTimerRef = useRef(0);
  const turnAccumRef = useRef(0);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const obstaclesRef = useRef(obstacles);
  obstaclesRef.current = obstacles;

  const placeObstacle = useCallback((x: number, z: number, type: ObstacleType) => {
    if (Math.hypot(x, z) > MOON_PLAY_RADIUS) return;
    const scale = type === 'boulder' ? 1.25 : type === 'astronaut' ? 0.95 : 1;
    obstacleId += 1;
    setObstacles((prev) => [...prev, { id: `obs_${obstacleId}`, type, x, z, scale }]);
  }, []);

  const handleTerrainClick = useCallback(
    (x: number, z: number) => {
      setActiveTool((tool) => {
        if (tool) placeObstacle(x, z, tool);
        return null;
      });
    },
    [placeObstacle],
  );

  const resetMission = useCallback(() => {
    setRover({ x: 0, z: 6, heading: 0, speed: 0 });
    setObstacles([]);
    phaseRef.current = 'drive';
    stopTimerRef.current = 0;
    turnAccumRef.current = 0;
    setPlaying(true);
  }, []);

  const tick = useCallback((dt: number, shouldStop: boolean, speedMul: number) => {
    if (!playingRef.current) return;

    const obstacles = obstaclesRef.current;

    setRover((prev) => {
      const separated = resolveRoverCollision(prev.x, prev.z, obstacles);
      const blocked = shouldStop || separated.colliding;

      if (blocked) {
        if (phaseRef.current === 'drive') {
          phaseRef.current = 'stop';
          stopTimerRef.current = 0;
          return { ...prev, x: separated.x, z: separated.z, speed: 0 };
        }
        if (phaseRef.current === 'stop') {
          stopTimerRef.current += dt;
          if (stopTimerRef.current > 0.55) {
            phaseRef.current = 'turn';
            turnAccumRef.current = 0;
            scanDirRef.current = Math.random() > 0.5 ? 1 : -1;
          }
          return { ...prev, x: separated.x, z: separated.z, speed: 0 };
        }
        const step = dt * 1.9;
        turnAccumRef.current += step;
        if (turnAccumRef.current >= Math.PI * 0.55) turnAccumRef.current = 0;
        const heading = prev.heading + scanDirRef.current * step;
        const afterTurn = resolveRoverCollision(separated.x, separated.z, obstacles);
        return { x: afterTurn.x, z: afterTurn.z, heading, speed: 0 };
      }

      phaseRef.current = 'drive';
      turnAccumRef.current = 0;

      const speed = 2.8 * speedMul;
      const tryX = separated.x + Math.sin(prev.heading) * speed * dt;
      const tryZ = separated.z + Math.cos(prev.heading) * speed * dt;
      const hit = resolveRoverCollision(tryX, tryZ, obstacles);
      let nx = hit.x;
      let nz = hit.z;
      let heading = prev.heading;

      if (hit.colliding) {
        const slideX = resolveRoverCollision(tryX, separated.z, obstacles);
        const slideZ = resolveRoverCollision(separated.x, tryZ, obstacles);
        if (!slideX.colliding) {
          nx = slideX.x;
          nz = slideX.z;
        } else if (!slideZ.colliding) {
          nx = slideZ.x;
          nz = slideZ.z;
        } else {
          phaseRef.current = 'stop';
          stopTimerRef.current = 0;
          return { x: separated.x, z: separated.z, heading, speed: 0 };
        }
      }

      const clamped = clampToBounds(nx, nz);
      if (clamped.hitBound) heading += Math.PI * 0.45;
      const finalPos = resolveRoverCollision(clamped.x, clamped.z, obstacles);
      if (finalPos.colliding) {
        phaseRef.current = 'stop';
        stopTimerRef.current = 0;
        return { x: finalPos.x, z: finalPos.z, heading, speed: 0 };
      }
      return { x: finalPos.x, z: finalPos.z, heading, speed };
    });
  }, []);

  return {
    rover,
    obstacles,
    activeTool,
    setActiveTool,
    playing,
    setPlaying,
    simSpeed,
    setSimSpeed,
    handleTerrainClick,
    resetMission,
    tick,
  };
}
