'use client';

import { useDiyGltf } from '@/features/diy/shared/models';

/**
 * Pass the raw `/models/…` path, never `resolveModelUrl(...)`.
 *
 * drei caches parsed GLTFs by the URL string. The shared warmer preloads raw
 * paths, and the loader resolves them to the optimized/CDN URL at request
 * time. Loading the pre-resolved string here was a second cache key for the
 * same file, so every launch model was parsed twice and held in memory twice.
 * useDiyGltf also attaches the Draco + Meshopt + KTX2 decoders.
 */
export function useLaunchGltf(url: string) {
  return useDiyGltf(url);
}
