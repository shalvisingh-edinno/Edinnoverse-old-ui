'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

const LEGACY_STORAGE_PREFIX = 'edinnoverse:wiring-lab:';

export interface WiringLabSessionData {
  placedComponents: string[];
  connections: Record<string, string>;
  selected: string | null;
  probeConnections: Record<string, string>;
  completeFired: boolean;
}

const EMPTY_SESSION: WiringLabSessionData = {
  placedComponents: [],
  connections: {},
  selected: null,
  probeConnections: {},
  completeFired: false,
};

interface WiringLabSessionContextValue {
  placedComponents: Set<string>;
  addPlacedComponent: (id: string) => void;
  removePlacedComponent: (id: string, terminalIds?: string[]) => void;
  connections: Record<string, string>;
  setConnections: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  selected: string | null;
  setSelected: React.Dispatch<React.SetStateAction<string | null>>;
  probeConnections: Record<string, string>;
  setProbeConnections: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  completeFired: boolean;
  setCompleteFired: React.Dispatch<React.SetStateAction<boolean>>;
  /** Replace the whole session (e.g. restore canonical completed circuit). */
  replaceSession: (next: WiringLabSessionData) => void;
  /** When true, place / remove / wire mutations are ignored (preview after Circuit Complete). */
  viewOnly: boolean;
  setViewOnly: (locked: boolean) => void;
  resetSession: () => void;
}

const WiringLabSessionContext = createContext<WiringLabSessionContextValue | null>(null);

export { WiringLabSessionContext };

/** Remove legacy persisted wiring keys (completed state comes from circuit spec + API). */
export function clearWiringLabSessionStorage(sessionKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(`${LEGACY_STORAGE_PREFIX}${sessionKey}`);
    localStorage.removeItem(`edinnoverse:wiring-lab-v2:${sessionKey}`);
  } catch {
    /* ignore */
  }
}

export function WiringLabSessionProvider({
  sessionKey,
  initialViewOnly = false,
  children,
}: {
  sessionKey: string;
  initialViewOnly?: boolean;
  children: ReactNode;
}) {
  const [data, setData] = useState<WiringLabSessionData>(EMPTY_SESSION);
  const [viewOnly, setViewOnlyState] = useState(initialViewOnly);
  const viewOnlyRef = useRef(viewOnly);
  viewOnlyRef.current = viewOnly;

  const setViewOnly = useCallback((locked: boolean) => {
    viewOnlyRef.current = locked;
    setViewOnlyState(locked);
  }, []);

  useEffect(() => {
    clearWiringLabSessionStorage(sessionKey);
  }, [sessionKey]);

  useEffect(() => {
    if (initialViewOnly) setViewOnly(true);
  }, [initialViewOnly, setViewOnly]);

  const placedComponents = useMemo(
    () => new Set(data.placedComponents),
    [data.placedComponents],
  );

  const addPlacedComponent = useCallback((id: string) => {
    if (viewOnlyRef.current) return;
    setData((prev) => {
      if (prev.placedComponents.includes(id)) return prev;
      return { ...prev, placedComponents: [...prev.placedComponents, id] };
    });
  }, []);

  const removePlacedComponent = useCallback((id: string, terminalIds?: string[]) => {
    if (viewOnlyRef.current) return;
    setData((prev) => {
      const nextConnections = { ...prev.connections };
      const nextProbeConnections = { ...prev.probeConnections };
      let clearedAny = false;

      if (terminalIds?.length) {
        for (const termId of terminalIds) {
          if (termId in nextConnections) {
            delete nextConnections[termId];
            clearedAny = true;
          }
          if (termId in nextProbeConnections) {
            delete nextProbeConnections[termId];
            clearedAny = true;
          }
          for (const [probeId, moduleId] of Object.entries(nextProbeConnections)) {
            if (moduleId === termId) {
              delete nextProbeConnections[probeId];
              clearedAny = true;
            }
          }
        }
      }

      const nextSelected =
        terminalIds?.length && prev.selected && terminalIds.includes(prev.selected)
          ? null
          : prev.selected;

      return {
        ...prev,
        placedComponents: prev.placedComponents.filter((item) => item !== id),
        connections: nextConnections,
        probeConnections: nextProbeConnections,
        selected: nextSelected,
        completeFired: clearedAny ? false : prev.completeFired,
      };
    });
  }, []);

  const setConnections = useCallback<React.Dispatch<React.SetStateAction<Record<string, string>>>>(
    (updater) => {
      if (viewOnlyRef.current) return;
      setData((prev) => ({
        ...prev,
        connections: typeof updater === 'function' ? updater(prev.connections) : updater,
        completeFired: false,
      }));
    },
    [],
  );

  const setSelected = useCallback<React.Dispatch<React.SetStateAction<string | null>>>(
    (updater) => {
      if (viewOnlyRef.current) return;
      setData((prev) => ({
        ...prev,
        selected: typeof updater === 'function' ? updater(prev.selected) : updater,
      }));
    },
    [],
  );

  const setProbeConnections = useCallback<
    React.Dispatch<React.SetStateAction<Record<string, string>>>
  >((updater) => {
    if (viewOnlyRef.current) return;
    setData((prev) => ({
      ...prev,
      probeConnections: typeof updater === 'function' ? updater(prev.probeConnections) : updater,
      completeFired: false,
    }));
  }, []);

  const setCompleteFired = useCallback<React.Dispatch<React.SetStateAction<boolean>>>(
    (updater) => {
      setData((prev) => ({
        ...prev,
        completeFired: typeof updater === 'function' ? updater(prev.completeFired) : updater,
      }));
    },
    [],
  );

  const replaceSession = useCallback((next: WiringLabSessionData) => {
    setData({
      placedComponents: [...next.placedComponents],
      connections: { ...next.connections },
      selected: next.selected,
      probeConnections: { ...next.probeConnections },
      completeFired: next.completeFired,
    });
  }, []);

  const resetSession = useCallback(() => {
    viewOnlyRef.current = false;
    setViewOnlyState(false);
    setData(EMPTY_SESSION);
    clearWiringLabSessionStorage(sessionKey);
  }, [sessionKey]);

  const value = useMemo<WiringLabSessionContextValue>(() => ({
    placedComponents,
    addPlacedComponent,
    removePlacedComponent,
    connections: data.connections,
    setConnections,
    selected: data.selected,
    setSelected,
    probeConnections: data.probeConnections,
    setProbeConnections,
    completeFired: data.completeFired,
    setCompleteFired,
    replaceSession,
    viewOnly,
    setViewOnly,
    resetSession,
  }), [
    placedComponents,
    addPlacedComponent,
    removePlacedComponent,
    data.connections,
    setConnections,
    data.selected,
    setSelected,
    data.probeConnections,
    setProbeConnections,
    data.completeFired,
    setCompleteFired,
    replaceSession,
    viewOnly,
    setViewOnly,
    resetSession,
  ]);

  return (
    <WiringLabSessionContext.Provider value={value}>
      {children}
    </WiringLabSessionContext.Provider>
  );
}

export function useWiringLabSession(): WiringLabSessionContextValue {
  const ctx = useContext(WiringLabSessionContext);
  if (!ctx) {
    throw new Error('useWiringLabSession must be used within WiringLabSessionProvider');
  }
  return ctx;
}

export function useOptionalWiringLabSession(): WiringLabSessionContextValue | null {
  return useContext(WiringLabSessionContext);
}
