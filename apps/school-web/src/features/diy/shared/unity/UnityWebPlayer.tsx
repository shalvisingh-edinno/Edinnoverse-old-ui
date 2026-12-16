'use client';

import { useEffect, useRef, useState } from 'react';

const UNITY_MESSAGE_SOURCE = 'edinno-unity';

type UnityHostMessage = {
  source?: string;
  event?: string;
  payloadJson?: string;
  gameId?: string;
};

type UnityFrameWindow = Window & {
  unityInstance?: { Quit?: () => Promise<void> };
};

function messageOrigin(pageUrl: string): string {
  if (pageUrl.startsWith('/')) return window.location.origin;
  return new URL(pageUrl, window.location.href).origin;
}

function gameIdFromPayload(payloadJson: string | undefined): string | undefined {
  if (!payloadJson) return undefined;
  try {
    const payload = JSON.parse(payloadJson) as { gameId?: string };
    return typeof payload.gameId === 'string' ? payload.gameId : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Loads a Unity Web export in an iframe and forwards `missionComplete`.
 * Unmounting the player removes the iframe, which closes the Unity instance.
 */
export function UnityWebPlayer({
  src,
  title,
  expectedGameId,
  loadingLabel = 'Opening the simulation…',
  onMissionComplete,
}: {
  src: string;
  title: string;
  expectedGameId: string;
  loadingLabel?: string;
  onMissionComplete: () => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const onCompleteRef = useRef(onMissionComplete);
  const completedRef = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  onCompleteRef.current = onMissionComplete;

  useEffect(() => {
    completedRef.current = false;
    setStatus('loading');
    if (!src.startsWith('/')) return;

    const controller = new AbortController();
    fetch(src, { method: 'HEAD', signal: controller.signal })
      .then((response) => {
        if (!response.ok) setStatus('error');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setStatus('error');
      });
    return () => controller.abort();
  }, [src, attempt]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== messageOrigin(src)) return;
      const frame = iframeRef.current?.contentWindow;
      if (!frame || event.source !== frame) return;

      const data = event.data as UnityHostMessage | null;
      if (!data || data.source !== UNITY_MESSAGE_SOURCE || data.event !== 'missionComplete') return;
      if (completedRef.current) return;

      const gameId = data.gameId ?? gameIdFromPayload(data.payloadJson);
      if (gameId && gameId !== expectedGameId) return;

      completedRef.current = true;
      onCompleteRef.current();
    }

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [src, expectedGameId]);

  useEffect(() => {
    const iframe = iframeRef.current;
    return () => {
      const frame = iframe?.contentWindow as UnityFrameWindow | null;
      try {
        void frame?.unityInstance?.Quit?.();
      } catch {
        // The frame is already gone, or the export has no Quit hook.
      }
    };
  }, [attempt]);

  return (
    <div className="relative h-full min-h-[420px] flex-1 bg-[#03070f]">
      {status !== 'error' && (
        <iframe
          key={attempt}
          ref={iframeRef}
          title={title}
          src={src}
          className="absolute inset-0 h-full w-full border-0 bg-[#03070f]"
          allow="fullscreen; autoplay"
          onLoad={() => setStatus((current) => (current === 'error' ? current : 'ready'))}
        />
      )}
      {status === 'loading' && (
        <div
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#03070f] text-center text-white"
          role="status"
          aria-live="polite"
        >
          <div
            className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-orange-400"
            aria-hidden
          />
          <p className="m-0 text-sm font-bold">{loadingLabel}</p>
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#03070f] px-6 text-center text-white">
          <p className="m-0 text-base font-black">The simulation did not load</p>
          <p className="m-0 max-w-md text-sm text-white/70">
            Check that the Unity Web export is available, then try again.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-1 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-black text-white"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
