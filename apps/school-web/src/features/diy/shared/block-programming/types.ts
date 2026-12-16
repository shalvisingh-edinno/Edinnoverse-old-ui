import type { ComponentType } from 'react';

export interface BlockDef {
  type: string;
  label: string;
  sub: string;
  color: string;
  icon: string;
}

export interface PlacedBlock {
  type: string;
  id: string;
}

export interface BlockPaletteConfig {
  /** Optional Class 6+ zone: includes, defines, and variable declarations (above setup). */
  variables?: BlockDef[];
  setup: BlockDef[];
  loop: BlockDef[];
  /** Optional zone after loop: helper functions such as drawAxes / getDistance. */
  functions?: BlockDef[];
}

export interface ValidationResult {
  setupOk: boolean;
  loopOk: boolean;
  perfect: boolean;
  variablesOk?: boolean;
  functionsOk?: boolean;
}

export interface SimBehavior {
  hasRead: boolean;
  hasIfDry: boolean;
  hasLedOn: boolean;
  hasOledDry?: boolean;
  hasOledOk?: boolean;
  hasBuzzerOn?: boolean;
  hasElseWet?: boolean;
  hasLedOff?: boolean;
}

export interface BlockPreviewProps {
  moistureLevel: number;
  threshold: number;
  running: boolean;
  simEffective: boolean;
  behavior: SimBehavior;
}

export interface ThresholdPanelConfig {
  label: string;
  min: number;
  max: number;
  unit?: string;
  helpText?: (value: number) => string;
}

export interface PreviewSimSliderConfig {
  label: string;
  min: number;
  max: number;
  lowLabel?: string;
  highLabel?: string;
  defaultValue?: number;
}

export interface AssemblyContext {
  connections: Record<string, string>;
  placedComponents: Set<string>;
  assemblyComplete: boolean;
}

export interface BlockProgrammingConfig {
  palette: BlockPaletteConfig;
  defaultThreshold?: number;
  blocksToCode: (
    setupBlocks: PlacedBlock[],
    loopBlocks: PlacedBlock[],
    threshold: number,
    variableBlocks?: PlacedBlock[],
    functionBlocks?: PlacedBlock[],
  ) => string;
  validate: (
    setupBlocks: PlacedBlock[],
    loopBlocks: PlacedBlock[],
    variableBlocks?: PlacedBlock[],
    functionBlocks?: PlacedBlock[],
  ) => ValidationResult;
  hint?: string;
  successMessage?: string;
  themeAccent?: string;
  loopZoneColor?: string;
  /** Block types indented inside if-blocks in the workspace */
  indentedBlockTypes?: string[];
  /** Nesting depth per block type. Overrides indentedBlockTypes when set. */
  indentDepths?: Record<string, number>;
  /** Keep `//` comments in the C++ output. Default strips them. */
  preserveComments?: boolean;
  /** Live circuit preview — shown on the right when provided */
  PreviewComponent?: ComponentType<BlockPreviewProps>;
  /** Threshold slider in the palette (omit to hide) */
  thresholdPanel?: ThresholdPanelConfig | null;
  /** Sim value slider under the preview panel */
  previewSimSlider?: PreviewSimSliderConfig | null;
  getSimBehavior?: (loopBlocks: PlacedBlock[]) => SimBehavior;
  isSimEffective?: (behavior: SimBehavior) => boolean;
  /** When true, VOID SETUP() is filled from assembly and cannot be edited */
  setupLocked?: boolean;
  getAutoSetupBlocks?: (ctx?: AssemblyContext) => PlacedBlock[];
  /** Persist full program for Part C / tab remounts (in-session memory). */
  persistProgram?: (
    loopBlocks: PlacedBlock[],
    threshold: number,
    variableBlocks?: PlacedBlock[],
    setupBlocks?: PlacedBlock[],
    functionBlocks?: PlacedBlock[],
  ) => void;
  /** Explicitly clear session memory (Reset). Falls back to empty persistProgram. */
  clearProgram?: () => void;
  loadProgram?: () => {
    loopBlocks: PlacedBlock[];
    threshold: number;
    variableBlocks?: PlacedBlock[];
    setupBlocks?: PlacedBlock[];
    functionBlocks?: PlacedBlock[];
  } | null;
  /** Canonical correct blocks — shown view-only when Stage Progress marks Part B complete. */
  completedSolution?: {
    setup?: string[];
    loop: string[];
    variables?: string[];
    functions?: string[];
    threshold?: number;
  };
  /**
   * Drag/click a palette block writes C++ immediately (auto-routes to the right zone).
   * Hides the center drop-into-box workflow — used by Class 9 waste segregation.
   */
  directCodeWrite?: boolean;
}
