import * as THREE from 'three';
import { getModelsCdnBaseUrl } from '@edinnoverse/config';
import {
  fetchLmsProjectModelFiles,
  type LmsProjectModelFile,
  type LmsProjectModelsData,
} from '@/lib/lms-project-models-api';
import {
  fetchModelWithCache,
  rememberXhrModelUrl,
  wrapXhrSendForModelCache,
} from './modelAssetCache';
import { OPTIMIZED_MODEL_KEYS, OPTIMIZED_MODEL_PATHS, OPTIMIZED_MODELS_PREFIX } from './optimizedModelManifest';

const STORAGE_PREFIX = 'edinnoverse:project-models:v1:';
/** Same-origin path served by next.config rewrite → models CDN (avoids CORS). */
const CDN_PROXY_PREFIX = '/cdn-models';
/**
 * Same-origin proxy that always fetches the CDN `models-optimized/` tree.
 * `/models-optimized/` prefers a local public file first; this prefix does not.
 */
const CDN_OPTIMIZED_PREFIX = 'cdn-optimized';
/**
 * These labs are served only from S3 `models-optimized/`.
 * `/cdn-optimized/` never checks a local file and never uses `models/` or `models-cdn/`.
 */
const CDN_OPTIMIZED_FOLDERS = new Set([
  'space-debris-detection',
  'smart-employee-login',
  'password-authentication',
  'patient-assistance-alert',
]);

/**
 * These labs list their GLBs from `GET /lms/projects/files`.
 * The catalog URL wins over the local manifest. Optimized bytes still load
 * from `models-optimized/` (local file, then the optimized CDN).
 */
const API_OPTIMIZED_FOLDERS = new Set(['crop-ripeness-analyzer', 'laser-protection-system']);

/** `models/<folder>/<file>` → path under S3 `models-optimized/`, or null. */
function cdnOptimizedRest(key: string): string | null {
  const match = key.match(/^models\/([^/]+)\/(.+)$/i);
  if (!match) return null;
  const folder = match[1].toLowerCase() === 'secure-access-it' ? 'password-authentication' : match[1];
  if (!CDN_OPTIMIZED_FOLDERS.has(folder.toLowerCase())) return null;
  return `${folder}/${match[2]}`;
}

/** Lowercased `models/…` keys that must load from the CDN optimized tree. */
const cdnOptimizedModelKeys = new Set<string>();

/**
 * Assembly parts uploaded to S3 `models-optimized/common/`.
 * They have no local copy. `/cdn-optimized/` always fetches that tree;
 * `/models-optimized/` would prefer a file under `public/` first.
 */
const CDN_ONLY_COMMON_MODELS = new Set(
  [
    'models/common/7 segment display.glb',
    'models/common/4x4 keypad ).glb',
    'models/common/flame sensor.glb',
    'models/common/rain-drop-sensor-module.glb',
    'models/common/l293d motor driver.glb',
    'models/common/ir sensor.glb',
    'models/common/relay module.glb',
    'models/common/laser-diode-sensor.glb',
    'models/common/mq2 sensor (smoke sensor).glb',
    'models/common/mq3 sensor.glb',
    'models/common/dht  sensor.glb',
    'models/common/touch-sensor.glb',
    'models/common/rfid-reader.glb',
  ].map((key) => key.toLowerCase()),
);

function isCdnOnlyCommonModel(key: string): boolean {
  return CDN_ONLY_COMMON_MODELS.has(key.toLowerCase());
}

/** Route these logical `/models/…` GLBs to the CDN `models-optimized/` tree. */
export function registerCdnOptimizedModels(urls: readonly string[]) {
  for (const url of urls) {
    const key = normalizeModelKey(url).toLowerCase();
    if (key.startsWith('models/')) cdnOptimizedModelKeys.add(key);
  }
}

type FolderCacheEntry = {
  data: LmsProjectModelsData;
  /** key → loadable url (e.g. models/common/arduino-uno.glb → /cdn-models/common/…) */
  byKey: Map<string, string>;
  /** lowercase file_name → loadable url */
  byFileName: Map<string, string>;
};

const memoryCache = new Map<string, FolderCacheEntry>();
const inflight = new Map<string, Promise<LmsProjectModelsData>>();

