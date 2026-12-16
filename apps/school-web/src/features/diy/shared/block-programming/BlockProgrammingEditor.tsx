'use client';

import { useMemo, useRef, useState, useEffect, type DragEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  X, Play, Square, ChevronUp, ChevronDown, AlertCircle, RotateCcw, Lock,
} from 'lucide-react';
import { useOptionalWiringLabSession } from '@/features/diy/shared/assembly';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { useDiyLabViewLock } from '@/features/diy/shared/DiyLabViewLockContext';
import { SyntaxHighlight } from './SyntaxHighlight';
import { setDiyArduinoSketch } from '@/features/diy/shared/push-to-hardware/sketchStore';
import { formatBlockProgrammingDetail, setDiyActivityDetail } from '@/features/chatbot/activityContext';
import { buildProgramFromCompletedSolution } from './completedSolution';
import { stripCppComments } from './stripCppComments';
import type { BlockDef, BlockProgrammingConfig, PlacedBlock } from './types';

type EditorZone = 'variables' | 'setup' | 'loop' | 'functions';

let idSeed = 0;
function mkBlock(type: string): PlacedBlock {
  return { type, id: `blk_${++idSeed}` };
}

function describeSequenceMismatch(
  actual: string[],
  expected: string[] | undefined,
  defs: BlockDef[],
): string | null {
  if (!expected?.length) return null;
  const label = (type: string) => defs.find((def) => def.type === type)?.label ?? type;
  const length = Math.max(actual.length, expected.length);
  for (let i = 0; i < length; i += 1) {
    if (actual[i] === expected[i]) continue;
    const step = i + 1;
    if (!actual[i]) return `Loop step ${step} is missing “${label(expected[i])}”.`;
    if (!expected[i]) return `Loop step ${step} has an extra “${label(actual[i])}”.`;
    return `Loop step ${step} should be “${label(expected[i])}”, not “${label(actual[i])}”.`;
  }
  return null;
}

