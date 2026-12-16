'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  acquirePreferLocalPublicModels,
  clearProjectModelsCache,
  ensureProjectModels,
  getPreferLocalPublicModels,
  hasProjectModels,
  hasOptimizedModelsForFolder,
  installModelUrlInterceptor,
  releasePreferLocalPublicModels,
  shouldPreferLocalPublicModels,
} from './projectModelsStore';

export interface ProjectModelsGateProps {
  /** API `folder` query, e.g. `obstacle-alert-system` */
  folder: string;
  /**
   * Extra LMS folders to catalog (same Class 6 files API). Used when a sim
   * reuses GLBs from another lab (e.g. password auth → high_school.glb).
   */
  alsoFolders?: readonly string[];
  /**
   * When false, children render as soon as the primary folder is cataloged;
   * extra folders prefetch in the background (Assemble). Simulation keeps the
   * default `true` so shared GLBs are mapped before the 3D scene mounts.
   */
  waitForAlsoFolders?: boolean;
  children: ReactNode;
  /**
   * Skip LMS files API and load `/models/…` from `public/glb-model/models/`.
   * Defaults to true for folders in `LOCAL_PUBLIC_MODEL_FOLDERS`.
   * Intrusion-alert and most labs use the LMS files API → CDN.
   */
  preferLocal?: boolean;
}

type GateStatus = 'ready' | 'loading' | 'error';

/**
 * Catalog fetch has no byte-level progress, and the lab that follows owns the
 * only percentage in the flow — so this stage is a spinner on the same backdrop.
 */
function CatalogLoadingCover() {
  return (
    <div
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3"
      style={{ background: 'linear-gradient(180deg, #0a1628 0%, #12324a 100%)' }}
      role="status"
      aria-live="polite"
      aria-label="Loading 3D models"
    >
      <div
        className="h-10 w-10 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400"
        aria-hidden
      />
    </div>
  );
}

/**
 * Ensures project model CDN catalog is loaded before mounting 3D labs —
 * unless `preferLocal` / local-only folders, which use only `public/glb-model/models/`
 * (GLB + FBX) and skip the LMS files API.
 */
export function ProjectModelsGate({
  folder,
  alsoFolders,
  children,
  preferLocal,
  waitForAlsoFolders = true,
}: ProjectModelsGateProps) {
  const useLocal = preferLocal ?? shouldPreferLocalPublicModels(folder);
  const extraFolders = alsoFolders?.filter((name) => name && name !== folder) ?? [];
  const extraKey = extraFolders.join('|');
  // Optimized assets resolve without the catalog, so do not hold the scene for it.
  const optimized = hasOptimizedModelsForFolder(folder);
  const primaryReady = () => useLocal || optimized || hasProjectModels(folder);
  const catalogsReady = () =>
    primaryReady() && (!waitForAlsoFolders || extraFolders.every((name) => hasProjectModels(name)));
  const [status, setStatus] = useState<GateStatus>(() => (catalogsReady() ? 'ready' : 'loading'));
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (!folder) {
      setStatus('ready');
      return;
    }

    if (useLocal) {
      // Drop CDN catalog only on first local gate — remounting assembly must not wipe URLs.
      if (!getPreferLocalPublicModels()) {
        clearProjectModelsCache();
      }
      acquirePreferLocalPublicModels();
      installModelUrlInterceptor();
      setStatus('ready');
      setError(null);
      return () => {
        releasePreferLocalPublicModels();
      };
    }

    // Always (re)install URL rewrites — cache hits must still patch XHR/fetch.
    installModelUrlInterceptor();

    let cancelled = false;
    const extras = extraFolders;

    // Optimized tree covers this lab: mount the scene now and let the catalog
    // land in the background for any asset the optimizer did not produce. This
    // removes a blocking round-trip from every simulation entry, and means a
    // flaky files API degrades to slower URLs instead of an error screen.
    if (optimized) {
      setStatus('ready');
      setError(null);
      [folder, ...extras].forEach((name) => {
        void ensureProjectModels(name).catch(() => undefined);
      });
      return () => {
        cancelled = true;
      };
    }

    const blocking = waitForAlsoFolders ? [folder, ...extras] : [folder];
    if (!blocking.every((name) => hasProjectModels(name))) {
      setStatus('loading');
    }
    setError(null);

    Promise.all(blocking.map((name) => ensureProjectModels(name)))
      .then(() => {
        if (!cancelled) setStatus('ready');
        extras.forEach((name) => {
          void ensureProjectModels(name).catch(() => undefined);
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Failed to load 3D models');
      });

    return () => {
      cancelled = true;
    };
  }, [folder, extraKey, useLocal, optimized, retryToken, waitForAlsoFolders]);

  if (status === 'ready') return <>{children}</>;

  if (status === 'error') {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
        style={{ background: 'linear-gradient(180deg, #0a1628 0%, #12324a 100%)' }}
      >
        <p className="m-0 text-sm font-semibold text-white/80">
          {error ?? 'Failed to load 3D models'}
        </p>
        <button
          type="button"
          onClick={() => setRetryToken((n) => n + 1)}
          className="rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-sm font-bold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return <CatalogLoadingCover />;
}