let interceptorInstalled = false;

/**
 * When true, `resolveModelUrl` keeps `/models/…` paths (local `public/glb-model/models/`)
 * and never rewrites to `/cdn-models/…`.
 */
let preferLocalPublicModels = false;
/** Nested ProjectModelsGate mounts (Assemble + Simulation) share this count. */
let preferLocalRefCount = 0;

/** Folders that skip the LMS files API and load from local `public/glb-model/models/`. */
export const LOCAL_PUBLIC_MODEL_FOLDERS = new Set<string>();

/** Path prefixes that must never be rewritten to CDN (GLB + FBX). */
const ALWAYS_LOCAL_MODEL_PREFIXES = ['models/temperature-monitor/'] as const;

/**
 * Until CloudFront/S3 serve the fixed bytes, keep these on same-origin
 * `/models/…` so the container's `public/glb-model/models/…` wins.
 */
const ALWAYS_LOCAL_MODEL_FILES = new Set(
  [
    'models/obstacle-alert-system/animated_floating_astronaut_in_space_suit_loop.glb',
    'models/motion-detection-light/guard-walking.fbx',
    'models/auto-headlight-system/road.glb',
    'models/auto-headlight-system/street-road.glb',
    // Not on CDN yet — served from public/glb-model/models/alcohol-detection-alert/
    'models/alcohol-detection-alert/mq3 sensor.glb',
    // Flood Level R/Y/G LEDs — green/yellow modules not on CDN yet
    'models/common/led-green.glb',
    'models/common/led-yellow.glb',
    'models/flood-level-monitoring/led-green.glb',
    'models/flood-level-monitoring/led-yellow.glb',
    // TCS3200 color sensor — not on CDN yet
    'models/common/color-sensor-tcs3200.glb',
    // Shared models the Smoke Alert lab needs offline alongside its own folder
    'models/common/arduino-uno.glb',
    'models/common/led.glb',
    'models/common/buzzer.glb',
    'models/common/bearded_man_-_low_poly_animated.glb',
    // Banana was specular-glossiness on CDN (loads gray) — use local metal-rough yellow.
    'models/automated-waste-segregation/peeled_banana_22.glb',
    'models/crop-ripeness-analyzer/picking-up-object.fbx',
    'models/crop-ripeness-analyzer/aiming-gun.fbx',
  ].map((p) => p.toLowerCase()),
);

/**
 * Serve the re-encoded assets in `public/glb-model/models-optimized/` instead of
 * the originals. Off by default: the original tree stays authoritative until the
 * optimized copies have been checked in the running simulations.
 *
 *   NEXT_PUBLIC_OPTIMIZED_MODELS=on   → optimized copy wherever one exists
 *   NEXT_PUBLIC_OPTIMIZED_MODELS=off  → originals only (default)
 *
 * Per-file, not all-or-nothing: only keys the optimizer finished cleanly are in
 * OPTIMIZED_MODEL_KEYS, so anything else keeps loading the original. The
 * override lets QA flip it from the console without a rebuild.
 */
const OPTIMIZED_MODELS_ENV = process.env.NEXT_PUBLIC_OPTIMIZED_MODELS === 'on';
let optimizedModelsOverride: boolean | null = null;

export function setUseOptimizedModels(enabled: boolean | null) {
  optimizedModelsOverride = enabled;
}

export function getUseOptimizedModels(): boolean {
  return optimizedModelsOverride ?? OPTIMIZED_MODELS_ENV;
}

/**
 * True when the optimized tree already covers this lab's folder.
 *
 * The LMS catalog exists to map asset names onto CDN URLs. When an asset
 * resolves to `/models-optimized/…` that mapping is irrelevant, and anything
 * *not* in the manifest still resolves through the `/models/…` rewrite in
 * next.config. So for these folders the catalog fetch is a latency cost with no
 * correctness role, and callers can stop blocking the 3D scene on it.
 */
export function hasOptimizedModelsForFolder(folder: string): boolean {
  if (API_OPTIMIZED_FOLDERS.has(folder.trim().toLowerCase())) return false;
  if (!getUseOptimizedModels()) return false;
  const prefix = `models/${folder.trim().toLowerCase()}/`;
  for (const key of Array.from(OPTIMIZED_MODEL_KEYS)) {
    if (key.startsWith(prefix)) return true;
  }
  return false;
}

