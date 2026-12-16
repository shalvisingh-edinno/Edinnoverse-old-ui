'use client';

import type { ReactNode } from 'react';
import type { FigmaHomeStyle } from '@/lib/figma-domain-design';

interface Point {
  x: number;
  y: number;
}

/** Smooth curve through the node centres (Catmull-Rom → cubic Bézier). */
function curveThrough(points: Point[]) {
  if (points.length === 0) return { d: '', segments: [] as Point[][] };
  if (points.length === 1) return { d: `M ${points[0].x} ${points[0].y}`, segments: [] as Point[][] };
  const segments: Point[][] = [];
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`;
    segments.push([p1, c1, c2, p2]);
  }
  return { d, segments };
}

function bezierAt([p0, p1, p2, p3]: Point[], t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** First part (0 → t) of a cubic Bézier segment (de Casteljau). */
function splitBezier([p0, p1, p2, p3]: Point[], t: number): Point[] {
  const q0 = lerp(p0, p1, t);
  const q1 = lerp(p1, p2, t);
  const q2 = lerp(p2, p3, t);
  const r0 = lerp(q0, q1, t);
  const r1 = lerp(q1, q2, t);
  return [p0, q0, r0, lerp(r0, r1, t)];
}

function bezierAngle([p0, p1, p2, p3]: Point[], t: number): number {
  const u = 1 - t;
  const dx = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const dy = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/** Puffy cloud (Figma aerospace journey) — circles over a flat base. */
function Cloud({ x, y, w }: { x: number; y: number; w: number }) {
  const h = w * 0.42;
  return (
    <g transform={`translate(${x} ${y})`} filter="url(#fg-cloud-shadow)">
      <ellipse cx={w * 0.5} cy={h * 0.78} rx={w * 0.5} ry={h * 0.24} fill="url(#fg-cloud-fill)" />
      <circle cx={w * 0.28} cy={h * 0.62} r={h * 0.32} fill="url(#fg-cloud-fill)" />
      <circle cx={w * 0.5} cy={h * 0.45} r={h * 0.45} fill="url(#fg-cloud-fill)" />
      <circle cx={w * 0.72} cy={h * 0.6} r={h * 0.34} fill="url(#fg-cloud-fill)" />
    </g>
  );
}

/** Grass tuft standing on the trail edge. */
function Grass({ x, y, angle }: { x: number; y: number; angle: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`} strokeLinecap="round">
      <path d="M0 1 C -1 -5 -2 -8 0 -11" stroke="#7EA356" strokeWidth="1.5" fill="none" />
      <path d="M0 1 C 2 -4 3 -7 1 -10" stroke="#9BB86A" strokeWidth="1.4" fill="none" />
      <path d="M0 1 C -3 -3 -4 -6 -2 -9" stroke="#6B8C48" strokeWidth="1.3" fill="none" />
    </g>
  );
}

const DEFENCE_ASSET = '/figma-assets/domains/defence';
/**
 * Gentle centre line measured on the defence journey screenshot (954×130).
 * Values are the dirt midline in that frame; the wave only travels ~36px.
 */
const TRAIL_REF: [number, number][] = [
  [0, 50],
  [0.08, 50],
  [0.14, 52],
  [0.2, 55],
  [0.24, 70],
  [0.3, 82],
  [0.38, 84],
  [0.44, 72],
  [0.5, 59],
  [0.58, 58],
  [0.64, 66],
  [0.7, 84],
  [0.78, 86],
  [0.84, 74],
  [0.9, 54],
  [1, 46],
];
const TRAIL_BASE = 78;
const TRAIL_SCALE = 1.35;
const TRAIL_HALF = 32;

function trailRefY(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  let index = 0;
  while (index < TRAIL_REF.length - 2 && TRAIL_REF[index + 1][0] < clamped) index += 1;
  const [t0, y0] = TRAIL_REF[index];
  const [t1, y1] = TRAIL_REF[index + 1];
  const span = t1 - t0 || 1;
  return y0 + ((clamped - t0) / span) * (y1 - y0);
}

/** Y of the dirt-path centre for a 0–1 position along the journey. */
export function defenceTrailCenterY(widthFraction: number): number {
  return TRAIL_BASE + (trailRefY(widthFraction) - 50) * TRAIL_SCALE;
}

