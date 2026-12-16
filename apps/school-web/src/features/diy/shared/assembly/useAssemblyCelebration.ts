'use client';

import { useCallback, useEffect, useState } from 'react';
import { useDiyJourney } from '@/features/diy/shared/DiyJourneyContext';
import { useDiyLabViewLock } from '@/features/diy/shared/DiyLabViewLockContext';

/** In-lab “Circuit Complete” modal — Show Preview is view-only; continue opens Block Programming. */
export function useAssemblyCelebration(
  onComplete?: (options?: { navigate?: boolean }) => void,
) {
  const { externalCelebrations } = useDiyJourney();
  const { assemblyViewLocked, lockAssemblyView } = useDiyLabViewLock();
  const [showCelebration, setShowCelebration] = useState(false);
  const [previewMode, setPreviewMode] = useState(assemblyViewLocked);

  useEffect(() => {
    if (assemblyViewLocked) setPreviewMode(true);
  }, [assemblyViewLocked]);

  const onCircuitComplete = useCallback(() => {
    if (externalCelebrations) {
      onComplete?.({ navigate: true });
      return;
    }
    // Save the finished circuit before the student leaves Assemble.
    onComplete?.({ navigate: false });
    setShowCelebration(true);
  }, [externalCelebrations, onComplete]);

  const openPreview = useCallback(() => {
    setShowCelebration(false);
    setPreviewMode(true);
    lockAssemblyView();
    // Mark assembly complete so the lab footer CTA appears (center CTA removed).
    onComplete?.({ navigate: false });
  }, [lockAssemblyView, onComplete]);

  const closePreview = useCallback(() => {
    // Once locked (Show Preview / Continue), stay view-only when revisiting Assemble.
    if (assemblyViewLocked) return;
    setPreviewMode(false);
  }, [assemblyViewLocked]);

  const continueFromAssembly = useCallback(() => {
    setShowCelebration(false);
    setPreviewMode(true);
    lockAssemblyView();
    onComplete?.({ navigate: true });
  }, [lockAssemblyView, onComplete]);

  return {
    showCelebration: showCelebration && !externalCelebrations,
    previewMode: previewMode || assemblyViewLocked,
    onCircuitComplete,
    openPreview,
    closePreview,
    continueFromAssembly,
  };
}
