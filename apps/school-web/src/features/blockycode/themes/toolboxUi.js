/* Palette polish — reference-style icon squircles + labels.
   Targets Blockly 13 class names (.blocklyToolboxCategory, etc.). */

export const CATEGORY_COLOURS = {
  Motion: '#4C97FF',
  Looks: '#9966FF',
  Sound: '#CF63CF',
  Events: '#FFBF00',
  Control: '#FFAB19',
  Sensing: '#5CB1D6',
  Operators: '#59C059',
  Variables: '#FF8C1A',
  'My Blocks': '#FF6680',
  Pen: '#0FBD8C',
  Text: '#5ba58c',
  Colour: '#a5745b',
  Math: '#5C81A6',
  Sprites: '#FF6680',
  'Game Loop': '#FF4500',
  Physics: '#FF8C00',
  Collisions: '#DC143C',
  Backgrounds: '#6A5ACD',
  HUD: '#DAA520',
  Animation: '#FF69B4',
  Controls: '#20B2AA',
  Drawing: '#8B4513',
  AI: '#0B6E4F',
  Arduino: '#00979D',
  Basic: '#8B2FF8',
  Edinno: '#E67E22',
  Robobuild: '#E85D04',
  Robospark: '#7C5CFF',
  Sensors: '#5CB1D6',
  Actuators: '#FF8C1A',
  Output: '#FF6680',
  'Display & Comms': '#9966FF',
  Input: '#5CB1D6',
  Output: '#FF6680',
  Display: '#9966FF',
  Logic: '#9966FF',
  Loops: '#FFAB19',
  Program: '#8B8BA3',
};

