/* Scratch-style "Make a Block" dialog (plain DOM so Blockly callbacks can open it). */

const DEFAULT_NAMES = { label: 'label text', text: 'number or text', boolean: 'boolean' };

let _openDialog = null;

function newId() {
  return Math.random().toString(36).slice(2, 10);
}

function el(tag, className, attrs) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function sizeInput(input) {
  const len = Math.max(2, (input.value || input.placeholder || '').length + 1);
  input.style.width = len + 'ch';
}

function trashIcon() {
  return '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M7 2h6l1 2h3v2H3V4h3l1-2zm-2 5h10l-.8 10.2A2 2 0 0 1 12.2 19H7.8a2 2 0 0 1-2-1.8L5 7zm3 2v8h1.5V9H8zm2.5 0v8H12V9h-1.5z"/></svg>';
}

/** Make argument names unique the way Scratch does ("boolean", "boolean2", …). */
function dedupeNames(parts) {
  const used = new Set();
  return parts.map((p) => {
    if (p.kind === 'label') return p;
    const base = p.name.trim() || DEFAULT_NAMES[p.kind];
    let name = base;
    let n = 2;
    while (used.has(name)) name = base + n++;
    used.add(name);
    return { ...p, name };
  });
}

/**
 * @param {{ title?: string, initial?: { parts: object[], warp: boolean },
 *   isTaken?: (parts: object[]) => boolean, onOk: (r: { parts: object[], warp: boolean }) => void }} opts
 */
export function openMakeBlockDialog({ title = 'Make a Block', initial, isTaken, onOk }) {
  if (typeof document === 'undefined') return;
  if (_openDialog) _openDialog.close();

  let parts = initial && initial.parts && initial.parts.length
    ? initial.parts.map((p) => ({ ...p }))
    : [{ kind: 'label', text: 'block name' }];
  const previouslyFocused = document.activeElement;

  const overlay = el('div', 'mb-overlay');
  const dialog = el('div', 'mb-dialog', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'mb-dialog-title' });
  overlay.appendChild(dialog);

  const header = el('div', 'mb-header');
  const heading = el('h2', 'mb-title', { id: 'mb-dialog-title' });
  heading.textContent = title;
  const closeBtn = el('button', 'mb-close', { type: 'button', 'aria-label': 'Close' });
  closeBtn.innerHTML = '<svg viewBox="0 0 14 14" width="12" height="12" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  header.append(heading, closeBtn);

  const preview = el('div', 'mb-preview');
  const block = el('div', 'mb-block');
  preview.appendChild(block);

  const error = el('p', 'mb-error', { role: 'alert' });

  const options = el('div', 'mb-options');
  const addOption = (kind, line2, swatch) => {
    const btn = el('button', 'mb-option', { type: 'button', 'data-add': kind });
    btn.innerHTML =
      '<span class="mb-option-swatch" aria-hidden="true"><span class="mb-mini-block">' + swatch + '</span></span>' +
      '<span class="mb-option-text">' + (kind === 'label' ? 'Add a label' : 'Add an input<br>' + line2) + '</span>';
    btn.addEventListener('click', () => addPart(kind));
    options.appendChild(btn);
  };
  addOption('text', 'number or text', '<span class="mb-mini-oval"></span>');
  addOption('boolean', 'boolean', '<span class="mb-mini-hex"></span>');
  addOption('label', '', '<span class="mb-mini-label">text</span>');

  const warpLabel = el('label', 'mb-warp');
  const warpBox = el('input', '', { type: 'checkbox' });
  warpBox.checked = !!(initial && initial.warp);
  warpLabel.append(warpBox, document.createTextNode(' Run without screen refresh'));

  const footer = el('div', 'mb-footer');
  const cancelBtn = el('button', 'mb-btn mb-btn-cancel', { type: 'button' });
  cancelBtn.textContent = 'Cancel';
  const okBtn = el('button', 'mb-btn mb-btn-ok', { type: 'button' });
  okBtn.textContent = 'OK';
  footer.append(cancelBtn, okBtn);

  const body = el('div', 'mb-body');
  body.append(options, warpLabel, error, footer);
  dialog.append(header, preview, body);

  function renderParts(focusIndex) {
    block.innerHTML = '';
    parts.forEach((p, i) => {
      const item = el('span', 'mb-item mb-item-' + p.kind);
      const input = el('input', 'mb-input', {
        type: 'text',
        'aria-label': p.kind === 'label' ? 'Label text' : p.kind === 'boolean' ? 'Boolean input name' : 'Number or text input name',
        placeholder: p.kind === 'label' ? 'label' : DEFAULT_NAMES[p.kind],
        spellcheck: 'false',
      });
      input.value = p.kind === 'label' ? p.text : p.name;
      sizeInput(input);
      input.addEventListener('input', () => {
        if (p.kind === 'label') p.text = input.value; else p.name = input.value;
        sizeInput(input);
        error.textContent = '';
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submit(); }
      });

      const trash = el('button', 'mb-trash', { type: 'button', 'aria-label': 'Delete' });
      trash.innerHTML = trashIcon();
      trash.addEventListener('mousedown', (e) => e.preventDefault());
      trash.addEventListener('click', () => {
        if (parts.length <= 1) {
          input.value = '';
          if (p.kind === 'label') p.text = ''; else p.name = '';
          input.focus();
          return;
        }
        parts.splice(i, 1);
        renderParts(Math.min(i, parts.length - 1));
      });

      item.append(input, trash);
      block.appendChild(item);
      if (i === focusIndex) {
        requestAnimationFrame(() => { input.focus(); input.select(); });
      }
    });
  }

  function addPart(kind) {
    parts.push(kind === 'label'
      ? { kind: 'label', text: DEFAULT_NAMES.label }
      : { kind, name: DEFAULT_NAMES[kind], id: newId() });
    error.textContent = '';
    renderParts(parts.length - 1);
  }

  function submit() {
    const cleaned = dedupeNames(
      parts
        .map((p) => (p.kind === 'label' ? { kind: 'label', text: p.text.trim() } : { ...p, name: p.name.trim() }))
        .filter((p) => p.kind !== 'label' || p.text),
    );
    if (!cleaned.some((p) => p.kind === 'label')) {
      error.textContent = 'Give your block a name.';
      return;
    }
    if (isTaken && isTaken(cleaned)) {
      error.textContent = 'A block with this name already exists.';
      return;
    }
    const warp = warpBox.checked;
    close();
    onOk({ parts: cleaned, warp });
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
  }

  function close() {
    document.removeEventListener('keydown', onKey, true);
    overlay.remove();
    _openDialog = null;
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      try { previouslyFocused.focus(); } catch (_) { /* ignore */ }
    }
  }

  closeBtn.addEventListener('click', close);
  cancelBtn.addEventListener('click', close);
  okBtn.addEventListener('click', submit);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', onKey, true);

  document.body.appendChild(overlay);
  renderParts(0);
  _openDialog = { close };
}
