/** Tracks Upload to Uno modal so Simulation HTML labels can hide while it is open. */

let open = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* ignore */
    }
  });
}

export function setUploadPanelOpen(next: boolean) {
  if (open === next) return;
  open = next;
  emit();
}

export function getUploadPanelOpen(): boolean {
  return open;
}

export function subscribeUploadPanelOpen(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
