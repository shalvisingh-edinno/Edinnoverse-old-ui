'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  areDiyStageFlagsEqual,
  emptyDiyStageProgressStages,
  fetchDiyStageProgress,
  resetDiyStageProgress,
  upsertDiyStageProgress,
  type DiyStageProgressParams,
  type DiyStageProgressRecord,
  type DiyStageProgressStages,
} from '@/lib/diy-stage-progress';

export interface DiyStageProgressContext {
  classId?: string | null;
  domainId?: string | null;
  projectId?: string | null;
}

interface ReadyDiyStageProgressContext {
  classId: string;
  domainId: string;
  projectId: string;
}

function isProgressContextReady(
  context: DiyStageProgressContext,
): context is ReadyDiyStageProgressContext {
  return Boolean(context.classId && context.domainId && context.projectId);
}

function toApiParams(context: ReadyDiyStageProgressContext): DiyStageProgressParams {
  return {
    class_id: context.classId,
    domain_id: context.domainId,
    project_id: context.projectId,
  };
}

export function useDiyStageProgress(context: DiyStageProgressContext) {
  const [progress, setProgress] = useState<DiyStageProgressRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const progressRef = useRef<DiyStageProgressRecord | null>(null);
  const fetchedKeyRef = useRef<string | null>(null);

  const params = useMemo(() => {
    if (!isProgressContextReady(context)) return null;
    return toApiParams(context);
  }, [context.classId, context.domainId, context.projectId]);

  const paramsKey = params
    ? `${params.class_id}|${params.domain_id}|${params.project_id}`
    : null;

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    if (!params || !paramsKey) {
      setProgress(null);
      progressRef.current = null;
      setLoading(false);
      setLoaded(false);
      fetchedKeyRef.current = null;
      return;
    }

    // Same project already loaded in this mount cycle — skip re-fetch
    // (covers Strict Mode double-effect when the shared inflight cache already resolved).
    if (fetchedKeyRef.current === paramsKey) {
      setLoading(false);
      setLoaded(true);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoaded(false);
    setError(null);

    void fetchDiyStageProgress(params)
      .then((record) => {
        if (cancelled) return;
        fetchedKeyRef.current = paramsKey;
        progressRef.current = record;
        setProgress(record);
        setLastSavedAt(record?.updated_at ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load project progress.');
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [params, paramsKey]);

  const saveStages = useCallback(
    async (nextStages: Partial<DiyStageProgressStages>) => {
      if (!params) return null;

      const stages = {
        ...emptyDiyStageProgressStages(),
        ...(progressRef.current ?? {}),
        ...nextStages,
      };

      // Do not POST when flags are already saved for this project
      if (areDiyStageFlagsEqual(progressRef.current, stages)) {
        return progressRef.current;
      }

      setSaving(true);
      setError(null);

      try {
        const next = await upsertDiyStageProgress({
          ...params,
          quiz_completed: stages.quiz_completed,
          assembly_completed: stages.assembly_completed,
          programming_completed: stages.programming_completed,
          simulation_completed: stages.simulation_completed,
        });
        progressRef.current = next;
        setProgress(next);
        setLastSavedAt(next.updated_at);
        return next;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save project progress.');
        return null;
      } finally {
        setSaving(false);
      }
    },
    [params],
  );

  const resetProgress = useCallback(async () => {
    if (!params) return null;

    setResetting(true);
    setError(null);

    try {
      const resetRecord = await resetDiyStageProgress(params);
      progressRef.current = null;
      fetchedKeyRef.current = null;
      setProgress(null);
      setLastSavedAt(resetRecord.updated_at);
      return resetRecord;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset project progress.');
      return null;
    } finally {
      setResetting(false);
    }
  }, [params]);

  return {
    enabled: Boolean(params),
    progress,
    loading,
    loaded,
    saving,
    resetting,
    error,
    lastSavedAt,
    saveStages,
    resetProgress,
  };
}
