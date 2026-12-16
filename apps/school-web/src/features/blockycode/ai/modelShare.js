/* Local share store for AI models (same-browser preview until cloud hosting). */
const PREFIX = 'edinno-ai-share-';

export function createShareId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '').slice(0, 10);
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function saveShareBundle(bundle) {
  const id = createShareId();
  const payload = {
    ...bundle,
    savedAt: Date.now(),
  };
  try {
    localStorage.setItem(PREFIX + id, JSON.stringify(payload));
  } catch (e) {
    throw new Error('Could not save share link on this device (storage full?). Try Download instead.');
  }
  return id;
}

export function loadShareBundle(id) {
  if (!id) return null;
  try {
    const raw = localStorage.getItem(PREFIX + id);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function buildShareUrl(id) {
  const url = new URL(window.location.href);
  url.searchParams.set('aiShare', id);
  return url.toString();
}

export function readShareIdFromLocation() {
  try {
    return new URLSearchParams(window.location.search).get('aiShare');
  } catch {
    return null;
  }
}

export function clearShareQuery() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('aiShare')) return;
    url.searchParams.delete('aiShare');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  } catch {
    /* ignore */
  }
}

export function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
