'use client';

import {
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
} from 'react';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import confetti from 'canvas-confetti';
import { ClientCanvas } from '@/components/three/ClientCanvas';
import { DiyImmersiveAssemblyShell } from '@/components/domain/DiyImmersiveAssemblyShell';
import { DiyComponentTrayCard } from '@/components/domain/DiyComponentTrayCard';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DIY_LAB_SCENE_CAMERA } from '@/lib/diy-lab-viewport';
import type { CircuitLegendItem } from '@/lib/diy-immersive-lab-config';
import type { CircuitWiringSpec, WiringLabSessionSnapshot } from './evaluateCircuitWiring';
import { createWiringEvaluateComplete } from './evaluateCircuitWiring';
import {
  buildComponentTerminalMap,
  getActiveTerminalIds,
  pruneConnectionEntries,
  pruneProbeConnectionEntries,
} from './wiringConnectionUtils';
import { useDiyLabViewLock } from '@/features/diy/shared/DiyLabViewLockContext';
import { useAssemblyCelebration } from './useAssemblyCelebration';
import {
  isCircuitCompleteStatus,
  isRightConnectionStatus,
  isWrongConnectionStatus,
  useWiringLabSounds,
} from './useWiringLabSounds';
import {
  WiringLabSessionProvider,
  useWiringLabSession,
  WiringLabSessionContext,
} from './wiringLabSession';
import { formatCircuitAssemblyDetail, setDiyActivityDetail } from '@/features/chatbot/activityContext';

export const WIRING_LAB_ACCENT = '#ab47bc';
export const WIRING_LAB_ACCENT_LIGHT = '#ce93d8';

export interface WiringLabComponentDef {
  id: string;
  label: string;
  modelUrl: string;
  /** Tray thumbnail for parts drawn in code rather than loaded from a GLB. */
  preview?: ReactNode;
}

export interface CircuitLegendLine {
  color: string;
  text: string;
}

export interface WiringLabShellProps {
  sessionKey: string;
  componentDefs: WiringLabComponentDef[];
  totalConnections: number;
  completeToken: string;
  circuitLegendLines?: CircuitLegendLine[][];
  circuitLegend?: CircuitLegendItem[];
  initialStatusMsg?: string;
  placedWiringHint?: string;
  onComplete?: (options?: { navigate?: boolean }) => void;
  /** Clear terminal wires when removing a component (e.g. obstacle lab). */
  componentTerminalMap?: Record<string, string[]>;
  /** Persist assembly state on wiring changes (e.g. obstacle snapshot). */
  onSessionChange?: (session: WiringLabSessionSnapshot) => void;
  /** Effect-based completion — verifies every required terminal is wired correctly. */
  evaluateComplete?: (session: WiringLabSessionSnapshot) => boolean;
  /** Declarative wiring spec; builds evaluateComplete when evaluateComplete is omitted. */
  circuitSpec?: CircuitWiringSpec;
  renderScene: (props: {
    onStatus: (msg: string, ok: boolean) => void;
    placedComponents: Set<string>;
    onRemoveComponent: (id: string) => void;
  }) => ReactNode;
}

export type { WiringLabSessionSnapshot, CircuitWiringSpec } from './evaluateCircuitWiring';

export function linesToCircuitLegend(lines: CircuitLegendLine[][]): CircuitLegendItem[] {
  return lines.flat().map((item) => ({ label: item.text, color: item.color }));
}

/** @deprecated Legend is rendered by DiyImmersiveLabLayout */
export function CircuitLegendPanel({ lines: _lines }: { lines: CircuitLegendLine[][] }) {
  return null;
}

export default function WiringLabShell(props: WiringLabShellProps) {
  const parentSession = useContext(WiringLabSessionContext);
  if (parentSession) {
    return <WiringLabShellInner {...props} />;
  }
  return (
    <WiringLabSessionProvider sessionKey={props.sessionKey}>
      <WiringLabShellInner {...props} />
    </WiringLabSessionProvider>
  );
}

