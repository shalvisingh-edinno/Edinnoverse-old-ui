import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly';
import 'blockly/blocks';
import { registerCustomBlocks } from '../blocks/customBlocks.js';
import { registerScratchVariablesCategory } from '../blocks/scratchDataBlocks.js';
import { registerArduinoVariablesCategory } from '../blocks/arduinoVariables.js';
import { attachFlyoutMonitorCheckboxSync } from '../blocks/monitorCheckbox.js';
import { TOOLBOX_XML } from '../toolboxAndTemplates.js';
// TOOLBOX_XML aliases GAMES_TOOLBOX_XML — games domain is the default inject.
import { initEngine, setWorkspace } from '../engine/runtime.js';
import { getBlocklyTheme, isDarkThemePreferred, GRID_COLOUR_DARK, GRID_COLOUR_LIGHT } from '../themes/blockyThemes.js';
import { polishToolboxUi } from '../themes/toolboxUi.js';
import {
  StablePaletteFlyout,
  keepBlocksBesidePalette,
  keepPaletteOpen,
  setPaletteScale,
} from '../persistentFlyout.js';

/** Block size that fits the viewport (Scratch uses 0.675); user zoom is kept once changed. */
function viewportBlockScale() {
  if (typeof window === 'undefined') return 0.8;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w < 1280 || h < 680) return 0.65;
  if (w < 1500 || h < 800) return 0.72;
  if (w < 1800 || h < 950) return 0.82;
  return 0.92;
}

export default function BlocklyWorkspace({ canvasRef, onReady, onBlockCountChange }){
  const divRef = useRef(null);

  useEffect(() => {
    registerCustomBlocks();
    if (canvasRef.current) initEngine(canvasRef.current);

    const dark = isDarkThemePreferred();
    let autoScale = viewportBlockScale();
    let ws = null;
    try {
      ws = Blockly.inject(divRef.current, {
        media: 'https://unpkg.com/blockly@13.2.0/media/',
        toolbox: TOOLBOX_XML,
        theme: getBlocklyTheme(dark),
        grid: {
          spacing: 20,
          length: 2,
          colour: dark ? GRID_COLOUR_DARK : GRID_COLOUR_LIGHT,
          snap: true,
        },
        zoom: { controls: true, wheel: true, startScale: autoScale, maxScale: 3, minScale: 0.3, scaleSpeed: 1.2 },
        trashcan: true,
        move: { scrollbars: true, drag: true, wheel: false },
        renderer: 'zelos',
        sounds: true,
        plugins: { flyoutsVerticalToolbox: StablePaletteFlyout },
      });
    } catch (e) {
      onReady(null, e);
      return undefined;
    }

    // Must register before Variables is opened — a throw here used to kill all categories.
    registerScratchVariablesCategory(ws);
    registerArduinoVariablesCategory(ws);
    attachFlyoutMonitorCheckboxSync(ws);
    keepPaletteOpen(ws, autoScale);
    keepBlocksBesidePalette(ws);
    setWorkspace(ws);
    const polish = () => {
      polishToolboxUi(ws);
      try { ws.resize(); } catch { /* ignore */ }
    };
    requestAnimationFrame(polish);
    setTimeout(polish, 50);
    setTimeout(polish, 250);
    setTimeout(polish, 800);

    const listener = (e) => {
      onBlockCountChange(ws.getAllBlocks(false).length);
      if (
        e.type === Blockly.Events.THEME_CHANGE ||
        e.type === Blockly.Events.TOOLBOX_ITEM_SELECT
      ) {
        // Re-apply icon styles if Blockly refreshed a row; never observe mutations.
        requestAnimationFrame(polish);
      }
    };
    ws.addChangeListener(listener);

    const onWindowResize = () => {
      const next = viewportBlockScale();
      if (next === autoScale) return;
      const userZoomed = Math.abs(ws.scale - autoScale) > 0.001;
      autoScale = next;
      setPaletteScale(ws, next);
      if (!userZoomed) {
        try { ws.setScale(next); } catch { /* ignore */ }
      }
    };
    window.addEventListener('resize', onWindowResize);

    // Blockly only re-measures on window resize; layout changes can shrink the container
    // without one, leaving the palette taller than the visible area and its last blocks hidden.
    const containerObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      try { Blockly.svgResize(ws); } catch { /* ignore */ }
    });
    if (containerObserver && divRef.current) containerObserver.observe(divRef.current);
    onReady(ws, null);

    return () => {
      containerObserver?.disconnect();
      window.removeEventListener('resize', onWindowResize);
      ws.removeChangeListener(listener);
      ws.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div id="blocklyDiv" ref={divRef} role="application" aria-label="Blockly programming workspace" />;
}
