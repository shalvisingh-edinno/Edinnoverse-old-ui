/**
 * Persistent Cache Storage for DIY GLB/FBX after the first download.
 * Repeat visits hydrate THREE.Cache from disk so FileLoader skips the network.
 */

import * as THREE from 'three';
import { getDiyPreloadConcurrency } from '@/features/diy/shared/simulation/devicePerformanceTier';

const CACHE_NAME = 'edinnoverse-diy-models-v1';
const MODEL_EXT = /\.(glb|gltf|fbx|bin|wasm)(\?|$)/i;

const xhrResolvedUrl = new WeakMap<XMLHttpRequest, string>();
/** Model downloads in progress, by URL — see fetchModelWithCache. */
const inFlight = new Map<string, Promise<Response>>();

export function isCacheableModelUrl(url: string): boolean {
  try {
    const path = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'http://local').pathname;
    return MODEL_EXT.test(path);
  } catch {
    return MODEL_EXT.test(url);
  }
}

export function getModelPreloadConcurrency(): number {
  return getDiyPreloadConcurrency();
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

/** Relative (prefetch) and absolute (three's FileLoader) spellings share one entry. */
function inFlightKey(url: string): string {
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return url;
  }
}

function isGet(init?: RequestInit, input?: RequestInfo | URL): boolean {
  const method =
    init?.method ?? (input instanceof Request ? input.method : 'GET');
  return !method || method.toUpperCase() === 'GET';
}

async function openModelCache(): Promise<Cache | null> {
  if (typeof caches === 'undefined') return null;
  try {
    return await caches.open(CACHE_NAME);
  } catch {
    return null;
  }
}

async function matchCached(url: string): Promise<Response | undefined> {
  const cache = await openModelCache();
  if (!cache) return undefined;
  try {
    return await cache.match(url);
  } catch {
    return undefined;
  }
}

function rememberThreeCache(url: string, buffer: ArrayBuffer) {
  THREE.Cache.enabled = true;
  if (!THREE.Cache.get(url)) {
    THREE.Cache.add(url, buffer);
  }
}

async function putInCache(url: string, response: Response) {
  try {
    const cache = await openModelCache();
    if (!cache) return;
    await cache.put(url, response);
  } catch {
    try {
      await caches.delete(CACHE_NAME);
      const cache = await openModelCache();
      if (!cache) return;
      await cache.put(url, response);
    } catch {
      /* quota / private mode — network path still works */
    }
  }
}

/** Fetch a model URL, serving Cache Storage on repeat visits. */
export async function fetchModelWithCache(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  networkFetch: typeof fetch,
): Promise<Response> {
  const url = requestUrl(input);
  if (!isCacheableModelUrl(url) || !isGet(init, input)) {
    return networkFetch(input, init);
  }

  // Same model already downloading (byte prefetch racing the scene's own
  // loader, or two components mounting the same tree): share that download
  // instead of pulling the bytes again on a slow connection.
  const key = inFlightKey(url);
  const pending = inFlight.get(key);
  if (pending) return pending.then((response) => response.clone());

  const request = (async () => {
    const cached = await matchCached(url);
    if (cached) {
      const clone = cached.clone();
      void clone.arrayBuffer().then((buf) => rememberThreeCache(url, buf)).catch(() => undefined);
      inFlight.delete(key);
      return cached;
    }

    const response = await networkFetch(input, init);
    if (response.ok && response.status === 200) {
      const forDisk = response.clone();
      const forThree = response.clone();
      // Keep the entry until the bytes are on disk, so a request arriving
      // mid-download still joins it rather than missing the cache.
      void putInCache(url, forDisk).finally(() => inFlight.delete(key));
      void forThree.arrayBuffer().then((buf) => rememberThreeCache(url, buf)).catch(() => undefined);
    }
    return response;
  })();
  // The stored response is never read itself — every caller gets a clone.
  inFlight.set(key, request);
  request.then(
    (response) => {
      if (!response.ok || response.status !== 200) inFlight.delete(key);
    },
    () => inFlight.delete(key),
  );
  return request.then((response) => response.clone());
}

export function rememberXhrModelUrl(xhr: XMLHttpRequest, url: string) {
  xhrResolvedUrl.set(xhr, url);
}

/**
 * Three.js FileLoader uses XHR. Replay a cached ArrayBuffer on hit; store on miss.
 */
export function wrapXhrSendForModelCache(
  originalSend: typeof XMLHttpRequest.prototype.send,
): typeof XMLHttpRequest.prototype.send {
  return function patchedSend(this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
    const url = xhrResolvedUrl.get(this);
    if (!url || !isCacheableModelUrl(url)) {
      return originalSend.call(this, body);
    }

    const xhr = this;
    void (async () => {
      const cached = await matchCached(url);
      if (cached) {
        try {
          const buffer = await cached.arrayBuffer();
          rememberThreeCache(url, buffer);
          Object.defineProperty(xhr, 'readyState', { configurable: true, get: () => 4 });
          Object.defineProperty(xhr, 'status', { configurable: true, get: () => 200 });
          Object.defineProperty(xhr, 'statusText', { configurable: true, get: () => 'OK' });
          Object.defineProperty(xhr, 'response', { configurable: true, get: () => buffer });
          xhr.dispatchEvent(new Event('readystatechange'));
          xhr.dispatchEvent(new ProgressEvent('load'));
          xhr.dispatchEvent(new ProgressEvent('loadend'));
          return;
        } catch {
          /* fall through to network */
        }
      }

      xhr.addEventListener(
        'load',
        () => {
          if (xhr.status !== 200 || xhr.response == null) return;
          const payload = xhr.response;
          if (payload instanceof ArrayBuffer) {
            rememberThreeCache(url, payload);
            void putInCache(url, new Response(payload.slice(0), { status: 200, statusText: 'OK' }));
            return;
          }
          if (payload instanceof Blob) {
            void payload.arrayBuffer().then((buf) => {
              rememberThreeCache(url, buf);
              void putInCache(url, new Response(buf, { status: 200, statusText: 'OK' }));
            });
          }
        },
        { once: true },
      );
      originalSend.call(xhr, body);
    })();
  };
}

/** Copy Cache Storage bytes into THREE.Cache so FileLoader never hits the network. */
export async function hydrateThreeCacheFromStorage(
  urls: readonly string[],
  resolveUrl: (url: string) => string,
): Promise<void> {
  THREE.Cache.enabled = true;
  if (typeof window === 'undefined') return;
  const cache = await openModelCache();
  if (!cache) return;

  await Promise.all(
    urls.map(async (raw) => {
      if (!isCacheableModelUrl(raw)) return;
      const resolved = resolveUrl(raw);
      if (THREE.Cache.get(resolved) || THREE.Cache.get(raw)) return;
      for (const key of new Set([resolved, raw])) {
        try {
          const hit = await cache.match(key);
          if (!hit) continue;
          const buf = await hit.arrayBuffer();
          THREE.Cache.add(raw, buf);
          THREE.Cache.add(resolved, buf);
          return;
        } catch {
          /* try next key */
        }
      }
    }),
  );
}