function WiringLabShellInner({
  componentDefs,
  completeToken,
  circuitLegendLines,
  circuitLegend,
  onComplete,
  componentTerminalMap,
  onSessionChange,
  evaluateComplete,
  circuitSpec,
  renderScene,
}: WiringLabShellProps) {
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? WIRING_LAB_ACCENT;

  const {
    placedComponents,
    addPlacedComponent,
    removePlacedComponent,
    connections,
    probeConnections,
    completeFired,
    setCompleteFired,
    replaceSession,
    setViewOnly,
  } = useWiringLabSession();
  const { assemblyViewLocked } = useDiyLabViewLock();

  const [status, setStatus] = useState<{ msg: string; ok: boolean } | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const { playWrong, playRight, playComplete } = useWiringLabSounds();
  const {
    showCelebration,
    previewMode,
    onCircuitComplete,
    openPreview,
    closePreview,
    continueFromAssembly,
  } = useAssemblyCelebration(onComplete);

  const assemblyLocked = showCelebration || previewMode || assemblyViewLocked;
  const canonicalAssemblySeededRef = useRef(false);

  // Keep session view-only while locked; do not unlock on Assemble unmount
  // (tab switches remount Part A but the lab stay locked after Show Preview).
  useEffect(() => {
    setViewOnly(assemblyLocked);
  }, [assemblyLocked, setViewOnly]);

  // Stage Progress `assembly_completed` → always show canonical wired circuit (view-only).
  useLayoutEffect(() => {
    if (!assemblyViewLocked) {
      canonicalAssemblySeededRef.current = false;
      return;
    }
    if (!circuitSpec || canonicalAssemblySeededRef.current) return;

    canonicalAssemblySeededRef.current = true;
    replaceSession({
      placedComponents: [...circuitSpec.requiredComponentIds],
      connections: { ...circuitSpec.correctConnections },
      selected: null,
      probeConnections: { ...(circuitSpec.probeModuleConnections ?? {}) },
      completeFired: true,
    });
    setViewOnly(true);
    setStatus({ msg: completeToken, ok: true });
  }, [
    assemblyViewLocked,
    circuitSpec,
    completeToken,
    replaceSession,
    setViewOnly,
  ]);

  const allPlaced = placedComponents.size === componentDefs.length;
  const placedCount = placedComponents.size;
  const resolvedLegend = useMemo(() => {
    if (circuitLegend?.length) return circuitLegend;
    if (circuitLegendLines?.length) return linesToCircuitLegend(circuitLegendLines);
    return [];
  }, [circuitLegend, circuitLegendLines]);

  const resolvedComponentTerminalMap = useMemo(() => {
    if (componentTerminalMap) return componentTerminalMap;
    if (!circuitSpec) return undefined;
    return buildComponentTerminalMap(
      circuitSpec.requiredComponentIds,
      Object.keys(circuitSpec.correctConnections),
      circuitSpec.probeModuleConnections,
    );
  }, [componentTerminalMap, circuitSpec]);

  const sessionSnapshot = useMemo<WiringLabSessionSnapshot>(() => {
    const activeTerminalIds = resolvedComponentTerminalMap
      ? getActiveTerminalIds(resolvedComponentTerminalMap, placedComponents)
      : null;

    if (!activeTerminalIds) {
      return { placedComponents, connections, probeConnections };
    }

    return {
      placedComponents,
      connections: pruneConnectionEntries(connections, activeTerminalIds),
      probeConnections: pruneProbeConnectionEntries(probeConnections, activeTerminalIds),
    };
  }, [placedComponents, connections, probeConnections, resolvedComponentTerminalMap]);

  const resolvedEvaluateComplete = useMemo(() => {
    if (evaluateComplete) return evaluateComplete;
    if (!circuitSpec) return undefined;
    return createWiringEvaluateComplete(circuitSpec);
  }, [evaluateComplete, circuitSpec]);

  useEffect(() => {
    onSessionChange?.(sessionSnapshot);
  }, [onSessionChange, sessionSnapshot]);

  const placedKey = [...placedComponents].sort().join('|');
  const connectionKey = JSON.stringify(connections);
  const probeKey = JSON.stringify(probeConnections);
  const guideKey = resolvedLegend.map((item) => item.label).join('\n');

  useEffect(() => {
    setDiyActivityDetail(
      formatCircuitAssemblyDetail({
        components: componentDefs.map((part) => ({ id: part.id, label: part.label })),
        placedIds: placedKey ? placedKey.split('|') : [],
        connections,
        correctConnections: circuitSpec?.correctConnections,
        probeConnections,
        correctProbeConnections: circuitSpec?.probeModuleConnections,
        statusMessage: status?.msg ?? null,
        wiringGuide: guideKey ? guideKey.split('\n') : [],
        completeToken,
      }),
    );
    return () => setDiyActivityDetail('');
  }, [
    componentDefs,
    placedKey,
    connectionKey,
    probeKey,
    guideKey,
    connections,
    probeConnections,
    circuitSpec,
    status,
    completeToken,
  ]);

  useEffect(() => {
    // Restored / previously completed assemblies should not re-fire celebration.
    if (assemblyViewLocked) return;
    if (!resolvedEvaluateComplete || completeFired) return;
    if (!resolvedEvaluateComplete(sessionSnapshot)) return;

    setCompleteFired(true);
    playComplete();
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.55 },
      colors: [accent, '#00e676', '#ffffff', '#ffd740'],
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.65, x: 0.3 },
        colors: [accent, '#ffffff', '#ffd740'],
      });
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.65, x: 0.7 },
        colors: [accent, '#00e676', '#ff6b6b'],
      });
    }, 350);
    onCircuitComplete();
  }, [
    assemblyViewLocked,
    resolvedEvaluateComplete,
    sessionSnapshot,
    completeFired,
    setCompleteFired,
    playComplete,
    onCircuitComplete,
    accent,
  ]);

  const triggerStatusCompletion = (msg: string, ok: boolean) => {
    if (resolvedEvaluateComplete || completeFired) return;
    if (!isCircuitCompleteStatus(msg, ok, completeToken)) return;

    setCompleteFired(true);
    playComplete();
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.55 },
      colors: [accent, '#00e676', '#ffffff', '#ffd740'],
    });
    window.setTimeout(() => {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.65, x: 0.3 },
        colors: [accent, '#ffffff', '#ffd740'],
      });
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.65, x: 0.7 },
        colors: [accent, '#00e676', '#ff6b6b'],
      });
    }, 350);
    onCircuitComplete();
  };

  const handleStatus = (msg: string, ok: boolean) => {
    setStatus({ msg, ok });
    if (isWrongConnectionStatus(msg, ok)) playWrong();
    else if (isRightConnectionStatus(msg, ok)) playRight();
    triggerStatusCompletion(msg, ok);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (assemblyLocked) return;
    const id = e.dataTransfer.getData('componentId');
    if (!id || placedComponents.has(id)) return;
    const def = componentDefs.find((d) => d.id === id);
    addPlacedComponent(id);
    const nextCount = placedComponents.size + 1;
    setStatus({
      msg: allPlaced || nextCount >= componentDefs.length
        ? 'All components placed! Now click a glowing terminal, then click the matching Arduino pin.'
        : `${def?.label ?? 'Component'} placed! Drag the remaining component(s) too.`,
      ok: true,
    });
  };

  const handleRemove = (id: string) => {
    if (assemblyLocked) return;
    removePlacedComponent(id, resolvedComponentTerminalMap?.[id]);
    setStatus({ msg: 'Component removed — drag it back to re-place it.', ok: true });
  };

  return (
    <DiyImmersiveAssemblyShell
      placedCount={placedCount}
      totalCount={componentDefs.length}
      allPlaced={allPlaced}
      status={status}
      showCelebration={showCelebration}
      onOpenPreview={openPreview}
      onContinue={continueFromAssembly}
      previewMode={previewMode}
      onClosePreview={closePreview}
      circuitLegend={resolvedLegend}
      dragOver={dragOver}
      onDragOver={(e: DragEvent<HTMLDivElement>) => {
        if (assemblyLocked) return;
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      sidebar={componentDefs.map((def, idx) => (
        <DiyComponentTrayCard
          key={def.id}
          id={def.id}
          label={def.label}
          modelUrl={def.modelUrl}
          preview={def.preview}
          placed={placedComponents.has(def.id)}
          stepNum={idx + 1}
          locked={assemblyLocked}
          onDragStart={() => {}}
          onRemove={assemblyLocked ? undefined : handleRemove}
        />
      ))}
    >
      <div className="relative h-full min-h-0 w-full">
        <DiyModelsLoadingCover accent={accent} />
        <ClientCanvas
          style={{ width: '100%', height: '100%', background: 'transparent' }}
          camera={DIY_LAB_SCENE_CAMERA}
          shadows
          gl={{
            alpha: true,
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
        >
          <Suspense fallback={null}>
            {renderScene({
              onStatus: handleStatus,
              placedComponents,
              onRemoveComponent: assemblyLocked ? () => {} : handleRemove,
            })}
          </Suspense>
          <OrbitControls
            enablePan={false}
            minDistance={4}
            maxDistance={20}
            minPolarAngle={Math.PI / 8}
            maxPolarAngle={Math.PI / 2.1}
          />
        </ClientCanvas>
      </div>
    </DiyImmersiveAssemblyShell>
  );
}
