'use client';

export type DiyPerformanceTier = 'high' | 'medium' | 'low';

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

function readHints(): { mem?: number; cores: number; saveData: boolean; slowNet: boolean } {
  if (typeof navigator === 'undefined') {
    return { cores: 4, saveData: false, slowNet: false };
  }
  const nav = navigator as NavigatorHints;
  const effective = nav.connection?.effectiveType ?? '';
  return {
    mem: nav.deviceMemory,
    cores: nav.hardwareConcurrency ?? 4,
    saveData: Boolean(nav.connection?.saveData),
    slowNet: effective === '2g' || effective === 'slow-2g' || effective === '3g',
  };
}

const TIER_RANK: Record<DiyPerformanceTier, number> = { low: 0, medium: 1, high: 2 };
let gpuTierCache: DiyPerformanceTier | null | undefined;

/**
 * Ask the GPU what it is. CPU cores and RAM alone rate an 8-core desktop with
 * Intel integrated graphics as "high", which is exactly the machine that
 * struggles with heavy 3D scenes. Probed once into a throwaway context.
 */
const GPU_TIER_STORAGE_KEY = 'diy-gpu-tier-v1';

function readStoredGpuTier(): DiyPerformanceTier | null | undefined {
  try {
    const stored = window.localStorage.getItem(GPU_TIER_STORAGE_KEY);
    if (stored === 'none') return null;
    if (stored === 'low' || stored === 'medium' || stored === 'high') return stored;
  } catch {
    // Storage blocked — probe instead.
  }
  return undefined;
}

function readGpuTier(): DiyPerformanceTier | null {
  if (gpuTierCache !== undefined) return gpuTierCache;
  gpuTierCache = null;
  if (typeof document === 'undefined') return gpuTierCache;

  // Creating the probe context blocks the main thread for up to ~1 s on
  // Windows (ANGLE / D3D11), so remember the answer across visits.
  const stored = readStoredGpuTier();
  if (stored !== undefined) {
    gpuTierCache = stored;
    return gpuTierCache;
  }
  gpuTierCache = probeGpuTier();
  try {
    window.localStorage.setItem(GPU_TIER_STORAGE_KEY, gpuTierCache ?? 'none');
  } catch {
    // Not persisted; probed again next visit.
  }
  return gpuTierCache;
}

function probeGpuTier(): DiyPerformanceTier | null {
  let tier: DiyPerformanceTier | null = null;

  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'low';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '').toLowerCase();
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    if (/swiftshader|llvmpipe|software|basic render/.test(name)) tier = 'low';
    else if (/intel|mesa|uhd graphics|hd graphics|iris/.test(name)) tier = 'medium';
  } catch {
    tier = null;
  }
  return tier;
}

/**
 * Run the GPU probe while the browser is idle (lab screen open, student
 * reading), so its cost never lands on the simulation canvas's first render.
 */
export function primeDiyPerformanceTier() {
  if (gpuTierCache !== undefined || typeof window === 'undefined') return;
  const run = () => void readGpuTier();
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;
  if (idle) idle(run, { timeout: 3000 });
  else window.setTimeout(run, 200);
}

/**
 * Approximate GPU/CPU capability for DIY Three.js canvases.
 * Logic only — never removes simulation features.
 */
export function getDiyPerformanceTier(): DiyPerformanceTier {
  const { mem, cores, saveData, slowNet } = readHints();
  let tier: DiyPerformanceTier = 'high';
  if (saveData || slowNet || (mem != null && mem <= 2) || cores <= 2) tier = 'low';
  else if ((mem != null && mem <= 4) || cores <= 4) tier = 'medium';

  const gpu = readGpuTier();
  return gpu != null && TIER_RANK[gpu] < TIER_RANK[tier] ? gpu : tier;
}

/** Pixel ratio cap for R3F Canvas `dpr` — keeps Retina from doing 9× fill-rate work. */
export function getDiyCanvasDpr(): [number, number] {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return [1, 1];
    case 'medium':
      return [1, 1.25];
    default:
      return [1, 1.5];
  }
}

/**
 * Clamp a caller-requested dpr to the device tier max so high-end caps
 * (e.g. 1.75) do not blow past low/medium budgets.
 */
export function resolveDiyCanvasDpr(
  requested?: number | [number, number],
): [number, number] {
  const tier = getDiyCanvasDpr();
  if (requested == null) return tier;
  if (typeof requested === 'number') {
    return [1, Math.min(requested, tier[1])];
  }
  return [requested[0] ?? 1, Math.min(requested[1] ?? tier[1], tier[1])];
}

/** Directional-light shadow map edge length. */
export function getDiyShadowMapSize(): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return 512;
    case 'medium':
      return 1024;
    default:
      return 2048;
  }
}

export function getDiyShadowsEnabled(): boolean {
  return getDiyPerformanceTier() !== 'low';
}

/**
 * Anisotropic filtering keeps textures sharp at glancing angles but multiplies
 * texture sampling cost. Clamp to the GPU's own maximum as well — asking for 16
 * on hardware that supports 2 silently wastes the request.
 */
export function getDiyAnisotropy(max = 16): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return Math.min(1, max);
    case 'medium':
      return Math.min(4, max);
    default:
      return Math.min(16, max);
  }
}

/** Contact-shadow buffer size; the pass re-renders the scene into it. */
export function getDiyContactShadowResolution(): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return 128;
    case 'medium':
      return 256;
    default:
      return 512;
  }
}

/** Align preload concurrency with the same tier as rendering. */
export function getDiyPreloadConcurrency(): number {
  switch (getDiyPerformanceTier()) {
    case 'low':
      return 2;
    case 'medium':
      return 3;
    default:
      return 4;
  }
}