function trailRibbon(width: number, half: number): string {
  const steps = 72;
  const upper: string[] = [];
  const lower: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = t * width;
    const y = defenceTrailCenterY(t);
    const ahead = Math.min(1, t + 0.012);
    const angle = Math.atan2(defenceTrailCenterY(ahead) - y, (ahead - t) * width || 1);
    const nx = Math.cos(angle + Math.PI / 2);
    const ny = Math.sin(angle + Math.PI / 2);
    const wobble = Math.sin(i * 1.35) * 2.4 + Math.sin(i * 0.47) * 1.6;
    const up = half + wobble;
    const down = half - wobble * 0.7;
    upper.push(`${(x + nx * up).toFixed(1)} ${(y + ny * up).toFixed(1)}`);
    lower.push(`${(x - nx * down).toFixed(1)} ${(y - ny * down).toFixed(1)}`);
  }
  return `M ${upper[0]} L ${upper.slice(1).join(' L ')} L ${[...lower].reverse().join(' L ')} Z`;
}

function trailSlice(width: number, t0: number, t1: number): string {
  const steps = 28;
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const t = t0 + (t1 - t0) * (i / steps);
    d += `${i === 0 ? 'M' : 'L'} ${(t * width).toFixed(1)} ${defenceTrailCenterY(t).toFixed(1)} `;
  }
  return d;
}

const TRAIL_PROPS: { t: number; dy: number; src: string; width: number }[] = [
  { t: 0.23, dy: 4, src: `${DEFENCE_ASSET}/rock-pale.png`, width: 26 },
  { t: 0.3, dy: -38, src: `${DEFENCE_ASSET}/rock-jagged.png`, width: 20 },
  { t: 0.43, dy: 0, src: `${DEFENCE_ASSET}/logs.png`, width: 36 },
  { t: 0.69, dy: 0, src: `${DEFENCE_ASSET}/zigzag.png`, width: 28 },
  { t: 0.81, dy: 6, src: `${DEFENCE_ASSET}/rock-round.png`, width: 18 },
];

const TRAIL_GRASS = [0.06, 0.14, 0.2, 0.28, 0.36, 0.46, 0.54, 0.62, 0.74, 0.82, 0.9, 0.97];

/**
 * Defence chapter journey: the exported torn dirt trail, dashed centre,
 * grass, and the rock / log / barricade sprites from the Figma frame.
 */
function DefenceTrail({
  points,
  width,
  height,
  progress = [],
}: {
  points: Point[];
  width: number;
  height: number;
  progress?: number[];
}) {
  if (!width || points.length === 0) return null;
  const count = points.length;
  const pct = (i: number) => Math.max(0, Math.min(100, progress[i] ?? 0)) / 100;
  const span = (i: number) => {
    const t0 = (i + 0.5) / count;
    const t1 = i < count - 1 ? (i + 1.5) / count : Math.min(1, t0 + 0.08);
    return [t0, t1] as const;
  };
  const covered = points
    .map((_, i) => {
      const amount = pct(i);
      if (amount <= 0) return null;
      const [t0, t1] = span(i);
      return trailSlice(width, t0, t0 + (t1 - t0) * amount);
    })
    .filter((path): path is string => Boolean(path));

  const edge = trailRibbon(width, TRAIL_HALF + 5);
  const body = trailRibbon(width, TRAIL_HALF);
  return (
    <>
      <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={width} height={height} aria-hidden>
        <path d={edge} fill="#B7A56E" />
        <path d={body} fill="#C4B484" />
        {covered.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#8FA45A" strokeOpacity={0.4} strokeWidth={TRAIL_HALF * 2 - 8} strokeLinecap="round" />
        ))}
        <path d={trailSlice(width, 0, 1)} fill="none" stroke="#B0A375" strokeWidth={2} strokeLinecap="round" strokeDasharray="7 9" />
        {covered.map((d, i) => (
          <path key={`dash-${i}`} d={d} fill="none" stroke="#5E7C3A" strokeWidth={2.2} strokeLinecap="round" strokeDasharray="7 9" />
        ))}
        {TRAIL_GRASS.map((t, index) => {
          const side = index % 2 === 0 ? -1 : 1;
          const y = defenceTrailCenterY(t) + side * (TRAIL_HALF + 8);
          return <Grass key={t} x={t * width} y={y} angle={side < 0 ? 0 : 180} />;
        })}
      </svg>
      {TRAIL_PROPS.map((prop) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={prop.src}
          src={prop.src}
          alt=""
          aria-hidden
          className="pointer-events-none absolute max-w-none select-none"
          style={{
            left: prop.t * width,
            top: defenceTrailCenterY(prop.t) + prop.dy,
            width: prop.width,
            height: 'auto',
            transform: 'translate(-50%, -50%)',
          }}
        />
      ))}
    </>
  );
}