function PaletteBlock({
  block,
  onAdd,
  disabled,
  /** When true, finishing a drag also adds the block (no drop-target required). */
  addOnDragEnd = false,
}: {
  block: BlockDef;
  onAdd: (block: BlockDef) => void;
  disabled?: boolean;
  addOnDragEnd?: boolean;
}) {
  const draggedRef = useRef(false);

  return (
    <div
      draggable={!disabled}
      onDragStart={(e: DragEvent) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        draggedRef.current = true;
        e.dataTransfer.setData('blockType', block.type);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      onDragEnd={() => {
        if (disabled) return;
        if (addOnDragEnd && draggedRef.current) {
          onAdd(block);
        }
        // Defer clear so the trailing click after a drag is ignored.
        window.setTimeout(() => {
          draggedRef.current = false;
        }, 0);
      }}
      onClick={() => {
        if (disabled || draggedRef.current) return;
        onAdd(block);
      }}
      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl select-none transition-transform ${
        disabled
          ? 'cursor-default opacity-45'
          : 'cursor-grab active:cursor-grabbing hover:scale-[1.02] hover:translate-x-0.5'
      }`}
      style={{ background: `${block.color}14`, border: `1.5px solid ${block.color}30` }}
    >
      <span className="text-base leading-none">{block.icon}</span>
      <div className="min-w-0">
        <div className="text-xs font-bold text-slate-800 leading-none mb-0.5">{block.label}</div>
        <div className="text-[10px] text-slate-500 font-mono">{block.sub}</div>
      </div>
    </div>
  );
}

function PlacedBlockRow({
  block,
  idx,
  total,
  allDefs,
  onRemove,
  onMoveUp,
  onMoveDown,
  isDragOver,
  onDragOver,
  onDrop,
  onDragStart,
  indentedBlockTypes,
  indentDepths,
  readOnly,
}: {
  block: PlacedBlock;
  idx: number;
  total: number;
  allDefs: BlockDef[];
  onRemove: (idx: number) => void;
  onMoveUp: (idx: number) => void;
  onMoveDown: (idx: number) => void;
  isDragOver?: boolean;
  onDragOver?: (idx: number) => void;
  onDrop?: (idx: number) => void;
  onDragStart?: (idx: number) => void;
  indentedBlockTypes?: string[];
  indentDepths?: Record<string, number>;
  readOnly?: boolean;
}) {
  const def = allDefs.find((p) => p.type === block.type);
  if (!def) return null;

  const isChild = indentedBlockTypes?.includes(block.type) ?? false;
  const depth = indentDepths ? (indentDepths[block.type] ?? 0) : (isChild ? 1 : 0);

  return (
    <div
      className="relative group"
      onDragOver={(e) => { e.preventDefault(); onDragOver?.(idx); }}
      onDrop={(e) => { e.preventDefault(); onDrop?.(idx); }}
    >
      {isDragOver && (
        <div className="h-0.5 rounded-full mx-2 mb-1.5 shrink-0" style={{ background: '#2563eb', boxShadow: '0 0 6px #2563eb44' }} />
      )}
      <div
        draggable={!readOnly}
        onDragStart={(e) => {
          if (readOnly) return;
          e.dataTransfer.setData('reorderIdx', String(idx));
          onDragStart?.(idx);
        }}
        className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl ${readOnly ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}`}
        style={{
          background: `${def.color}18`,
          border: `1.5px solid ${def.color}33`,
          marginLeft: depth * 16,
        }}
      >
        <span className="text-sm leading-none mt-0.5 shrink-0">{def.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-bold text-slate-800 leading-snug break-words">{def.label}</div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5 break-all">{def.sub}</div>
        </div>
        {!readOnly && (
        <div className="flex items-center gap-0.5 shrink-0 opacity-60 group-hover:opacity-100 transition-opacity">
          <button type="button" onClick={() => onMoveUp(idx)} disabled={idx === 0}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-black/5 disabled:opacity-20 disabled:cursor-not-allowed">
            <ChevronUp size={12} />
          </button>
          <button type="button" onClick={() => onMoveDown(idx)} disabled={idx === total - 1}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-black/5 disabled:opacity-20 disabled:cursor-not-allowed">
            <ChevronDown size={12} />
          </button>
          <button type="button" onClick={() => onRemove(idx)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-black/5">
            <X size={12} />
          </button>
        </div>
        )}
      </div>
    </div>
  );
}

function DropZone({
  label,
  color,
  icon,
  blocks,
  allDefs,
  onDrop,
  onRemove,
  onMoveUp,
  onMoveDown,
  dragOverIdx,
  onBlockDragOver,
  onBlockDrop,
  onBlockReorderStart,
  indentedBlockTypes,
  indentDepths,
  locked,
  viewOnly,
}: {
  label: string;
  color: string;
  icon: string;
  blocks: PlacedBlock[];
  allDefs: BlockDef[];
  onDrop: (e: React.DragEvent) => void;
  onRemove: (idx: number) => void;
  onMoveUp: (idx: number) => void;
  onMoveDown: (idx: number) => void;
  dragOverIdx: number | null;
  onBlockDragOver: (idx: number) => void;
  onBlockDrop: (idx: number) => void;
  onBlockReorderStart: (idx: number) => void;
  indentedBlockTypes?: string[];
  indentDepths?: Record<string, number>;
  locked?: boolean;
  viewOnly?: boolean;
}) {
  const [zoneOver, setZoneOver] = useState(false);
  const readOnly = Boolean(locked || viewOnly);
  const badgeLabel = viewOnly
    ? 'view'
    : locked
      ? 'auto'
      : `${blocks.length} block${blocks.length !== 1 ? 's' : ''}`;

  return (
    <div
      className="shrink-0 flex flex-col rounded-2xl overflow-hidden"
      style={{
        border: `1.5px dashed ${zoneOver ? `${color}66` : 'rgba(0,0,0,0.12)'}`,
        background: zoneOver ? `${color}0a` : 'rgba(0,0,0,0.02)',
        transition: 'border-color 0.15s, background 0.15s',
      }}
      onDragOver={(e) => { if (!readOnly) { e.preventDefault(); setZoneOver(true); } }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setZoneOver(false);
      }}
      onDrop={(e) => {
        if (readOnly) return;
        e.preventDefault();
        setZoneOver(false);
        onDrop(e);
      }}
    >
      {/* Sticky section header */}
      <div
        className="flex items-center gap-2 px-3 py-2.5 shrink-0 sticky top-0 z-10"
        style={{ background: `${color}12`, borderBottom: `1px solid ${color}22` }}
      >
        <span className="text-base leading-none">{icon}</span>
        <span className="text-[11px] font-black font-mono uppercase tracking-widest" style={{ color }}>
          {label}
        </span>
        <span
          className="ml-auto text-[10px] font-mono px-2 py-0.5 rounded-full flex items-center gap-1"
          style={{ background: `${color}18`, color: `${color}cc`, border: `1px solid ${color}30` }}
        >
          {readOnly && <Lock size={9} />}
          {badgeLabel}
        </span>
      </div>

      <div className="p-3 pt-2">
        {blocks.length === 0 ? (
          <div
            className="flex items-center justify-center text-[11px] font-mono rounded-xl min-h-[64px]"
            style={{ color: 'rgba(0,0,0,0.3)', border: '1px dashed rgba(0,0,0,0.12)', background: 'rgba(0,0,0,0.03)' }}
          >
            {locked && !viewOnly ? 'Generated from Part A assembly' : viewOnly ? 'No blocks' : 'Drop blocks here'}
          </div>
        ) : (
          <div
            className="flex flex-col gap-2 max-h-[min(320px,50vh)] overflow-y-auto pr-0.5"
            style={{ scrollbarWidth: 'thin' }}
          >
            {blocks.map((b, i) => (
              <PlacedBlockRow
                key={b.id}
                block={b}
                idx={i}
                total={blocks.length}
                allDefs={allDefs}
                onRemove={readOnly ? () => {} : onRemove}
                onMoveUp={readOnly ? () => {} : onMoveUp}
                onMoveDown={readOnly ? () => {} : onMoveDown}
                isDragOver={!readOnly && dragOverIdx === i}
                onDragOver={onBlockDragOver}
                onDrop={onBlockDrop}
                onDragStart={onBlockReorderStart}
                indentedBlockTypes={indentedBlockTypes}
                indentDepths={indentDepths}
                readOnly={readOnly}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export interface BlockProgrammingEditorProps {
  config: BlockProgrammingConfig;
  onComplete?: () => void;
}

export function BlockProgrammingEditor({ config, onComplete }: BlockProgrammingEditorProps) {
  const [setupBlocks, setSetupBlocks] = useState<PlacedBlock[]>([]);
  const [loopBlocks, setLoopBlocks] = useState<PlacedBlock[]>([]);
  const [variableBlocks, setVariableBlocks] = useState<PlacedBlock[]>([]);
  const [functionBlocks, setFunctionBlocks] = useState<PlacedBlock[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [failHint, setFailHint] = useState<string | null>(null);
  const [threshold, setThreshold] = useState(config.defaultThreshold ?? 40);
  const simSlider = config.previewSimSlider ?? (config.PreviewComponent ? {
    label: 'Simulated Moisture',
    min: 0,
    max: 100,
    lowLabel: 'Dry',
    highLabel: 'Wet',
    defaultValue: 30,
  } : null);
  const [simValue, setSimValue] = useState(simSlider?.defaultValue ?? 30);
  const [previewRunning, setPreviewRunning] = useState(false);
  const { programViewLocked, lockProgramView, unlockProgramView } = useDiyLabViewLock();
  const [showCelebration, setShowCelebration] = useState(false);
  const [programPreviewMode, setProgramPreviewMode] = useState(false);
  const reorderSrc = useRef<number | null>(null);
  const [dragZone, setDragZone] = useState<EditorZone | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const wiringSession = useOptionalWiringLabSession();
  const setupLocked = config.setupLocked ?? false;
  const getAutoSetupBlocks = config.getAutoSetupBlocks;
  const hasVariablesZone = Boolean(config.palette.variables?.length);
  const hasFunctionsZone = Boolean(config.palette.functions?.length);
  const directCodeWrite = Boolean(config.directCodeWrite);
  const viewOnly = programPreviewMode || programViewLocked;
  const editingLocked = showCelebration || viewOnly;
  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? config.themeAccent ?? '#ab47bc';

  const hydratedRef = useRef(false);

  useEffect(() => {
    if (programViewLocked) setProgramPreviewMode(true);
    else setProgramPreviewMode(false);
  }, [programViewLocked]);

  useEffect(() => {
    if (!showCelebration) return;
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.55 },
      colors: [accent, '#00e676', '#ffffff', '#ffd740'],
    });
    const t = window.setTimeout(() => {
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
    return () => window.clearTimeout(t);
  }, [showCelebration, accent]);

  useEffect(() => {
    if (hydratedRef.current) return;

    const saved = config.loadProgram?.();
    if (saved && (saved.loopBlocks.length > 0 || (saved.variableBlocks?.length ?? 0) > 0 || (saved.setupBlocks?.length ?? 0) > 0 || (saved.functionBlocks?.length ?? 0) > 0)) {
      setVariableBlocks(saved.variableBlocks ?? []);
      setSetupBlocks(saved.setupBlocks ?? []);
      setLoopBlocks(saved.loopBlocks);
      setFunctionBlocks(saved.functionBlocks ?? []);
      setThreshold(saved.threshold);
      hydratedRef.current = true;
      return;
    }

    // No saved program yet — leave empty so the student builds it.
    // (View-only completed-solution restore only when explicitly locked.)
    if (programViewLocked && config.completedSolution) {
      const built = buildProgramFromCompletedSolution(
        config.completedSolution,
        config.defaultThreshold,
      );
      setVariableBlocks(built.variableBlocks);
      setSetupBlocks(built.setupBlocks);
      setLoopBlocks(built.loopBlocks);
      setFunctionBlocks(built.functionBlocks);
      setThreshold(built.threshold);
    }
    hydratedRef.current = true;
  }, [config, programViewLocked]);

  useEffect(() => {
    if (!getAutoSetupBlocks || programViewLocked) return;
    // Never overwrite a restored / student-built setup — only fill when empty.
    if (setupBlocks.length > 0) return;
    setSetupBlocks(getAutoSetupBlocks(wiringSession ? {
      connections: wiringSession.connections,
      placedComponents: wiringSession.placedComponents,
      assemblyComplete: wiringSession.completeFired,
    } : undefined));
  }, [
    getAutoSetupBlocks,
    wiringSession?.connections,
    wiringSession?.placedComponents,
    wiringSession?.completeFired,
    programViewLocked,
    setupBlocks.length,
  ]);

  function persistFullProgram(
    nextLoop = loopBlocks,
    nextThreshold = threshold,
    nextVariables = variableBlocks,
    nextSetup = setupBlocks,
    nextFunctions = functionBlocks,
  ) {
    if (!config.persistProgram) return;
    config.persistProgram(nextLoop, nextThreshold, nextVariables, nextSetup, nextFunctions);
  }

  useEffect(() => {
    if (!hydratedRef.current || !config.persistProgram) return;
    if (loopBlocks.length === 0 && variableBlocks.length === 0 && setupBlocks.length === 0 && functionBlocks.length === 0) return;
    // Write immediately. A delayed save was cleared when the student left Coding,
    // so the program was gone when they came back.
    persistFullProgram();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- persist snapshot of current workspace
  }, [loopBlocks, variableBlocks, setupBlocks, functionBlocks, threshold, config.persistProgram]);

  const allDefs = useMemo(
    () => [
      ...(config.palette.variables ?? []),
      ...config.palette.setup,
      ...config.palette.loop,
      ...(config.palette.functions ?? []),
    ],
    [config.palette],
  );
  const rawCode = config.blocksToCode(setupBlocks, loopBlocks, threshold, variableBlocks, functionBlocks);
  const code = config.preserveComments ? rawCode : stripCppComments(rawCode);

  useEffect(() => {
    setDiyArduinoSketch(code);
  }, [code]);

  useEffect(() => {
    const labelOf = (block: PlacedBlock) =>
      allDefs.find((def) => def.type === block.type)?.label ?? block.type;
    const hasFunctions = Boolean(config.palette.functions?.length) || functionBlocks.length > 0;
    setDiyActivityDetail(
      formatBlockProgrammingDetail({
        variableLabels: hasVariablesZone ? variableBlocks.map(labelOf) : undefined,
        setupLabels: setupBlocks.map(labelOf),
        loopLabels: loopBlocks.map(labelOf),
        functionLabels: hasFunctions ? functionBlocks.map(labelOf) : undefined,
        hint: config.hint,
        checkResult: result,
        failHint,
        previewRunning,
      }),
    );
    return () => setDiyActivityDetail('');
  }, [
    allDefs,
    variableBlocks,
    setupBlocks,
    loopBlocks,
    functionBlocks,
    hasVariablesZone,
    config.palette.functions,
    config.hint,
    result,
    failHint,
    previewRunning,
  ]);

  const loopColor = config.loopZoneColor ?? accent;
  const indentDepths = config.indentDepths;
  const indentedBlockTypes = config.indentedBlockTypes ?? [
    'LED_ON', 'BUZZER_ON', 'OLED_SHOW_DRY', 'OLED_SHOW_OK', 'OLED_SHOW_GRANTED',
    'OLED_SHOW_DENIED', 'OLED_SHOW_SPEED', 'SERVO_OPEN', 'SEGMENT_SHOW',
  ];

  const PreviewComponent = config.PreviewComponent;
  const simBehavior = config.getSimBehavior?.(loopBlocks) ?? {
    hasRead: false,
    hasIfDry: false,
    hasLedOn: false,
  };
  const simEffective = previewRunning && (
    config.isSimEffective?.(simBehavior) ?? (
      simBehavior.hasRead && simBehavior.hasIfDry && simBehavior.hasLedOn
    )
  );
  const simMoistureLevel = previewRunning ? simValue : (simSlider?.max ?? 100) / 2;
  const thresholdPanel = config.thresholdPanel === null
    ? null
    : (config.thresholdPanel ?? (config.defaultThreshold !== undefined ? {
      label: 'Dry Threshold',
      min: 10,
      max: 90,
      unit: '%',
      helpText: (value: number) => `Alert when moisture < ${value}%`,
    } : null));

  function setterFor(zone: EditorZone) {
    if (zone === 'variables') return setVariableBlocks;
    if (zone === 'setup') return setSetupBlocks;
    if (zone === 'loop') return setLoopBlocks;
    return setFunctionBlocks;
  }

  function addBlock(def: BlockDef, zone: EditorZone) {
    if (editingLocked) return;
    if (zone === 'setup' && setupLocked) return;
    const block = mkBlock(def.type);
    setterFor(zone)((prev) => [...prev, block]);
    setResult(null);
  }

  /** Route a palette block to its own zone (variables / setup / loop / functions). */
  function zoneForDef(def: BlockDef): EditorZone | null {
    if ((config.palette.variables ?? []).some((b) => b.type === def.type)) return 'variables';
    if (config.palette.setup.some((b) => b.type === def.type)) return 'setup';
    if (config.palette.loop.some((b) => b.type === def.type)) return 'loop';
    if ((config.palette.functions ?? []).some((b) => b.type === def.type)) return 'functions';
    return null;
  }

  function addPaletteBlock(def: BlockDef) {
    const zone = zoneForDef(def);
    if (!zone) return;
    addBlock(def, zone);
  }

  function handleDrop(e: React.DragEvent, zone: EditorZone) {
    if (editingLocked) return;
    if (zone === 'setup' && setupLocked) return;
    const blockType = e.dataTransfer.getData('blockType');
    const reorderIdx = e.dataTransfer.getData('reorderIdx');

    if (reorderIdx !== '') {
      const srcIdx = parseInt(reorderIdx, 10);
      setterFor(zone)((prev) => {
        const arr = [...prev];
        const [moved] = arr.splice(srcIdx, 1);
        arr.push(moved);
        return arr;
      });
      reorderSrc.current = null;
      return;
    }

    if (blockType) {
      const def = allDefs.find((b) => b.type === blockType);
      if (!def) return;
      // Direct-write mode: always route to the block's own zone (ignore drop target).
      if (directCodeWrite) {
        addPaletteBlock(def);
        return;
      }
      const owner = zoneForDef(def);
      if (owner !== zone) { setMistakes((m) => m + 1); return; }
      addBlock(def, zone);
    }
  }

  function removeBlock(zone: EditorZone, idx: number) {
    if (editingLocked) return;
    setterFor(zone)((prev) => prev.filter((_, i) => i !== idx));
    setMistakes((m) => m + 1);
    setResult(null);
  }

  function moveBlock(zone: EditorZone, idx: number, dir: number) {
    if (editingLocked) return;
    setterFor(zone)((prev) => {
      const arr = [...prev];
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= arr.length) return arr;
      [arr[idx], arr[swapIdx]] = [arr[swapIdx], arr[idx]];
      return arr;
    });
  }

  function handleBlockReorderDrop(zone: EditorZone, targetIdx: number) {
    if (editingLocked) return;
    const srcIdx = reorderSrc.current;
    if (srcIdx === null || srcIdx === targetIdx) return;
    setterFor(zone)((prev) => {
      const arr = [...prev];
      const [moved] = arr.splice(srcIdx, 1);
      arr.splice(targetIdx, 0, moved);
      return arr;
    });
    reorderSrc.current = null;
    setDragOverIdx(null);
  }

  function runPreview() {
    if (loopBlocks.length === 0 && setupBlocks.length === 0 && variableBlocks.length === 0 && functionBlocks.length === 0) {
      setMistakes((m) => m + 1);
      setResult('wrong');
      return;
    }
    setPreviewRunning((r) => !r);
    if (!viewOnly) setResult(null);
  }

  function verify() {
    if (editingLocked) return;
    const v = config.validate(setupBlocks, loopBlocks, variableBlocks, functionBlocks);
    if (v.perfect) {
      setResult('correct');
      setFailHint(null);
      persistFullProgram(loopBlocks, threshold, variableBlocks, setupBlocks, functionBlocks);
      setProgramPreviewMode(false);
      setShowCelebration(true);
    } else {
      setMistakes((m) => m + 1);
      setResult('wrong');
      const parts: string[] = [];
      if (v.variablesOk === false) parts.push('variables');
      if (!v.setupOk) parts.push('setup');
      if (!v.loopOk) parts.push('loop');
      if (v.functionsOk === false) parts.push('functions');
      const loopDetail = !v.loopOk
        ? describeSequenceMismatch(
          loopBlocks.map((b) => b.type),
          config.completedSolution?.loop,
          allDefs,
        )
        : null;
      setFailHint(
        loopDetail
          ?? (parts.length
            ? `Check ${parts.join(' + ')}: required blocks may be missing or out of order.`
            : null),
      );
    }
  }

  function openProgramPreview() {
    setShowCelebration(false);
    setProgramPreviewMode(true);
    lockProgramView();
  }

  function launchSimulation() {
    setShowCelebration(false);
    setProgramPreviewMode(true);
    lockProgramView();
    onComplete?.();
  }

  function resumeEditing() {
    setProgramPreviewMode(false);
    unlockProgramView();
  }

  function reset() {
    if (editingLocked) return;
    setVariableBlocks([]);
    let nextSetup: PlacedBlock[] = [];
    if (!setupLocked) {
      setSetupBlocks([]);
    } else if (config.getAutoSetupBlocks) {
      nextSetup = config.getAutoSetupBlocks(wiringSession ? {
        connections: wiringSession.connections,
        placedComponents: wiringSession.placedComponents,
        assemblyComplete: wiringSession.completeFired,
      } : undefined);
      setSetupBlocks(nextSetup);
    } else {
      setSetupBlocks([]);
    }
    setLoopBlocks([]);
    setFunctionBlocks([]);
    setPreviewRunning(false);
    setResult(null);
    setFailHint(null);
    setMistakes(0);
    setShowCelebration(false);
    // Clear session memory so remount does not restore the old program.
    config.clearProgram?.();
    if (!config.clearProgram) {
      persistFullProgram([], threshold, [], nextSetup, []);
    }
  }

  return (
    <div
      className="relative flex gap-3 lg:gap-4 h-full min-h-0 text-slate-800 p-3 lg:p-4"
      style={{ background: 'linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%)' }}
    >
      {showCelebration && (
        <div className="absolute inset-0 z-[200] flex flex-col items-center justify-center rounded-2xl bg-white/90 backdrop-blur-md">
          <div
            className="mb-3 text-7xl drop-shadow-[0_0_20px_rgba(255,215,64,0.55)]"
            style={{ animation: 'diy-bp-bounce 0.6s ease infinite alternate' }}
            aria-hidden
          >
            🎉
          </div>
          <div
            className="text-3xl font-black tracking-tight"
            style={{ color: accent, textShadow: `0 0 24px ${accent}44` }}
          >
            Program Complete!
          </div>
          <p className="mt-2 mb-7 text-sm text-slate-500">Your block sequence is correct — time to celebrate!</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={openProgramPreview}
              className="rounded-full px-6 py-2.5 text-sm font-extrabold text-white shadow-lg"
              style={{ background: `linear-gradient(90deg, ${accent}, ${accent}bb)` }}
            >
              🔍 Preview Block Programming
            </button>
            <button
              type="button"
              onClick={launchSimulation}
              className="rounded-full border border-slate-300 bg-slate-100 px-6 py-2.5 text-sm font-bold text-slate-700"
            >
              🚀 Launch Simulation →
            </button>
          </div>
          <style>{`@keyframes diy-bp-bounce{from{transform:translateY(0) scale(1)}to{transform:translateY(-18px) scale(1.15)}}`}</style>
        </div>
      )}

      {/* Palette */}
      <div
        className={`w-48 lg:w-56 shrink-0 flex flex-col gap-3 min-h-0 overflow-y-auto pr-1 ${editingLocked ? 'pointer-events-none opacity-45' : ''}`}
        style={{ scrollbarWidth: 'thin' }}
      >
        {thresholdPanel && (
        <div className="rounded-2xl p-3" style={{ background: `${accent}14`, border: `1px solid ${accent}33` }}>
          <div className="text-[10px] font-mono uppercase tracking-widest mb-1" style={{ color: `${accent}cc` }}>
            {thresholdPanel.label}
          </div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-slate-500 font-mono">{thresholdPanel.min}</span>
            <span className="text-xs font-black" style={{ color: accent }}>
              {threshold}{thresholdPanel.unit ?? ''}
            </span>
            <span className="text-[10px] text-slate-500 font-mono">{thresholdPanel.max}</span>
          </div>
          <input
            type="range" min={thresholdPanel.min} max={thresholdPanel.max} value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            disabled={editingLocked}
            className="w-full cursor-pointer disabled:opacity-40"
            style={{ accentColor: accent }}
          />
          {thresholdPanel.helpText && (
            <div className="text-[10px] text-slate-500 mt-1 leading-snug">
              {thresholdPanel.helpText(threshold)}
            </div>
          )}
        </div>
        )}

        {!setupLocked && hasVariablesZone && (
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 px-1">Variable blocks</p>
          <div className="flex flex-col gap-1.5">
            {config.palette.variables!.map((b) => (
              <PaletteBlock
                key={b.type}
                block={b}
                disabled={editingLocked}
                addOnDragEnd={directCodeWrite}
                onAdd={addPaletteBlock}
              />
            ))}
          </div>
        </div>
        )}

        {!setupLocked && (
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 px-1">Setup blocks</p>
          <div className="flex flex-col gap-1.5">
            {config.palette.setup.map((b) => (
              <PaletteBlock
                key={b.type}
                block={b}
                disabled={editingLocked}
                addOnDragEnd={directCodeWrite}
                onAdd={addPaletteBlock}
              />
            ))}
          </div>
        </div>
        )}

        {setupLocked && (
          <div className="rounded-xl px-3 py-2 text-[10px] text-slate-500 leading-snug"
            style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.25)' }}>
            <span className="font-bold text-green-600">VOID SETUP()</span> is auto-filled from your Part A assembly wiring.
          </div>
        )}

        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 px-1">Loop blocks</p>
          <div className="flex flex-col gap-1.5">
            {config.palette.loop.map((b) => (
              <PaletteBlock
                key={b.type}
                block={b}
                disabled={editingLocked}
                addOnDragEnd={directCodeWrite}
                onAdd={addPaletteBlock}
              />
            ))}
          </div>
        </div>

        {hasFunctionsZone && (
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 px-1">Function blocks</p>
          <div className="flex flex-col gap-1.5">
            {config.palette.functions!.map((b, index, list) => {
              const showHeading = index === 0 || list[index - 1].sub !== b.sub;
              const heading = b.sub === 'drawAxes'
                ? 'void drawAxes()'
                : b.sub === 'getDistance'
                  ? 'long getDistance()'
                  : b.sub === 'plotPoint'
                    ? 'void plotPoint(int angle, long distance)'
                    : b.sub;
              const depth = indentDepths?.[b.type] ?? 0;
              return (
                <div key={b.type} className="flex flex-col gap-1.5" style={{ marginLeft: depth * 10 }}>
                  {showHeading && (
                    <p className="mt-1 px-1 text-[10px] font-bold text-slate-600">{heading}</p>
                  )}
                  <PaletteBlock
                    block={b}
                    disabled={editingLocked}
                    addOnDragEnd={directCodeWrite}
                    onAdd={addPaletteBlock}
                  />
                </div>
              );
            })}
          </div>
        </div>
        )}
      </div>

      {/* Workspace */}
      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden rounded-2xl"
        style={{ border: '1px solid rgba(0,0,0,0.08)', background: 'rgba(255,255,255,0.65)' }}>
        <AnimatePresence>
          {result === 'wrong' && !showCelebration && (
            <motion.div
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="shrink-0 flex items-center gap-3 mx-3 mt-3 px-4 py-3 rounded-xl z-10"
              style={{
                background: 'rgba(239,68,68,0.08)',
                border: '1.5px solid rgba(239,68,68,0.25)',
                backdropFilter: 'blur(8px)',
              }}
            >
              <AlertCircle size={18} className="text-red-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-red-400">
                  {hasFunctionsZone
                    ? '❌ Sequence incorrect — check variables, setup, loop, or function order'
                    : '❌ Sequence incorrect — check variables, setup, or loop order'}
                </p>
                {failHint && (
                  <p className="text-[11px] text-red-300/90 mt-0.5">{failHint}</p>
                )}
                {config.hint && (
                  <p className="text-[11px] text-slate-500 mt-0.5">{config.hint}</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-4 p-3"
          style={{ scrollbarWidth: 'thin' }}
        >
          {directCodeWrite ? (
            <div className="flex flex-1 min-h-0 flex-col gap-2">
              <div className="flex items-center justify-between px-1 shrink-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">C++ Output</p>
                <div className="flex items-center gap-2">
                  {!viewOnly && (
                    <button
                      type="button"
                      disabled={
                        editingLocked ||
                        (variableBlocks.length === 0 && setupBlocks.length === 0 && loopBlocks.length === 0 && functionBlocks.length === 0)
                      }
                      onClick={() => {
                        if (editingLocked) return;
                        if (functionBlocks.length > 0) {
                          setFunctionBlocks((p) => p.slice(0, -1));
                        } else if (loopBlocks.length > 0) {
                          setLoopBlocks((p) => p.slice(0, -1));
                        } else if (setupBlocks.length > 0 && !setupLocked) {
                          setSetupBlocks((p) => p.slice(0, -1));
                        } else if (variableBlocks.length > 0) {
                          setVariableBlocks((p) => p.slice(0, -1));
                        }
                        setResult(null);
                      }}
                      className="rounded-lg px-2.5 py-1 text-[10px] font-bold text-slate-600 disabled:opacity-35"
                      style={{ background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.1)' }}
                    >
                      Undo last
                    </button>
                  )}
                  <span
                    className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                    style={{
                      background: 'rgba(37,99,235,0.08)',
                      color: '#2563eb',
                      border: '1px solid rgba(37,99,235,0.18)',
                    }}
                  >
                    live update
                  </span>
                </div>
              </div>
              <div
                className="flex-1 min-h-0 overflow-y-auto rounded-xl p-3 lg:p-4 font-mono text-[10px] lg:text-[11px] leading-relaxed"
                style={{
                  background: '#f8fafc',
                  border: '1px solid rgba(0,0,0,0.1)',
                  color: '#334155',
                  scrollbarWidth: 'thin',
                  boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                {code.trim() ? (
                  <SyntaxHighlight code={code} />
                ) : (
                  <p className="m-0 font-sans text-xs text-slate-400">
                    Drag or click blocks — C++ appears here…
                  </p>
                )}
              </div>
            </div>
          ) : (
            <>
              {hasVariablesZone && (
              <DropZone
                label="VARIABLES / DEFINITIONS"
                color="#a78bfa"
                icon="📦"
                blocks={variableBlocks}
                allDefs={allDefs}
                onDrop={(e) => handleDrop(e, 'variables')}
                onRemove={(idx) => removeBlock('variables', idx)}
                onMoveUp={(idx) => moveBlock('variables', idx, -1)}
                onMoveDown={(idx) => moveBlock('variables', idx, 1)}
                dragOverIdx={dragZone === 'variables' ? dragOverIdx : null}
                onBlockDragOver={(idx) => { setDragZone('variables'); setDragOverIdx(idx); }}
                onBlockDrop={(idx) => handleBlockReorderDrop('variables', idx)}
                onBlockReorderStart={(idx) => { reorderSrc.current = idx; }}
                indentedBlockTypes={indentedBlockTypes}
                indentDepths={indentDepths}
                viewOnly={viewOnly}
              />
              )}

              <DropZone
                label="VOID SETUP()"
                color="#22c55e"
                icon="⚙️"
                blocks={setupBlocks}
                allDefs={allDefs}
                onDrop={(e) => handleDrop(e, 'setup')}
                onRemove={(idx) => removeBlock('setup', idx)}
                onMoveUp={(idx) => moveBlock('setup', idx, -1)}
                onMoveDown={(idx) => moveBlock('setup', idx, 1)}
                dragOverIdx={dragZone === 'setup' ? dragOverIdx : null}
                onBlockDragOver={(idx) => { setDragZone('setup'); setDragOverIdx(idx); }}
                onBlockDrop={(idx) => handleBlockReorderDrop('setup', idx)}
                onBlockReorderStart={(idx) => { reorderSrc.current = idx; }}
                indentedBlockTypes={indentedBlockTypes}
                indentDepths={indentDepths}
                locked={setupLocked}
                viewOnly={viewOnly}
              />

              <DropZone
                label="VOID LOOP()"
                color={loopColor}
                icon="🔄"
                blocks={loopBlocks}
                allDefs={allDefs}
                onDrop={(e) => handleDrop(e, 'loop')}
                onRemove={(idx) => removeBlock('loop', idx)}
                onMoveUp={(idx) => moveBlock('loop', idx, -1)}
                onMoveDown={(idx) => moveBlock('loop', idx, 1)}
                dragOverIdx={dragZone === 'loop' ? dragOverIdx : null}
                onBlockDragOver={(idx) => { setDragZone('loop'); setDragOverIdx(idx); }}
                onBlockDrop={(idx) => handleBlockReorderDrop('loop', idx)}
                onBlockReorderStart={(idx) => { reorderSrc.current = idx; }}
                indentedBlockTypes={indentedBlockTypes}
                indentDepths={indentDepths}
                viewOnly={viewOnly}
              />

              {hasFunctionsZone && (
              <DropZone
                label="FUNCTIONS"
                color="#0ea5e9"
                icon="ƒ"
                blocks={functionBlocks}
                allDefs={allDefs}
                onDrop={(e) => handleDrop(e, 'functions')}
                onRemove={(idx) => removeBlock('functions', idx)}
                onMoveUp={(idx) => moveBlock('functions', idx, -1)}
                onMoveDown={(idx) => moveBlock('functions', idx, 1)}
                dragOverIdx={dragZone === 'functions' ? dragOverIdx : null}
                onBlockDragOver={(idx) => { setDragZone('functions'); setDragOverIdx(idx); }}
                onBlockDrop={(idx) => handleBlockReorderDrop('functions', idx)}
                onBlockReorderStart={(idx) => { reorderSrc.current = idx; }}
                indentedBlockTypes={indentedBlockTypes}
                indentDepths={indentDepths}
                viewOnly={viewOnly}
              />
              )}
            </>
          )}
        </div>

        <div
          className="shrink-0 flex items-center gap-2 px-3 py-2.5 border-t"
          style={{ borderColor: 'rgba(0,0,0,0.06)', background: 'rgba(255,255,255,0.5)' }}
        >
          <motion.button
            type="button"
            whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
            onClick={runPreview}
            disabled={!PreviewComponent}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: previewRunning ? 'rgba(239,68,68,0.08)' : `${accent}12`,
              border: `1px solid ${previewRunning ? 'rgba(239,68,68,0.25)' : `${accent}33`}`,
              color: previewRunning ? '#dc2626' : accent,
            }}
          >
            {previewRunning ? <><Square size={13} /> Stop</> : <><Play size={13} /> Preview</>}
          </motion.button>

          {!viewOnly && (
            <>
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={verify}
                disabled={showCelebration}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-40"
                style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', color: '#16a34a' }}
              >
                <Play size={13} fill="#16a34a" />
                Run in Virtual World
              </motion.button>
              <button type="button" onClick={reset}
                disabled={showCelebration}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 disabled:opacity-40"
                style={{ background: 'rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.1)' }}>
                <RotateCcw size={12} />
                Reset
              </button>
            </>
          )}
          {viewOnly && (
            <>
              <button
                type="button"
                onClick={resumeEditing}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-700"
                style={{ background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.1)' }}
              >
                ✏️ Edit Program
              </button>
              <button
                type="button"
                onClick={launchSimulation}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white ml-auto shadow-sm"
                style={{ background: `linear-gradient(90deg, ${accent}, ${accent}cc)` }}
              >
                Launch Simulation →
              </button>
            </>
          )}
          {mistakes > 0 && !viewOnly && (
            <span className="text-[10px] font-mono text-slate-500 ml-auto">
              ⚠ {mistakes} mistake{mistakes > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Right: Preview (top) + C++ Output (bottom). Direct-write labs show the sketch in the center. */}
      {(PreviewComponent || !directCodeWrite) && (
      <div className="w-72 lg:w-80 xl:w-96 shrink-0 flex flex-col min-h-0 gap-3">
        {PreviewComponent && (
          <div className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
            <div className="flex items-center justify-between px-1 shrink-0">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Preview</p>
              <span
                className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                style={{
                  background: `${accent}18`,
                  color: accent,
                  border: `1px solid ${accent}30`,
                }}
              >
                Lite Mode
              </span>
            </div>

            <div
              className="flex-1 min-h-0 rounded-xl p-3 flex flex-col gap-2 overflow-y-auto"
              style={{ background: `${accent}08`, border: `1px solid ${accent}20`, scrollbarWidth: 'thin' }}
            >
            <div
              className="flex justify-center py-2 rounded-xl shrink-0"
              style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(0,0,0,0.06)' }}
              >
                <PreviewComponent
                  moistureLevel={simMoistureLevel}
                  threshold={threshold}
                  running={previewRunning}
                  simEffective={simEffective}
                  behavior={simBehavior}
                />
              </div>

              {simSlider && (
              <div className="shrink-0">
                <div className="text-[10px] font-mono uppercase tracking-widest mb-1 text-slate-500">
                  {simSlider.label}
                </div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] text-slate-500 font-mono">{simSlider.lowLabel ?? 'Min'}</span>
                  <span className="text-xs font-black" style={{ color: '#2563eb' }}>
                    {simValue}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">{simSlider.highLabel ?? 'Max'}</span>
                </div>
                <input
                  type="range"
                  min={simSlider.min}
                  max={simSlider.max}
                  value={simValue}
                  onChange={(e) => setSimValue(Number(e.target.value))}
                  disabled={!previewRunning}
                  className="w-full cursor-pointer disabled:opacity-40"
                  style={{ accentColor: '#60a5fa' }}
                />
              </div>
              )}

              <p className="text-[10px] text-slate-500 leading-snug text-center shrink-0">
                {previewRunning
                  ? simEffective
                    ? 'Program running — drag slider to test inputs'
                    : 'Complete the loop blocks to run preview'
                  : 'Press Preview to simulate your program'}
              </p>
            </div>
          </div>
        )}

        {!directCodeWrite && (
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between px-1 shrink-0 mb-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">C++ Output</p>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(37,99,235,0.08)', color: '#2563eb', border: '1px solid rgba(37,99,235,0.18)' }}>
                live update
              </span>
            </div>
            <div
              className="flex-1 overflow-y-auto rounded-xl p-3 lg:p-4 font-mono text-[10px] lg:text-[11px] leading-relaxed min-h-0"
              style={{
                background: '#f8fafc',
                border: '1px solid rgba(0,0,0,0.1)',
                color: '#334155',
                scrollbarWidth: 'thin',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <SyntaxHighlight code={code} />
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
