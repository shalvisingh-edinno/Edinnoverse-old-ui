/* Blockly themes — TurboWarp dark screenshot colours + visible snap-grid dots. */
import * as Blockly from 'blockly';

export const THEME_STORAGE_KEY = 'blockycode-theme';

/** Exact-ish colours from the TurboWarp dark screenshot. */
export const TW_DARK = {
  workspace: '#1a1a1a',
  chrome: '#2c2c2c',
  header: '#2e2e2e',
  flyout: '#2c2c2c',
  grid: '#5c5c5c',
};

export const GRID_COLOUR_LIGHT = '#cccccc';
export const GRID_COLOUR_DARK = TW_DARK.grid;

/** Light workspace (default Zelos-style surface). */
export const BlockyLightTheme = Blockly.Theme.defineTheme('blockyLight', {
  base: Blockly.Themes.Zelos,
  componentStyles: {
    workspaceBackgroundColour: '#fafafa',
    toolboxBackgroundColour: '#ffffff',
    toolboxForegroundColour: '#1a1a2e',
    flyoutBackgroundColour: '#f0f0f8',
    flyoutForegroundColour: '#1a1a2e',
    flyoutOpacity: 1,
    scrollbarColour: '#c0c0d0',
    scrollbarOpacity: 0.55,
    insertionMarkerColour: '#4C97FF',
    insertionMarkerOpacity: 0.35,
    cursorColour: '#4C97FF',
  },
});

/**
 * TurboWarp-style dark:
 * near-black workspace (#1a1a1a), charcoal toolbox/flyout (#2c2c2c),
 * bright Scratch-like blocks (Zelos base), white stage (CSS).
 */
export const BlockyDarkTheme = Blockly.Theme.defineTheme('blockyDark', {
  base: Blockly.Themes.Zelos,
  componentStyles: {
    workspaceBackgroundColour: TW_DARK.workspace,
    toolboxBackgroundColour: TW_DARK.chrome,
    toolboxForegroundColour: '#eeeeee',
    flyoutBackgroundColour: TW_DARK.flyout,
    flyoutForegroundColour: '#dddddd',
    flyoutOpacity: 1,
    scrollbarColour: '#666666',
    scrollbarOpacity: 0.55,
    insertionMarkerColour: '#ffffff',
    insertionMarkerOpacity: 0.3,
    cursorColour: '#ffffff',
  },
});

export function isDarkThemePreferred() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  } catch {
    return false;
  }
}

export function saveThemePreference(dark) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light');
  } catch {
    /* ignore */
  }
}

export function getBlocklyTheme(dark) {
  return dark ? BlockyDarkTheme : BlockyLightTheme;
}

export function applyDocumentTheme(dark) {
  const root = document.getElementById('blockycode-root');
  root?.classList.toggle('dark', !!dark);
  document.body.classList.remove('dark');
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
}

function paintGridDots(workspace, colour) {
  const inject = workspace.getInjectionDiv?.();
  const svg = workspace.getParentSvg?.();
  const roots = [inject, svg, workspace.svgGroup_].filter(Boolean);

  roots.forEach((root) => {
    // Blockly 13: pattern lines carry the dot colour
    root.querySelectorAll?.('pattern[id^="blocklyGridPattern"] line').forEach((line) => {
      line.setAttribute('stroke', colour);
    });
  });

  // Also walk defs in the parent SVG
  try {
    const defs = svg?.querySelector('defs');
    defs?.querySelectorAll('pattern[id^="blocklyGridPattern"] line').forEach((line) => {
      line.setAttribute('stroke', colour);
    });
  } catch {
    /* ignore */
  }

  if (workspace.options) {
    if (workspace.options.gridOptions) workspace.options.gridOptions.colour = colour;
  }

  // Ensure background still uses the pattern (CSS must not override this fill)
  try {
    const bg = workspace.svgBackground_;
    if (bg && workspace.getGrid?.()) {
      const patternId = workspace.getGrid().getPatternId?.();
      if (patternId) {
        bg.style.fill = `var(--blocklyGridPattern)`;
        inject?.style.setProperty('--blocklyGridPattern', `url(#${patternId})`);
      }
    }
  } catch {
    /* ignore */
  }
}

/** Apply theme to an existing Blockly workspace (toolbox + canvas + grid dots). */
export function applyWorkspaceTheme(workspace, dark) {
  if (!workspace) return;
  workspace.setTheme(getBlocklyTheme(dark));

  const canvas = dark ? TW_DARK.workspace : '#fafafa';
  const colour = dark ? GRID_COLOUR_DARK : GRID_COLOUR_LIGHT;

  try {
    const inject = workspace.getInjectionDiv?.();
    if (inject) inject.style.backgroundColor = canvas;
    if (inject?.parentElement) inject.parentElement.style.backgroundColor = canvas;

    paintGridDots(workspace, colour);

    // Refresh grid scale so lines redraw at current zoom
    const grid = workspace.getGrid?.();
    if (grid && typeof workspace.scale === 'number') {
      grid.update(workspace.scale);
    }

    workspace.refreshToolboxSelection?.();
    workspace.resize();
  } catch {
    /* ignore */
  }
}