const CATEGORY_ICONS = {
  Motion: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="14" r="3.2"/><circle cx="15.5" cy="10" r="2.4"/><path d="M11.6 12.2 14 11"/><path d="M7.2 12.2H5.5M10.8 16.5v1.6"/></svg>`,
  Looks: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.6"/></svg>`,
  Sound: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3.5" y="10" width="2.4" height="4" rx="1.1"/><rect x="7.5" y="7" width="2.4" height="10" rx="1.1"/><rect x="11.5" y="4.5" width="2.4" height="15" rx="1.1"/><rect x="15.5" y="7.5" width="2.4" height="9" rx="1.1"/><rect x="19.5" y="9.5" width="2.4" height="5" rx="1.1"/></svg>`,
  Events: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5v12.5"/><path d="M6 3.5c3.2 0 5.2 1.4 7.2 1.4 1.7 0 3-.7 4.3-1.5v8.4c-1.3.8-2.6 1.5-4.3 1.5-2 0-4-1.4-7.2-1.4"/><path d="m4.8 15.2 1.2 1.2 1.2-1.2"/></svg>`,
  Control: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>`,
  Sensing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12h2.2M17.8 12H20M7.2 7.2l1.5 1.5M15.3 15.3l1.5 1.5M7.2 16.8l1.5-1.5M15.3 8.7l1.5-1.5"/><circle cx="12" cy="12" r="3.2"/></svg>`,
  Operators: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M5.5 12c2.8-4.8 5.2-4.8 8 0 2.8 4.8 5.2 4.8 8 0"/><path d="M5.5 12c2.8 4.8 5.2 4.8 8 0 2.8-4.8 5.2-4.8 8 0"/></svg>`,
  Variables: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 8.5h15v10.2a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8V8.5Z"/><path d="M8 8.5V6.8A2.3 2.3 0 0 1 10.3 4.5h3.4A2.3 2.3 0 0 1 16 6.8v1.7"/><path d="M8.5 13.5h7"/></svg>`,
  'My Blocks': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="7.5" y="7.5" width="11" height="11" rx="2.2"/><rect x="4.5" y="4.5" width="11" height="11" rx="2.2"/></svg>`,
  Pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m14.2 4.8 5 5-11.4 11.4H2.8v-5.1L14.2 4.8Z"/><path d="m12.5 6.5 5 5"/></svg>`,
  Text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19 9.8 5h4.4L19 19"/><path d="M7.6 13.5h8.8"/></svg>`,
  Colour: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="8.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10.4" r="1.4" fill="currentColor" stroke="none"/><circle cx="14.4" cy="14.4" r="1.4" fill="currentColor" stroke="none"/><circle cx="9.6" cy="14.4" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.5" cy="10.4" r="1.4" fill="currentColor" stroke="none"/></svg>`,
  Math: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M4 8h6M7 5v6M14 8h6M4 16h6M14 16h6"/></svg>`,
  Sprites: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.2c1.2-3.4 3.5-5.1 6.5-5.1s5.3 1.7 6.5 5.1"/></svg>`,
  'Game Loop': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 8a7 7 0 1 0 1.2 6.5"/><path d="M19 4.5V8h-3.5"/></svg>`,
  Physics: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><ellipse cx="12" cy="12" rx="8" ry="3.4"/><ellipse cx="12" cy="12" rx="8" ry="3.4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="8" ry="3.4" transform="rotate(-60 12 12)"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/></svg>`,
  Collisions: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="12" r="4"/><circle cx="16" cy="12" r="4"/><path d="m11.2 10.5 1.6 3m0-3-1.6 3"/></svg>`,
  Backgrounds: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m7 17 3.5-3.5L14 16l2.2-2.2L20 17"/></svg>`,
  HUD: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18V8.5L12 4l7 4.5V18"/><path d="M9 18v-4h6v4"/></svg>`,
  Animation: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M8 5.5V3.8M16 5.5V3.8M8 20.2v-1.7M16 20.2v-1.7"/><path d="m10.5 9.5 5 2.5-5 2.5V9.5Z" fill="currentColor" stroke="none"/></svg>`,
  Controls: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="9.5" rx="3.2"/><path d="M9 11v4M7 13h4"/><circle cx="15.2" cy="12" r="1"/><circle cx="17.5" cy="14" r="1"/></svg>`,
  Drawing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><path d="m14.2 4.8 5 5L9 20H4v-5L14.2 4.8Z"/></svg>`,
  AI: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="6" width="14" height="11" rx="3"/><path d="M9 6V4.5M15 6V4.5M12 17v2.5M8.5 12h.1M15.5 12h.1"/><path d="M9.5 14.5c.8.8 1.6 1.2 2.5 1.2s1.7-.4 2.5-1.2"/></svg>`,
  Arduino: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6.5" width="17" height="11" rx="2"/><circle cx="8" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><path d="M16 9.5v5M18.5 11v2"/></svg>`,
  Basic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v17"/><path d="M5.5 8.5 12 3.5l6.5 5"/><path d="M7 20.5h10"/></svg>`,
  Edinno: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="9" width="10" height="8" rx="2"/><circle cx="12" cy="6.5" r="2"/><path d="M9.5 17v2.5M14.5 17v2.5M7 12.5H4.5M19.5 12.5H17"/></svg>`,
  Robobuild: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="8" width="12" height="9" rx="2"/><circle cx="9.5" cy="12.5" r="1.2"/><circle cx="14.5" cy="12.5" r="1.2"/><path d="M10 15.5h4M12 8V5.5"/></svg>`,
  Robospark: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3 6.5 13.5H12l-1 7.5L18.5 10H13L13 3Z"/></svg>`,
  Sensors: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12h2.2M17.8 12H20M7.2 7.2l1.5 1.5M15.3 15.3l1.5 1.5M7.2 16.8l1.5-1.5M15.3 8.7l1.5-1.5"/><circle cx="12" cy="12" r="3.2"/></svg>`,
  Actuators: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6.2 6.2l2.1 2.1M15.7 15.7l2.1 2.1M17.8 6.2l-2.1 2.1M8.3 15.7l-2.1 2.1"/></svg>`,
  Output: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6.2 6.2l2.1 2.1M15.7 15.7l2.1 2.1M17.8 6.2l-2.1 2.1M8.3 15.7l-2.1 2.1"/></svg>`,
  'Display & Comms': `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="12" rx="2"/><path d="M8 20h8M12 17v3"/></svg>`,
  Input: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12h2.2M17.8 12H20M7.2 7.2l1.5 1.5M15.3 15.3l1.5 1.5M7.2 16.8l1.5-1.5M15.3 8.7l1.5-1.5"/><circle cx="12" cy="12" r="3.2"/></svg>`,
  Output: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6.2 6.2l2.1 2.1M15.7 15.7l2.1 2.1M17.8 6.2l-2.1 2.1M8.3 15.7l-2.1 2.1"/></svg>`,
  Display: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="12" rx="2"/><path d="M8 20h8M12 17v3"/></svg>`,
  Loops: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/></svg>`,
  Logic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M5.5 12c2.8-4.8 5.2-4.8 8 0 2.8 4.8 5.2 4.8 8 0"/><path d="M5.5 12c2.8 4.8 5.2 4.8 8 0 2.8-4.8 5.2-4.8 8 0"/></svg>`,
};