/**
 * True when this URL already resolves to the optimized tree.
 *
 * Such a URL is served same-origin from `models-optimized/` and never consults
 * the LMS catalog, so a caller can start downloading it before any
 * `ensureProjectModels` call has returned. Anything else still needs the
 * catalog to map its name onto a CDN URL, and preloading it early would fetch
 * the pre-catalog URL and then fetch again once the real one resolves.
 */
export function isOptimizedModelUrl(url: string): boolean {
  if (!url) return false;
  const key = normalizeModelKey(url);
  if (!key.toLowerCase().startsWith('models/')) return false;
  if (isSharedCommonModelKey(key)) return optimizedManifestPath(key) != null;
  if (!getUseOptimizedModels()) return false;
  if (cdnOptimizedModelKeys.has(key.toLowerCase())) return true;
  return optimizedManifestPath(key) != null;
}

/** Keep `?v=…` cache-busters from the caller — `normalizeModelKey` strips them. */
function extractQuery(url: string): string {
  const trimmed = url.trim();
  try {
    if (/^https?:\/\//i.test(trimmed)) return new URL(trimmed).search;
  } catch {
    return '';
  }
  const q = trimmed.indexOf('?');
  return q >= 0 ? (trimmed.slice(q).split('#')[0] ?? '') : '';
}

export function acquirePreferLocalPublicModels() {
  preferLocalRefCount += 1;
  preferLocalPublicModels = true;
}

export function releasePreferLocalPublicModels() {
  preferLocalRefCount = Math.max(0, preferLocalRefCount - 1);
  preferLocalPublicModels = preferLocalRefCount > 0;
}

export function setPreferLocalPublicModels(enabled: boolean) {
  if (enabled) acquirePreferLocalPublicModels();
  else releasePreferLocalPublicModels();
}

export function getPreferLocalPublicModels(): boolean {
  return preferLocalPublicModels;
}

export function shouldPreferLocalPublicModels(folder: string): boolean {
  return LOCAL_PUBLIC_MODEL_FOLDERS.has(folder.trim());
}

function isAlwaysLocalModelKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (ALWAYS_LOCAL_MODEL_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    return true;
  }
  return ALWAYS_LOCAL_MODEL_FILES.has(lower);
}

export function normalizeModelKey(input: string): string {
  let path = input.trim();
  try {
    if (/^https?:\/\//i.test(path)) {
      const parsed = new URL(path);
      // Absolute same-origin /models/… or /cdn-models/… → pathname only
      path = parsed.pathname;
    }
  } catch {
    /* keep raw */
  }
  path = path.split('?')[0]?.split('#')[0] ?? path;
  path = path.replace(/^\/+/, '');
  if (path.startsWith('public/')) path = path.slice('public/'.length);
  if (path.startsWith('cdn-models/')) path = `models/${path.slice('cdn-models/'.length)}`;
  if (path.startsWith('models-cdn/')) path = `models/${path.slice('models-cdn/'.length)}`;
  return decodeURIComponent(path);
}

/**
 * Prefer same-origin `/cdn-models/…` so Three.js loaders avoid CDN CORS.
 * `models.edinnoverse.com` does not currently send Access-Control-Allow-Origin
 * for school.edinnoverse.com — direct CDN fetches fail in production.
 *
 * Keep absolute signed CDN URLs (query string) — rewriting them without the
 * signature makes CloudFront return 403 Forbidden.
 */
function toLoadableModelUrl(cdnUrl: string): string {
  const base = getModelsCdnBaseUrl();
  try {
    const parsed = new URL(cdnUrl);
    if (parsed.search) {
      // Presigned / tokenized URLs must stay absolute.
      return cdnUrl;
    }
    const cdn = new URL(base);
    if (parsed.host === cdn.host) {
      let pathname = parsed.pathname.replace(/^\/+/, '');
      if (pathname.startsWith('models-optimized/')) {
        const rest = pathname.slice('models-optimized/'.length);
        let logical = `models/${rest}`;
        try {
          logical = decodeURIComponent(logical);
        } catch {
          /* keep the raw path */
        }
        const prefix = isCdnOnlyCommonModel(logical) ? CDN_OPTIMIZED_PREFIX : OPTIMIZED_MODELS_PREFIX;
        return `/${prefix}/${rest}${parsed.search}`;
      }
      if (pathname.startsWith('models/')) {
        const rest = pathname.slice('models/'.length);
        const folder = rest.split('/')[0]?.toLowerCase() ?? '';
        if (API_OPTIMIZED_FOLDERS.has(folder)) {
          return `/models-optimized/${rest}${parsed.search}`;
        }
        pathname = rest;
      }
      return `${CDN_PROXY_PREFIX}/${pathname}${parsed.search}`;
    }
  } catch {
    /* keep absolute */
  }
  return cdnUrl;
}