/** Cloud layout measured on the Figma Aerospace frame (panel 1320 wide). */
const CLOUDS = [
  { x: 4, y: -14, w: 244 },
  { x: 424, y: -12, w: 140 },
  { x: 974, y: -12, w: 140 },
  { x: 124, y: 112, w: 190 },
  { x: 674, y: 112, w: 190 },
  { x: 1224, y: 112, w: 140 },
];

/**
 * The journey path behind the chapter nodes, per domain:
 * road (Mobility, CSS) · exported strip (Agritech field / Defence trail) ·
 * circuit lines (Smart Infra, Health, AI & IT) · dashed flight line + clouds
 * (Aerospace). Drawn in px from the measured column centres, so it passes
 * through every node for any chapter count.
 */
function JourneyArtBase({
  home,
  width,
  centers,
  progress = [],
}: {
  home: FigmaHomeStyle;
  width: number;
  centers: number[];
  progress?: number[];
}) {
  const art = home.art;
  const height = home.trackHeight;
  const points = journeyPoints(home, width, centers);
  if (!width || points.length === 0) return null;

  if (art.kind === 'road') {
    // Figma Mobility road: layered bands (shadow #8F7052 @ 6 %, edge #E0C6A5,
    // shoulder #FFF4DC, asphalt #D8CAB9) through the nodes, from chapter 01 to
    // just past the last chapter, with a dashed cream centre line.
    // Each chapter owns the stretch from its node to the next one; that stretch
    // fills in by the chapter's completion, and the car rides the current one.
    const last = points[points.length - 1];
    const tailEnd = { x: last.x + 30, y: last.y };
    const { d: curve, segments } = curveThrough(points);
    const d = points.length > 1 ? `${curve} L ${tailEnd.x} ${tailEnd.y}` : `M ${last.x} ${last.y} L ${tailEnd.x} ${tailEnd.y}`;
    const stretches: Point[][] = [
      ...segments,
      [last, lerp(last, tailEnd, 1 / 3), lerp(last, tailEnd, 2 / 3), tailEnd],
    ];
    const pct = (i: number) => Math.max(0, Math.min(100, progress[i] ?? 0)) / 100;
    const toPath = ([p0, p1, p2, p3]: Point[]) => `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y} ${p2.x} ${p2.y} ${p3.x} ${p3.y}`;
    const filled = stretches
      .map((stretch, i) => (pct(i) > 0 ? toPath(splitBezier(stretch, pct(i))) : null))
      .filter((path): path is string => Boolean(path));

    return (
      <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={width} height={height} aria-hidden>
        <path d={d} transform="translate(0 4)" fill="none" stroke="#8F7052" strokeOpacity={0.08} strokeWidth={70} />
        <path d={d} fill="none" stroke="#E0C6A5" strokeWidth={64} />
        <path d={d} fill="none" stroke="#FFF4DC" strokeWidth={61} />
        <path d={d} transform="translate(0 1.5)" fill="none" stroke="#D8CAB9" strokeWidth={56} />
        {/* covered distance — warm tint over the asphalt */}
        {filled.map((path, i) => (
          <path key={i} d={path} transform="translate(0 1.5)" fill="none" stroke="#F5A867" strokeOpacity={0.62} strokeWidth={56} />
        ))}
        <path
          d={d}
          transform="translate(0 1.5)"
          fill="none"
          stroke="#F6EEE2"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray="12 14"
          opacity={0.95}
        />
        {filled.map((path, i) => (
          <path key={`line-${i}`} d={path} transform="translate(0 1.5)" fill="none" stroke="#F28A36" strokeWidth={3} strokeLinecap="round" />
        ))}
      </svg>
    );
  }

  if (art.kind === 'trail') {
    return <DefenceTrail points={points} width={width} height={height} progress={progress} />;
  }

  if (art.kind === 'image') {
    const left = points[0].x + art.left;
    const right = points[points.length - 1].x + art.right;
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={art.src}
        alt=""
        aria-hidden
        className="pointer-events-none absolute max-w-none select-none"
        style={{
          left,
          top: home.nodeTop + art.top,
          width: Math.max(0, right - left),
          height: art.height,
          objectFit: 'fill',
        }}
      />
    );
  }

  if (art.kind === 'sky') {
    const { d } = curveThrough(points);
    const scale = width / 1320;
    return (
      <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={width} height={height} aria-hidden>
        <defs>
          <linearGradient id="fg-cloud-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E9F4FC" />
          </linearGradient>
          <filter id="fg-cloud-shadow" x="-20%" y="-20%" width="140%" height="160%">
            <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#5B9CCB" floodOpacity="0.16" />
          </filter>
        </defs>
        {CLOUDS.map((cloud, i) => (
          <Cloud key={i} x={cloud.x * scale} y={cloud.y} w={cloud.w * Math.max(0.75, Math.min(1.15, scale))} />
        ))}
        <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={3} strokeDasharray="7 7" strokeLinecap="round" opacity={0.95} />
      </svg>
    );
  }

  // circuit
  const first = points[0];
  const last = points[points.length - 1];
  const lead: Point[] = [{ x: Math.max(8, first.x - 90), y: first.y + 22 }];
  const { d, segments } = curveThrough([...lead, ...points, { x: Math.min(width - 8, last.x + 70), y: last.y - 18 }]);
  const pathSegments = segments.slice(1, segments.length - 1);
  const beads: Point[] = [];
  pathSegments.forEach((seg) => [0.22, 0.5, 0.78].forEach((t) => beads.push(bezierAt(seg, t))));
  const branches = pathSegments.flatMap((seg, i) => {
    const a = bezierAt(seg, 0.32);
    const b = bezierAt(seg, 0.7);
    const up = art.branchUp === true;
    return [
      { from: a, dir: up || i % 2 === 0 ? -1 : 1, len: 46 + (i % 3) * 8 },
      { from: b, dir: up || i % 2 !== 0 ? -1 : 1, len: 38 + ((i + 1) % 3) * 8 },
    ];
  });
  const elbow = art.branchEnd === 'circle' || art.branchUp === true;

  return (
    <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={width} height={height} aria-hidden>
      {branches.map(({ from, dir, len }, i) => {
        const endY = Math.max(6, Math.min(height - 6, from.y + dir * len));
        const endX = elbow ? from.x + (i % 2 === 0 ? 18 : -18) : from.x + (i % 2 === 0 ? 6 : -6);
        const pathD = elbow
          ? `M ${from.x} ${from.y} L ${from.x} ${endY} L ${endX} ${endY}`
          : `M ${from.x} ${from.y} L ${endX} ${endY}`;
        return (
          <g key={i}>
            <path d={pathD} fill="none" stroke={art.branch} strokeWidth={1.4} strokeLinejoin="round" />
            {art.branchEnd === 'square' ? (
              <rect x={endX - 3.5} y={endY - 3.5} width={7} height={7} rx={1.2} fill="#FFFFFF" stroke={art.branch} strokeWidth={1.4} />
            ) : (
              <circle cx={endX} cy={endY} r={3.4} fill="#FFFFFF" stroke={art.branch} strokeWidth={1.4} />
            )}
          </g>
        );
      })}
      {art.glow ? <path d={d} fill="none" stroke={art.glow} strokeWidth={art.bandWidth + 10} strokeLinecap="round" /> : null}
      <path d={d} fill="none" stroke={art.band} strokeWidth={art.bandWidth} strokeLinecap="round" />
      {art.double > 0 ? (
        <>
          <path d={d} transform={`translate(0 ${-art.double / 2})`} fill="none" stroke={art.line} strokeWidth={art.lineWidth} strokeLinecap="round" />
          <path d={d} transform={`translate(0 ${art.double / 2})`} fill="none" stroke={art.line} strokeWidth={art.lineWidth} strokeLinecap="round" />
        </>
      ) : (
        <path d={d} fill="none" stroke={art.line} strokeWidth={art.lineWidth} strokeLinecap="round" />
      )}
      {beads.map((p, i) =>
        art.bead === 'diamond' ? (
          <rect
            key={i}
            x={p.x - 3.5}
            y={p.y - 3.5}
            width={7}
            height={7}
            transform={`rotate(45 ${p.x} ${p.y})`}
            fill="#FFFFFF"
            stroke={art.beadColor}
            strokeWidth={1.4}
          />
        ) : (
          <circle key={i} cx={p.x} cy={p.y} r={3} fill="#FFFFFF" stroke={art.beadColor} strokeWidth={1.4} />
        ),
      )}
    </svg>
  );
}