const SECTION_RE = /^(Basics|Scratch|Extensions|Game|More|Hardware|Arduino|Program)$/i;
const ROW_SEL = '.blocklyToolboxCategory, .blocklyTreeRow';
const LABEL_SEL = '.blocklyToolboxCategoryLabel, .blocklyTreeLabel';
const ICON_SEL = '.blocklyToolboxCategoryIcon, .blocklyTreeIcon';
const CONTENT_SEL = '.blocklyTreeRowContentContainer';

function colourForLabel(raw) {
  const label = String(raw || '').replace(/^[^\w#]+/, '').trim();
  if (CATEGORY_COLOURS[label]) return CATEGORY_COLOURS[label];
  const key = Object.keys(CATEGORY_COLOURS).find((k) => label.includes(k));
  return key ? CATEGORY_COLOURS[key] : null;
}

function iconForLabel(raw) {
  const label = String(raw || '').replace(/^[^\w#]+/, '').trim();
  if (CATEGORY_ICONS[label]) return CATEGORY_ICONS[label];
  const key = Object.keys(CATEGORY_ICONS).find((k) => label.includes(k));
  return key ? CATEGORY_ICONS[key] : CATEGORY_ICONS.Control;
}

function ensureIconBadge(row, colour, svg) {
  let badge = row.querySelector('.toolbox-cat-icon');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'toolbox-cat-icon';
    badge.setAttribute('aria-hidden', 'true');
    const container = row.querySelector(CONTENT_SEL) || row;
    const label = row.querySelector(LABEL_SEL);
    if (label && label.parentNode === container) {
      container.insertBefore(badge, label);
    } else {
      container.insertBefore(badge, container.firstChild);
    }
  }
  badge.style.backgroundColor = colour;
  badge.innerHTML = svg;
  return badge;
}

function getToolboxRoot(workspace) {
  return (
    workspace?.getToolbox?.()?.HtmlDiv ||
    document.querySelector('.blocklyToolbox') ||
    document.querySelector('.blocklyToolboxDiv')
  );
}

/** Apply reference-style coloured icon + label layout to toolbox categories. */
export function polishToolboxUi(workspace) {
  try {
    const root = getToolboxRoot(workspace);
    if (!root) return;

    root.classList.add('blocky-palette');

    // Section labels (toolbox <label> items)
    root.querySelectorAll('.blocklyToolboxCategoryLabel, .blocklyTreeLabel, .blocklyLabel').forEach((el) => {
      const text = (el.textContent || '').trim();
      if (SECTION_RE.test(text)) {
        el.classList.add('toolboxSectionLabel');
        const row = el.closest(ROW_SEL) || el.parentElement;
        row?.classList.add('toolbox-section-row');
      }
    });

    root.querySelectorAll(ROW_SEL).forEach((row) => {
      const labelEl = row.querySelector(LABEL_SEL);
      const text = (labelEl?.textContent || '').trim();
      if (!text) return;

      if (SECTION_RE.test(text)) {
        row.classList.add('toolbox-section-row');
        row.classList.remove('toolbox-cat-pill');
        row.style.borderLeft = '';
        row.style.background = '';
        row.querySelector('.toolbox-cat-icon')?.remove();
        labelEl?.classList.add('toolboxSectionLabel');
        return;
      }

      const colour = colourForLabel(text);
      if (!colour) return;

      row.classList.add('toolbox-cat-pill');
      row.dataset.catColour = colour;
      row.style.setProperty('--cat-colour', colour);
      // Clear Blockly's default colour strip so our icon is the colour cue
      row.style.borderLeft = 'none';
      row.style.borderColor = 'transparent';

      row.querySelectorAll(ICON_SEL).forEach((icon) => {
        icon.style.display = 'none';
        icon.style.visibility = 'hidden';
      });

      ensureIconBadge(row, colour, iconForLabel(text));
    });
  } catch (err) {
    console.warn('[BlockyCode] polishToolboxUi failed:', err);
  }
}