/** Collapse spaces / underscores / punctuation for fuzzy GLB name matching. */
function fileNameMatchToken(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '');
}

/** LMS/S3 folder aliases — Password Authentication API folder is password-authentication. */
const MODEL_FOLDER_ALIASES: Record<string, string> = {
  'secure-access-it': 'password-authentication',
  'password-authentication': 'secure-access-it',
};

function modelKeyLookupVariants(key: string): string[] {
  const keys = [key, key.toLowerCase()];
  const match = key.match(/^(models\/)([^/]+)(\/.*)$/i);
  if (!match) return keys;
  const alias = MODEL_FOLDER_ALIASES[match[2].toLowerCase()];
  if (!alias) return keys;
  const aliased = `${match[1]}${alias}${match[3]}`;
  keys.push(aliased, aliased.toLowerCase());
  return keys;
}

/**
 * Optimized path under `models-optimized/`, or null.
 * Folder aliases matter: `password-authentication` copies live under `secure-access-it`.
 * The CDN rejects a lowercased filename with 403.
 * Arduino Uno is not in the generated manifest; the defence lab still must not use `/models/`.
 */
const EXTRA_OPTIMIZED_PATHS: Readonly<Record<string, string>> = {
  'models/common/arduino-uno.glb': 'common/arduino-uno.glb',
};

/**
 * Assembly parts moved into `models-optimized/common/` have no copy under the
 * original `models/common/`, so these keys use the optimized tree even with the flag off.
 */
function isSharedCommonModelKey(key: string): boolean {
  return key.toLowerCase().startsWith('models/common/');
}

function optimizedManifestPath(key: string): string | null {
  for (const candidate of modelKeyLookupVariants(key)) {
    const lower = candidate.toLowerCase();
    const path = OPTIMIZED_MODEL_PATHS[lower] ?? EXTRA_OPTIMIZED_PATHS[lower];
    if (path) return path;
  }
  return null;
}

function indexFiles(files: LmsProjectModelFile[], byKey: Map<string, string>, byFileName: Map<string, string>) {
  for (const file of files) {
    if (!file?.url) continue;
    const loadable = toLoadableModelUrl(file.url);
    const key = normalizeModelKey(file.key || file.url);
    if (key) {
      byKey.set(key, loadable);
      byKey.set(key.toLowerCase(), loadable);
      // Space ↔ underscore variants (MQ3 Sensor.glb vs MQ3_Sensor.glb).
      const spaced = key.replace(/_/g, ' ');
      const underscored = key.replace(/ /g, '_');
      byKey.set(spaced, loadable);
      byKey.set(spaced.toLowerCase(), loadable);
      byKey.set(underscored, loadable);
      byKey.set(underscored.toLowerCase(), loadable);
    }
    if (file.file_name) {
      const lower = file.file_name.toLowerCase();
      byFileName.set(lower, loadable);
      byFileName.set(file.file_name.replace(/_/g, ' ').toLowerCase(), loadable);
      byFileName.set(file.file_name.replace(/ /g, '_').toLowerCase(), loadable);
      byFileName.set(fileNameMatchToken(file.file_name), loadable);
    }
  }
}

function buildEntry(data: LmsProjectModelsData): FolderCacheEntry {
  const byKey = new Map<string, string>();
  const byFileName = new Map<string, string>();
  indexFiles(data.common_files ?? [], byKey, byFileName);
  indexFiles(data.folder_files ?? [], byKey, byFileName);
  return { data, byKey, byFileName };
}

