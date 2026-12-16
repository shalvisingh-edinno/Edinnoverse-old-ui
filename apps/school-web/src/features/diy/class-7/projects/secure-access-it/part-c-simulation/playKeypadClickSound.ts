const KEYPAD_CLICK_SOUND = '/sounds/secure-access-it/keypad-click.mp3';

let keypadClickAudio: HTMLAudioElement | null = null;

function ensureKeypadClickAudio() {
  if (typeof window === 'undefined') return null;
  if (!keypadClickAudio) {
    const a = new Audio(KEYPAD_CLICK_SOUND);
    a.preload = 'auto';
    a.volume = 0.75;
    keypadClickAudio = a;
  }
  return keypadClickAudio;
}

/** Preload so the first digit press is not silent while the MP3 fetches. */
export function preloadKeypadClickSound() {
  ensureKeypadClickAudio();
}

/** UI click for each keypad button (HUD, 3D panel, or keyboard). */
export function playKeypadClickSound(enabled = true) {
  if (!enabled) return;
  try {
    const src = ensureKeypadClickAudio();
    if (!src) return;
    const a = src.cloneNode(true) as HTMLAudioElement;
    a.volume = src.volume;
    void a.play().catch(() => undefined);
  } catch {
    /* audio optional */
  }
}