/** Chapter stretches: node i → node i+1 (Bézier), last chapter → a short tail. */
function buildStretches(points: Point[]): Point[][] {
  const last = points[points.length - 1];
  const tailEnd = { x: last.x + 30, y: last.y };
  return [...curveThrough(points).segments, [last, lerp(last, tailEnd, 1 / 3), lerp(last, tailEnd, 2 / 3), tailEnd]];
}

const toPath = ([p0, p1, p2, p3]: Point[]) => `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y} ${p2.x} ${p2.y} ${p3.x} ${p3.y}`;

function journeyPoints(home: FigmaHomeStyle, width: number, centers: number[]): Point[] {
  return centers.map((x, i) => ({
    x,
    y:
      home.art.kind === 'trail'
        ? defenceTrailCenterY(width ? x / width : 0)
        : home.nodeTop + home.nodeOffsets[i % home.nodeOffsets.length],
  }));
}

/** Circuit wires use a lead-in and a tail, so chapter stretches follow that same curve. */
function circuitChapterStretches(points: Point[], width: number): Point[][] {
  if (points.length === 0) return [];
  const first = points[0];
  const last = points[points.length - 1];
  const lead = { x: Math.max(8, first.x - 90), y: first.y + 22 };
  const end = { x: Math.min(width - 8, last.x + 70), y: last.y - 18 };
  return curveThrough([lead, ...points, end]).segments.slice(1);
}

