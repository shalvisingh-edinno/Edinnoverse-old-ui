'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * Persists view-only locks for Assemble / Block Programming while the lab
 * screen stays mounted (tab switches remount part UIs but keep this provider).
 * Initial locks come from Stage Progress when reopening a completed project.
 */
interface DiyLabViewLockContextValue {
  /** After Show Preview or Continue from Circuit Complete */
  assemblyViewLocked: boolean;
  lockAssemblyView: () => void;
  /** After Preview Block Programming or Launch Simulation — Part B is view-only until Edit Program. */
  programViewLocked: boolean;
  lockProgramView: () => void;
  unlockProgramView: () => void;
  /** Clear locks when starting a fresh attempt (Reset Progress). */
  resetViewLocks: () => void;
}

const DiyLabViewLockContext = createContext<DiyLabViewLockContextValue | null>(null);

export function DiyLabViewLockProvider({
  children,
  initialAssemblyLocked = false,
  initialProgramLocked = false,
}: {
  children: ReactNode;
  initialAssemblyLocked?: boolean;
  initialProgramLocked?: boolean;
}) {
  const [assemblyViewLocked, setAssemblyViewLocked] = useState(initialAssemblyLocked);
  const [programViewLocked, setProgramViewLocked] = useState(initialProgramLocked);

  // Stage Progress hydration can flip completed flags after first mount.
  useEffect(() => {
    if (initialAssemblyLocked) setAssemblyViewLocked(true);
  }, [initialAssemblyLocked]);

  useEffect(() => {
    if (initialProgramLocked) setProgramViewLocked(true);
  }, [initialProgramLocked]);

  const lockAssemblyView = useCallback(() => setAssemblyViewLocked(true), []);
  const lockProgramView = useCallback(() => setProgramViewLocked(true), []);
  const unlockProgramView = useCallback(() => setProgramViewLocked(false), []);
  const resetViewLocks = useCallback(() => {
    setAssemblyViewLocked(false);
    setProgramViewLocked(false);
  }, []);

  const value = useMemo(
    () => ({
      assemblyViewLocked,
      lockAssemblyView,
      programViewLocked,
      lockProgramView,
      unlockProgramView,
      resetViewLocks,
    }),
    [
      assemblyViewLocked,
      lockAssemblyView,
      programViewLocked,
      lockProgramView,
      unlockProgramView,
      resetViewLocks,
    ],
  );

  return (
    <DiyLabViewLockContext.Provider value={value}>
      {children}
    </DiyLabViewLockContext.Provider>
  );
}

export function useDiyLabViewLock(): DiyLabViewLockContextValue {
  const ctx = useContext(DiyLabViewLockContext);
  if (!ctx) {
    return {
      assemblyViewLocked: false,
      lockAssemblyView: () => {},
      programViewLocked: false,
      lockProgramView: () => {},
      unlockProgramView: () => {},
      resetViewLocks: () => {},
    };
  }
  return ctx;
}
