/* Scratch-style block palette: the category flyout stays open beside the workspace
   instead of floating over it and closing after every drag, click or zoom. */
import * as Blockly from 'blockly';

/**
 * Maximum palette width in palette units. Fits every category except the oversized
 * LCD attach block, which is clipped at the edge like Scratch.
 */
const MAX_PALETTE_WIDTH = 560;

/** Extra scroll room below a category's last block, in palette units. */
const PALETTE_BOTTOM_PADDING = 64;

/**
 * Vertical flyout sized to its widest block (up to a maximum), sitting
 * beside the workspace rather than over it. Its scale follows the screen size, not
 * the workspace zoom, so zooming can't widen it.
 */
export class StablePaletteFlyout extends Blockly.VerticalFlyout {
  paletteScale = null;

  constructor(workspaceOptions) {
    super(workspaceOptions);
    const flyoutWorkspace = this.getWorkspace();
    const metrics = flyoutWorkspace.getMetricsManager();
    const getScrollMetrics = metrics.getScrollMetrics.bind(metrics);
    metrics.getScrollMetrics = (inWorkspaceCoords, viewMetrics, contentMetrics) => {
      const scroll = getScrollMetrics(inWorkspaceCoords, viewMetrics, contentMetrics);
      const padding = PALETTE_BOTTOM_PADDING * (inWorkspaceCoords ? 1 : flyoutWorkspace.scale || 1);
      return { ...scroll, height: scroll.height + padding };
    };
  }

  /** Called after every scroll of the palette; set by keepPaletteOpen. */
  onPaletteScroll = null;

  getFlyoutScale() {
    return this.paletteScale ?? super.getFlyoutScale();
  }

  setMetrics_(xyRatio) {
    super.setMetrics_(xyRatio);
    this.onPaletteScroll?.();
  }

  reflowInternal_() {
    super.reflowInternal_();
    if (this.autoClose || this.targetWorkspace?.getFlyout?.() !== this) return;
    const maxWidth = MAX_PALETTE_WIDTH * (this.getWorkspace().scale || 1);
    if (this.width_ <= maxWidth) return;
    this.width_ = maxWidth;
    this.position();
    this.targetWorkspace.resizeContents();
    this.targetWorkspace.recordDragTargets();
  }
}

function hasContents(item) {
  try {
    const contents = item?.getContents?.();
    return typeof contents === 'string' || (Array.isArray(contents) && contents.length > 0);
  } catch {
    return false;
  }
}

/** Set the palette's block scale independently of the workspace zoom. */
export function setPaletteScale(workspace, scale) {
  const flyout = workspace?.getToolbox?.()?.getFlyout?.();
  if (!(flyout instanceof StablePaletteFlyout) || flyout.paletteScale === scale) return;
  flyout.paletteScale = scale;
  if (flyout.isVisible()) flyout.reflow();
}

/** Gap kept between the palette edge and the leftmost block after zooming, in pixels. */
const ZOOM_EDGE_GAP = 16;

/**
 * Zooming scales around the view centre, which pushes blocks near the left edge
 * under the palette. After each zoom, scroll them back out beside it.
 */
export function keepBlocksBesidePalette(workspace) {
  // Blockly merges queued viewport events, so their oldScale can't be trusted.
  let lastScale = workspace.scale;
  workspace.addChangeListener((event) => {
    if (event.type !== Blockly.Events.VIEWPORT_CHANGE || workspace.scale === lastScale) return;
    lastScale = workspace.scale;
    if (!workspace.getTopBlocks(false).length) return;
    const view = workspace.getMetricsManager().getViewMetrics(true);
    const blocks = workspace.getBlocksBoundingBox();
    const minLeft = view.left + ZOOM_EDGE_GAP / workspace.scale;
    if (blocks.left >= minLeft) return;
    workspace.scroll(workspace.scrollX + (minLeft - blocks.left) * workspace.scale, workspace.scrollY);
  });
}

/** Space above each category heading after the first, in palette units. */
const SECTION_GAP = 40;
/** Space left above a category heading when scrolling to it, in pixels. */
const HEADING_SCROLL_MARGIN = 8;
/** How far below the palette top a heading may sit and still count as the current category, in pixels. */
const SECTION_SYNC_OFFSET = 48;
const HEADING_CLASS = 'paletteCategoryHeading';

/**
 * Keep the toolbox flyout open as one continuous palette (like Scratch): every category's
 * blocks are listed under a heading, clicking a category scrolls to it, and scrolling
 * highlights the category in view.
 */