function catalogLooksValid(data: LmsProjectModelsData | null | undefined): data is LmsProjectModelsData {
  if (!data) return false;
  return (data.folder_files?.length ?? 0) > 0 || (data.common_files?.length ?? 0) > 0;
}

/** Put a catalog in memory + session, and reuse nested `common_files` as folder=`common`. */
function rememberCatalog(folder: string, data: LmsProjectModelsData) {
  const entry = buildEntry(data);
  memoryCache.set(folder, entry);
  writeSession(folder, data);

  const commonName = (data.common_folder || 'common').trim();
  if (
    commonName &&
    commonName !== folder &&
    (data.common_files?.length ?? 0) > 0 &&
    !memoryCache.has(commonName)
  ) {
    const commonData: LmsProjectModelsData = {
      folder: commonName,
      s3_prefix: data.common_s3_prefix || '',
      common_folder: '',
      common_s3_prefix: '',
      folder_files: data.common_files,
      common_files: [],
    };
    memoryCache.set(commonName, buildEntry(commonData));
    writeSession(commonName, commonData);
  }
}

/** sessionStorage → memory so Assemble → Simulation does not hit the files API again. */
function hydrateMemoryFromSession(folder: string): LmsProjectModelsData | null {
  const cached = memoryCache.get(folder);
  if (cached) return cached.data;
  const fromSession = readSession(folder);
  if (!catalogLooksValid(fromSession)) return null;
  rememberCatalog(folder, fromSession);
  return fromSession;
}

function readSession(folder: string): LmsProjectModelsData | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${folder}`);
    if (!raw) return null;
    return JSON.parse(raw) as LmsProjectModelsData;
  } catch {
    return null;
  }
}

function writeSession(folder: string, data: LmsProjectModelsData) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${folder}`, JSON.stringify(data));
  } catch {
    /* quota / private mode — memory cache still works */
  }
}

/** True when this folder’s file list is already in memory or session (no network). */
export function hasProjectModels(folder: string): boolean {
  return hydrateMemoryFromSession(folder.trim()) != null;
}

export function getProjectModels(folder: string): LmsProjectModelsData | null {
  return hydrateMemoryFromSession(folder.trim());
}

function catalogUrlForKey(key: string): string | null {
  for (const entry of Array.from(memoryCache.values())) {
    for (const candidate of modelKeyLookupVariants(key)) {
      const byKey = entry.byKey.get(candidate) ?? entry.byKey.get(candidate.toLowerCase());
      if (byKey) return byKey;
    }

    const slash = key.lastIndexOf('/');
    const fileName = (slash >= 0 ? key.slice(slash + 1) : key).toLowerCase();
    const byName =
      entry.byFileName.get(fileName) ??
      entry.byFileName.get(fileName.replace(/_/g, ' ')) ??
      entry.byFileName.get(fileName.replace(/ /g, '_')) ??
      entry.byFileName.get(fileNameMatchToken(fileName));
    if (byName) return byName;

    const want = fileNameMatchToken(fileName);
    if (want) {
      for (const [name, catalogUrl] of Array.from(entry.byFileName.entries())) {
        if (fileNameMatchToken(name) === want) return catalogUrl;
      }
    }
  }
  return null;
}