export interface JourneyRider {
  node: ReactNode;
  /** Visual width (px) — keeps the rider clear of the round nodes. */
  width: number;
  /** Tilt with the path (vehicles). */
  rotate: boolean;
  /** 0.5 = centred on the path; ~0.9 = standing on it. */
  anchorY: number;
  /** Which side of the current chapter the marker stands on. */
  side?: 'left' | 'right';
}

/**
 * Journey path + progress. Each chapter owns the stretch from its node to the
 * next; that stretch fills by the chapter's completion in the domain's style,
 * and the domain marker ("You are here") rides the current chapter's stretch.
 */
export function JourneyArt({
  home,
  width,
  centers,
  progress = [],
  currentIndex = -1,
  rider,
}: {
  home: FigmaHomeStyle;
  width: number;
  centers: number[];
  /** Completion (0–100) per chapter. */
  progress?: number[];
  /** "You are here" chapter index. */
  currentIndex?: number;
  rider?: JourneyRider | null;
}) {
  const height = home.trackHeight;
  const points = journeyPoints(home, width, centers);
  if (!width || points.length === 0) return null;

  const art = home.art;
  const stretches = art.kind === 'circuit' ? circuitChapterStretches(points, width) : buildStretches(points);
  const pct = (i: number) => Math.max(0, Math.min(100, progress[i] ?? 0)) / 100;
  const filled = stretches
    .map((stretch, i) => (pct(i) > 0 ? toPath(splitBezier(stretch, pct(i))) : null))
    .filter((path): path is string => Boolean(path));

  let overlay: ReactNode = null;
  if (art.kind !== 'road' && art.kind !== 'trail' && filled.length > 0) {
    const c = home.nodeCurrent;
    overlay = (
      <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={width} height={height} aria-hidden>
        {filled.map((path, i) =>
          art.kind === 'circuit' ? (
            <g key={i}>
              <path d={path} fill="none" stroke={c} strokeOpacity={0.55} strokeWidth={art.bandWidth + 6} strokeLinecap="round" />
              {art.double > 0 ? (
                <>
                  <path d={path} transform={`translate(0 ${-art.double / 2})`} fill="none" stroke={c} strokeWidth={art.lineWidth + 1.4} strokeLinecap="round" />
                  <path d={path} transform={`translate(0 ${art.double / 2})`} fill="none" stroke={c} strokeWidth={art.lineWidth + 1.4} strokeLinecap="round" />
                </>
              ) : (
                <path d={path} fill="none" stroke={c} strokeWidth={Math.max(4, art.lineWidth + 2)} strokeLinecap="round" />
              )}
            </g>
          ) : art.kind === 'sky' ? (
            <g key={i}>
              <path d={path} fill="none" stroke={c} strokeOpacity={0.35} strokeWidth={14} strokeLinecap="round" />
              <path d={path} fill="none" stroke={c} strokeWidth={6} strokeLinecap="round" />
            </g>
          ) : (
            <g key={i}>
              <path d={path} fill="none" stroke={c} strokeOpacity={0.45} strokeWidth={32} strokeLinecap="round" />
              <path d={path} fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={8} strokeLinecap="round" />
              <path d={path} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />
            </g>
          ),
        )}
      </svg>
    );
  }

  // Rider: on the current chapter's stretch at its progress, kept clear of the nodes.
  let riderEl: ReactNode = null;
  if (art.kind === 'trail' && rider && currentIndex >= 0 && currentIndex < points.length) {
    const count = points.length;
    const t0 = (currentIndex + 0.5) / count;
    const t1 = currentIndex < count - 1 ? (currentIndex + 1.5) / count : Math.min(1, t0 + 0.08);
    const x0 = t0 * width;
    const x1 = t1 * width;
    const minX = x0 + 26 + rider.width / 2;
    const maxX = Math.max(minX, x1 - 26 - rider.width / 2);
    const wantX = x0 + (x1 - x0) * pct(currentIndex);
    const x = Math.max(minX, Math.min(maxX, wantX));
    const y = defenceTrailCenterY(x / width);
    riderEl = (
      <div
        className="pointer-events-none absolute left-0 top-0"
        style={{ transform: `translate(${x}px, ${y}px) translate(-50%, -${rider.anchorY * 100}%)` }}
        aria-hidden
      >
        {rider.node}
      </div>
    );
  } else if (rider && currentIndex >= 0 && currentIndex < points.length) {
    const stretch = stretches[currentIndex];
    const from = stretch[0].x;
    const to = currentIndex < points.length - 1 ? stretch[3].x : from + 44;
    const besideLeft = (nodeX: number) => nodeX - 29 - rider.width / 2 - 36;
    const minX = rider.side === 'left' ? besideLeft(from) : from + 32 + rider.width / 2;
    const maxX = rider.side === 'left'
      ? Math.max(minX, besideLeft(to))
      : Math.max(minX, to - 32 - rider.width / 2);
    const wantX = rider.side === 'left'
      ? minX + (maxX - minX) * pct(currentIndex)
      : from + (stretch[3].x - from) * pct(currentIndex);
    const x = Math.max(minX, Math.min(maxX, wantX));
    let lo = 0;
    let hi = 1;
    for (let k = 0; k < 24; k += 1) {
      const mid = (lo + hi) / 2;
      if (bezierAt(stretch, mid).x < x) lo = mid;
      else hi = mid;
    }
    const t = (lo + hi) / 2;
    const onStretch = bezierAt(stretch, t);
    // A marker that stands left of the chapter is before this stretch starts.
    const at = x < from - 1 ? { x, y: points[currentIndex].y } : { x, y: onStretch.y };
    const angle = rider.rotate ? bezierAngle(stretch, t) : 0;
    riderEl = (
      <div
        className="pointer-events-none absolute left-0 top-0 z-20"
        style={{ transform: `translate(${at.x}px, ${at.y}px) translate(-50%, -${rider.anchorY * 100}%) rotate(${angle}deg)` }}
        aria-hidden
      >
        {rider.node}
      </div>
    );
  }

  return (
    <>
      <JourneyArtBase home={home} width={width} centers={centers} progress={progress} />
      {overlay}
      {riderEl}
    </>
  );
}

/** Rocket marker (Aerospace "You are here"). */
export function RocketMarker() {
  return (
    <svg viewBox="0 0 64 64" className="h-[120px] w-[120px]" aria-hidden>
      <g transform="rotate(45 32 32)">
        <path d="M32 6c7 6 10 15 10 25v13H22V31c0-10 3-19 10-25z" fill="#FFFFFF" stroke="#2E7FB8" strokeWidth="2" />
        <circle cx="32" cy="26" r="5" fill="#7CC4F0" stroke="#2E7FB8" strokeWidth="2" />
        <path d="M22 36l-7 9v6l7-4zM42 36l7 9v6l-7-4z" fill="#3A8FD0" />
        <path d="M27 44h10l-2 10h-6z" fill="#F7A23B" />
        <path d="M29 54h6l-3 6z" fill="#FFD36B" />
      </g>
    </svg>
  );
}

/** Tank marker (Defence "You are here") — sits on the dirt trail beside the current chapter. */
export function TankMarker() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/figma-assets/domains/defence/tank.png" alt="" className="h-auto w-[124px] max-w-none" />
  );
}