export function keepPaletteOpen(workspace, scale) {
  const toolbox = workspace?.getToolbox?.();
  const flyout = toolbox?.getFlyout?.();
  if (!toolbox || !flyout) return;

  flyout.autoClose = false;
  setPaletteScale(workspace, scale);
  const paletteWorkspace = flyout.getWorkspace();

  const isLive = (item) => Boolean(item) && toolbox.getToolboxItems().includes(item);
  const select = toolbox.setSelectedItem.bind(toolbox);

  let sections = [];
  let builtFor = [];
  let scrollingByCode = false;
  let syncingSelection = false;

  const scrollOffset = () => {
    const metrics = paletteWorkspace.getMetricsManager();
    return metrics.getViewMetrics().top - metrics.getScrollMetrics().top;
  };
  const scrollPaletteTo = (offset) => {
    scrollingByCode = true;
    try {
      paletteWorkspace.scrollbar?.set(0, Math.max(0, offset), true);
    } finally {
      scrollingByCode = false;
    }
  };

  const sectionContents = (item) => {
    let def = item.getContents();
    if (typeof def === 'string') {
      const callback = workspace.getToolboxCategoryCallback(def);
      def = callback ? callback(workspace) : [];
    }
    return Blockly.utils.toolbox.convertFlyoutDefToJsonArray(def);
  };

  const showAllCategories = (keepScroll) => {
    const previousOffset = keepScroll ? scrollOffset() : 0;
    const items = toolbox.getToolboxItems().filter((item) => item.isSelectable?.() && hasContents(item));
    const contents = [];
    items.forEach((item, index) => {
      if (index > 0) contents.push({ kind: 'sep', gap: SECTION_GAP });
      contents.push({ kind: 'label', text: item.getName?.() ?? '', 'web-class': HEADING_CLASS });
      try {
        contents.push(...sectionContents(item));
      } catch (err) {
        console.warn('[BlockyCode] palette category failed:', item.getName?.(), err);
      }
    });
    scrollingByCode = true;
    try {
      flyout.show(contents);
    } finally {
      scrollingByCode = false;
    }
    const headings = flyout.getContents()
      .map((entry) => entry.getElement?.())
      .filter((el) => el?.getSvgRoot?.()?.classList.contains(HEADING_CLASS));
    sections = items.map((item, index) => ({ item, heading: headings[index] })).filter((s) => s.heading);
    builtFor = toolbox.getToolboxItems().slice();
    scrollPaletteTo(previousOffset);
  };

  const isStale = () => {
    const items = toolbox.getToolboxItems();
    return !flyout.isVisible() || items.length !== builtFor.length || items.some((item, i) => item !== builtFor[i]);
  };

  const scrollToCategory = (item) => {
    if (isStale()) showAllCategories(false);
    const section = sections.find((s) => s.item === item);
    if (!section) return;
    const top = section.heading.getPosition().y * paletteWorkspace.scale;
    scrollPaletteTo(top - paletteWorkspace.getMetricsManager().getScrollMetrics().top - HEADING_SCROLL_MARGIN);
  };

  toolbox.updateFlyout_ = (_oldItem, newItem) => {
    if (!newItem || !hasContents(newItem)) return;
    if (syncingSelection) return;
    scrollToCategory(newItem);
  };

  toolbox.refreshSelection = () => {
    if (flyout.isVisible()) showAllCategories(true);
  };

  flyout.onPaletteScroll = () => {
    if (scrollingByCode || syncingSelection || !sections.length) return;
    const metrics = paletteWorkspace.getMetricsManager();
    const view = metrics.getViewMetrics();
    const scroll = metrics.getScrollMetrics();
    let target = sections[0];
    if (view.top + view.height >= scroll.top + scroll.height - 2) {
      target = sections[sections.length - 1];
    } else {
      sections.forEach((s) => {
        if (s.heading.getPosition().y * paletteWorkspace.scale <= view.top + SECTION_SYNC_OFFSET) target = s;
      });
    }
    if (target.item === toolbox.getSelectedItem() || !isLive(target.item)) return;
    syncingSelection = true;
    try {
      select(target.item);
    } finally {
      syncingSelection = false;
    }
  };

  toolbox.setSelectedItem = (item) => {
    const current = toolbox.getSelectedItem();
    if (isLive(current) && !item) return;
    if (isLive(current) && item === current) {
      scrollToCategory(item);
      return;
    }
    select(item);
  };

  let lastCategoryName = null;
  const openCategory = () => {
    const current = toolbox.getSelectedItem();
    if (isLive(current)) {
      lastCategoryName = current.getName?.() ?? lastCategoryName;
      return;
    }
    const candidates = toolbox.getToolboxItems().filter((item) => item.isSelectable?.() && hasContents(item));
    const target = candidates.find((item) => item.getName?.() === lastCategoryName) ?? candidates[0];
    if (target) select(target);
  };

  workspace.addChangeListener((event) => {
    if (event.type === Blockly.Events.TOOLBOX_ITEM_SELECT && event.newItem) lastCategoryName = event.newItem;
  });

  const updateToolbox = workspace.updateToolbox.bind(workspace);
  workspace.updateToolbox = (definition) => {
    updateToolbox(definition);
    requestAnimationFrame(openCategory);
  };

  openCategory();
}