function apiOptimizedFolder(key: string): string | null {
  const match = key.match(/^models\/([^/]+)\//i);
  const folder = match?.[1]?.toLowerCase() ?? '';
  return API_OPTIMIZED_FOLDERS.has(folder) ? folder : null;
}

/**
 * Resolve a local `/models/...` path (or S3 key) to a loadable URL when the
 * project catalog is loaded. Falls back to the original path otherwise.
 *
 * Guard / astronaut / headlight roads stay local while CDN cache is stale.
 * Intrusion room + walk/run FBX use LMS `GET /lms/projects/files?folder=intrusion-alert-system`
 * (folder + common → `/cdn-models/…`), same as other Class 6 simulations.
 */
export function resolveModelUrl(url: string): string {
  if (!url || /^blob:|^data:/i.test(url)) return url;

  const key = normalizeModelKey(url);
  if (!key) return url;

  // Only rewrite DIY model paths — leave everything else alone.
  if (!key.toLowerCase().startsWith('models/')) return url;

  // These common assembly parts live only on S3 `models-optimized/common/`.
  if (isCdnOnlyCommonModel(key)) {
    const cdnPath = optimizedManifestPath(key) ?? key.slice('models/'.length);
    return `/${CDN_OPTIMIZED_PREFIX}/${cdnPath}${extractQuery(url)}`;
  }

  const apiFolder = apiOptimizedFolder(key);
  if (apiFolder && key.toLowerCase().endsWith('.glb')) {
    return catalogUrlForKey(key) ?? `/models-optimized/${key.slice('models/'.length)}${extractQuery(url)}`;
  }

  // These labs, and any registered GLB, load from S3 `models-optimized/`
  // via `/cdn-optimized/`. That skips local files, `models/`, and `models-cdn/`.
  const folderRest = cdnOptimizedRest(key);
  if (folderRest || cdnOptimizedModelKeys.has(key.toLowerCase())) {
    const rest = folderRest ?? key.slice('models/'.length);
    return `/${CDN_OPTIMIZED_PREFIX}/${rest}${extractQuery(url)}`;
  }

  // Optimized tree wins over every other rule when enabled and a copy exists.
  // Served same-origin from public/glb-model/models-optimized/ so switching back
  // is a flag flip, with no CDN upload or cache purge in the loop.
  // Folder aliases matter here: `password-authentication` is the same lab as
  // `secure-access-it`, and only the latter name is in the manifest.
  const isCommonModel = isSharedCommonModelKey(key);
  const optimizedPath =
    getUseOptimizedModels() || isCommonModel ? optimizedManifestPath(key) : null;
  if (optimizedPath) {
    return `/${OPTIMIZED_MODELS_PREFIX}/${optimizedPath}${extractQuery(url)}`;
  }

  // Local-only folders / known-broken CDN assets / prefer-local labs.
  // Common environment (sun, trees, …) still resolve via LMS common_files → CDN.
  // A file listed explicitly wins even under models/common/ — the blanket
  // prefer-local flag is what must leave shared environment assets on the CDN.
  const isPinnedLocalFile = ALWAYS_LOCAL_MODEL_FILES.has(key.toLowerCase());
  if (isPinnedLocalFile || ((preferLocalPublicModels || isAlwaysLocalModelKey(key)) && !isCommonModel)) {
    return `/${key}${extractQuery(url)}`;
  }

  return catalogUrlForKey(key) ?? url;
}

/**
 * Shared `models/common/…` parts only exist under `models-optimized/common/`.
 * Loaders resolve these up front because module-level preloads can run before
 * `installModelUrlInterceptor`, and a failed preload stays cached.
 *
 * Parts listed in `CDN_ONLY_COMMON_MODELS` are fetched from the models API
 * (`/cdn-optimized/`), never from a local public file.
 */
export function resolveSharedCommonModelUrl(url: string): string {
  const key = normalizeModelKey(url);
  if (!key || !isSharedCommonModelKey(key)) return url;
  const query = extractQuery(url);
  if (isCdnOnlyCommonModel(key)) {
    const cdnPath = optimizedManifestPath(key) ?? key.slice('models/'.length);
    return `/${CDN_OPTIMIZED_PREFIX}/${cdnPath}${query}`;
  }
  const optimizedPath = optimizedManifestPath(key);
  return optimizedPath ? `/${OPTIMIZED_MODELS_PREFIX}/${optimizedPath}${query}` : url;
}

function patchLoadingManager() {
  const manager = THREE.DefaultLoadingManager;
  if (typeof manager.setURLModifier === 'function') {
    manager.setURLModifier((url) => resolveModelUrl(url));
    return;
  }
  const previous = manager.resolveURL.bind(manager);
  manager.resolveURL = (url: string) => resolveModelUrl(previous(url));
}

/**
 * Three.js FileLoader uses XHR (not fetch). Patching XHR catches every GLB/FBX
 * load even when multiple `three` package copies exist in the bundle.
 */
function patchXHROpen() {
  const proto = XMLHttpRequest.prototype as typeof XMLHttpRequest.prototype & {
    __edinnoModelsPatched?: boolean;
  };
  if (proto.__edinnoModelsPatched) return;
  const originalOpen = proto.open;
  const originalSend = proto.send;
  proto.open = function patchedOpen(
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ) {
    const raw = typeof url === 'string' ? url : url.toString();
    const next = resolveModelUrl(raw);
    rememberXhrModelUrl(this, next);
    if (async === undefined) {
      return originalOpen.call(this, method, next, true);
    }
    return originalOpen.call(this, method, next, async, username, password);
  };
  proto.send = wrapXhrSendForModelCache(originalSend);
  proto.__edinnoModelsPatched = true;
}

/** Some loaders / drei paths use fetch — rewrite `/models/…` the same way. */
function patchFetch() {
  if (typeof window === 'undefined' || !window.fetch) return;
  const originalFetch = window.fetch.bind(window);
  if ((originalFetch as { __edinnoModelsPatched?: boolean }).__edinnoModelsPatched) return;

  const patchedFetch: typeof window.fetch = (input, init) => {
    if (typeof input === 'string') {
      return fetchModelWithCache(resolveModelUrl(input), init, originalFetch);
    }
    if (input instanceof Request) {
      const nextUrl = resolveModelUrl(input.url);
      const nextInput = nextUrl !== input.url ? new Request(nextUrl, input) : input;
      return fetchModelWithCache(nextInput, init, originalFetch);
    }
    if (input instanceof URL) {
      return fetchModelWithCache(resolveModelUrl(input.toString()), init, originalFetch);
    }
    return fetchModelWithCache(input, init, originalFetch);
  };
  (patchedFetch as { __edinnoModelsPatched?: boolean }).__edinnoModelsPatched = true;
  window.fetch = patchedFetch;
}

/** Rewrite loader URLs so existing useGLTF('/models/…') hits the CDN proxy. */
export function installModelUrlInterceptor() {
  if (typeof window === 'undefined') return;
  THREE.Cache.enabled = true;
  // Side-effect import path for Draco — avoid circular deps by dynamic require shape.
  void import('./installDiyGltfDecoders').then((m) => m.installDiyGltfDecoders());
  if (!interceptorInstalled) {
    patchLoadingManager();
    patchXHROpen();
    patchFetch();
    interceptorInstalled = true;
    return;
  }
  // HMR / remount: ensure modifiers still point at current resolveModelUrl.
  patchLoadingManager();
}

/**
 * Fetch once per folder (memory → sessionStorage → API). Assemble and Simulation
 * share this cache — opening Part C must not call `/lms/projects/files` again.
 */
export async function ensureProjectModels(folder: string): Promise<LmsProjectModelsData> {
  const normalizedFolder = folder.trim();
  if (!normalizedFolder) {
    throw new Error('Project models folder is required');
  }

  // Local-only labs never call LMS GET /lms/projects/files.
  if (shouldPreferLocalPublicModels(normalizedFolder)) {
    return {
      folder: normalizedFolder,
      s3_prefix: '',
      common_folder: '',
      common_s3_prefix: '',
      folder_files: [],
      common_files: [],
    };
  }

  installModelUrlInterceptor();

  const hydrated = hydrateMemoryFromSession(normalizedFolder);
  if (hydrated) return hydrated;

  const pending = inflight.get(normalizedFolder);
  if (pending) return pending;

  const promise = (async () => {
    const data = await fetchLmsProjectModelFiles(normalizedFolder);
    rememberCatalog(normalizedFolder, data);
    return data;
  })();

  inflight.set(normalizedFolder, promise);
  try {
    return await promise;
  } finally {
    inflight.delete(normalizedFolder);
  }
}

/** Background catalog for extra sim folders while the student is still in Assemble / Blocks. */
export function prefetchProjectModelFolders(folders: readonly string[]) {
  const unique = [...new Set(folders.map((name) => name.trim()).filter(Boolean))];
  unique.forEach((name) => {
    void ensureProjectModels(name).catch(() => undefined);
  });
}

/** Test / logout helper — clears memory + session for one folder (or all). */
export function clearProjectModelsCache(folder?: string) {
  if (folder) {
    memoryCache.delete(folder);
    inflight.delete(folder);
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(`${STORAGE_PREFIX}${folder}`);
    }
    return;
  }
  memoryCache.clear();
  inflight.clear();
  if (typeof sessionStorage !== 'undefined') {
    const keys: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key?.startsWith(STORAGE_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => sessionStorage.removeItem(key));
  }
}
