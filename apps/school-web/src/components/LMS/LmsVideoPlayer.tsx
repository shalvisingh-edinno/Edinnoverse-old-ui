'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Maximize,
  Minimize,
  Play,
  Settings,
  Share2,
  Volume2,
  VolumeX,
} from '../icons';
import {
  audioTrackHasOwnStream,
  audioTrackKey,
  canSelectAudioLanguage,
  mergeAudioTracks,
  resolvePreferredAudioLanguage,
  sameAudioTrack,
  sameLang,
  storeAudioLanguage,
  tracksFromShakaPlayer,
  uniqueAudioTracks,
  type LmsAudioTrack,
} from '@/lib/lms-audio-tracks';
import type { LmsCaptionTrack } from '@/lib/lms-caption-tracks';

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const SKIP_SECONDS = 10;
const PLAYER_ACCENT = '#ff6242';

export type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number];

export interface LmsVideoPlayerProps {
  title: string;
  hlsUrl?: string;
  playbackUrl?: string;
  /** Prefer API `embedUrl` when present. */
  embedUrl?: string;
  /** Gate Shaka path — only use signed HLS when true (backend handoff). */
  hlsSigned?: boolean;
  posterUrl?: string;
  /** Seek to this time (seconds) after metadata loads — resume lastPosition. */
  startSeconds?: number;
  audioTracks?: LmsAudioTrack[];
  defaultAudioLanguage?: string;
  /** Sidecar VTT captions from backend (Bunny CDN URLs). */
  captions?: LmsCaptionTrack[];
  /** Called with watch progress for chapter component progress API. */
  onWatchProgress?: (info: {
    currentTime: number;
    duration: number;
    progressPercentage: number;
    ended?: boolean;
  }) => void;
  /** Continuous playback clock for the concept-beats X-ray layer. */
  onPlayback?: (info: {
    time: number;
    duration: number;
    paused: boolean;
    /** User scrubbed or the player jumped. Concept beats recompute checkpoints from this. */
    seeked?: boolean;
    ended?: boolean;
  }) => void;
  /** Seek / play / pause for the timeline and checkpoint prompts. */
  playerControlsRef?: React.MutableRefObject<LmsVideoControls | null>;
  /** Drawn inside the fullscreen root so X-ray stays on the video. */
  overlay?: React.ReactNode;
  /**
   * Element to take fullscreen instead of the bare player, so panels around the video
   * stay visible. The Bunny iframe is then denied its own fullscreen.
   */
  fullscreenRootRef?: React.RefObject<HTMLElement | null>;
}

export type LmsVideoControls = {
  seek: (seconds: number) => void;
  play: () => void;
  pause: () => void;
};

type ShakaPlayerLike = {
  destroy: () => Promise<void>;
  configure?: (config: unknown) => void;
  selectAudioLanguage?: (language: string, role?: string) => void;
  selectVariantTrack?: (track: unknown, clearBuffer?: boolean) => void;
  selectTextTrack?: (track: unknown) => void;
  setTextTrackVisibility?: (visible: boolean) => void;
  getTextTracks?: () => Array<{
    language?: string;
    label?: string;
    kind?: string;
    active?: boolean;
  }>;
  addTextTrackAsync?: (
    uri: string,
    language: string,
    kind: string,
    mimeType?: string,
    codec?: string,
    label?: string,
  ) => Promise<unknown>;
  getAudioLanguagesAndRoles?: () => Array<{ language?: string; role?: string; label?: string }>;
  getVariantTracks?: () => Array<{
    language?: string;
    audioLanguage?: string;
    originalLanguage?: string;
    label?: string;
    active?: boolean;
  }>;
  addEventListener?: (name: string, listener: EventListener) => void;
  removeEventListener?: (name: string, listener: EventListener) => void;
};

import { isBunnyUrlSigned } from '@/lib/lms-videos-api';

function isAbsoluteHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}

/**
 * Resolve HLS for Shaka.
 * Backend contract (Sidharth): CDN URLs may be unsigned. Absolute .m3u8 from Bunny is playable
 * when Token Auth is off / Referrer Allow List permits this origin.
 */
export function resolveBunnyStreamUrl(
  hlsUrl?: string,
  playbackUrl?: string,
  _hlsSigned?: boolean,
): string | null {
  const hls = hlsUrl?.trim();
  if (hls && isAbsoluteHttpUrl(hls) && /\.m3u8/i.test(hls)) {
    return hls;
  }

  const playback = playbackUrl?.trim();
  if (!playback) return null;

  if (/\.m3u8($|\?)/i.test(playback) || /\.mpd($|\?)/i.test(playback) || /\.mp4($|\?)/i.test(playback)) {
    if (isAbsoluteHttpUrl(playback) && /\.m3u8/i.test(playback)) return playback;
    if (isBunnyUrlSigned(playback)) return playback;
    if (/\.mp4($|\?)/i.test(playback) && isAbsoluteHttpUrl(playback)) return playback;
    return null;
  }

  return null;
}

/** Bunny Stream embed URL (works even when CDN HLS is token/hotlink protected). */
export function getBunnyEmbedUrl(
  playbackOrEmbedUrl: string,
  showSpeed = true,
  startSeconds?: number,
  autoplay = false,
): string | null {
  const raw = playbackOrEmbedUrl.trim();
  if (!raw) return null;

  const appendParams = (url: string) => {
    const u = new URL(url);
    if (showSpeed && !u.searchParams.has('showSpeed')) {
      u.searchParams.set('showSpeed', 'true');
    }
    if (startSeconds != null && Number.isFinite(startSeconds) && startSeconds > 0) {
      u.searchParams.set('t', String(Math.round(startSeconds)));
    }
    if (autoplay) {
      u.searchParams.set('autoplay', 'true');
    }
    return u.toString();
  };

  // Already an embed URL from API.
  if (/iframe\.mediadelivery\.net\/embed\//i.test(raw)) {
    return appendParams(raw);
  }

  const match = raw.match(
    /(?:player|iframe)\.mediadelivery\.net\/(?:embed|play)\/(\d+)\/([a-f0-9-]+)/i,
  );
  if (!match) {
    if (/mediadelivery\.net/i.test(raw)) return appendParams(raw);
    return null;
  }
  return appendParams(`https://iframe.mediadelivery.net/embed/${match[1]}/${match[2]}`);
}

const BUNNY_PLAYER_EVENTS = ['ready', 'timeupdate', 'play', 'pause', 'ended', 'seeked', 'error'] as const;

function postBunnyPlayer(frame: HTMLIFrameElement | null, method: string, value?: unknown) {
  const target = frame?.contentWindow;
  if (!target) return;
  target.postMessage({ context: 'player.js', method, value: value ?? null }, '*');
}

function subscribeBunnyPlayer(frame: HTMLIFrameElement | null) {
  for (const eventName of BUNNY_PLAYER_EVENTS) {
    postBunnyPlayer(frame, 'addEventListener', eventName);
  }
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function PlayerIconButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 items-center justify-center rounded-md text-white transition-colors hover:bg-white/15"
      style={active ? { color: PLAYER_ACCENT } : undefined}
    >
      {children}
    </button>
  );
}

function applyShakaAudioLanguage(player: ShakaPlayerLike, track: LmsAudioTrack) {
  player.configure?.({ preferredAudioLanguage: track.language });

  const variants = player.getVariantTracks?.() ?? [];
  const labelNorm = track.label?.trim().toLowerCase();

  // Same-language muxes (English Female/Male) must switch by label, not language alone.
  if (labelNorm) {
    const byLabel = variants.find((variant) => {
      const variantLabel = variant.label?.trim().toLowerCase();
      if (!variantLabel || variantLabel !== labelNorm) return false;
      return sameLang(
        variant.audioLanguage || variant.language || variant.originalLanguage,
        track.language,
      );
    });
    if (byLabel && typeof player.selectVariantTrack === 'function') {
      player.selectVariantTrack(byLabel, true);
      return;
    }
  }

  if (typeof player.selectAudioLanguage === 'function') {
    player.selectAudioLanguage(track.language, track.role);
    return;
  }

  const match = variants.find((variant) =>
    sameLang(variant.audioLanguage || variant.language || variant.originalLanguage, track.language),
  );
  if (match && typeof player.selectVariantTrack === 'function') {
    player.selectVariantTrack(match, true);
  }
}

function CaptionMenu({
  tracks,
  activeLanguage,
  open,
  onToggle,
  onSelect,
}: {
  tracks: LmsCaptionTrack[];
  activeLanguage: string | null;
  open: boolean;
  onToggle: () => void;
  onSelect: (language: string | null) => void;
}) {
  return (
    <div className="relative">
      <PlayerIconButton label="Subtitles" active={Boolean(activeLanguage)} onClick={onToggle}>
        <Captions className="h-5 w-5" />
      </PlayerIconButton>
      {open && (
        <div className="absolute bottom-full right-0 mb-2 max-h-48 min-w-[9rem] overflow-y-auto rounded-xl border border-white/10 bg-black/90 p-2 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
              !activeLanguage ? 'text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
            }`}
            style={!activeLanguage ? { backgroundColor: PLAYER_ACCENT } : undefined}
          >
            Off
          </button>
          {tracks.length === 0 && (
            <p className="px-3 py-1.5 text-xs text-white/50">No subtitles for this video</p>
          )}
          {tracks.map((track) => {
            const selected = sameLang(track.language, activeLanguage);
            return (
              <button
                key={`${track.language}:${track.src}`}
                type="button"
                onClick={() => onSelect(track.language)}
                className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                  selected ? 'text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
                style={selected ? { backgroundColor: PLAYER_ACCENT } : undefined}
              >
                {track.label || track.language}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

type PlayerMode = 'shaka' | 'embed';

export function LmsVideoPlayer({
  title,
  hlsUrl,
  playbackUrl,
  embedUrl,
  hlsSigned,
  posterUrl,
  startSeconds,
  audioTracks,
  defaultAudioLanguage,
  captions,
  onWatchProgress,
  onPlayback,
  playerControlsRef,
  overlay,
  fullscreenRootRef,
}: LmsVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasFullscreenRoot = Boolean(fullscreenRootRef);
  const getFullscreenRoot = useCallback(
    (): HTMLElement | null => fullscreenRootRef?.current ?? containerRef.current,
    [fullscreenRootRef],
  );
  const videoRef = useRef<HTMLVideoElement>(null);
  const embedFrameRef = useRef<HTMLIFrameElement>(null);
  const embedFailedRef = useRef(false);
  const embedTimeRef = useRef(0);
  const playerRef = useRef<ShakaPlayerLike | null>(null);
  const lastReportedBucket = useRef(-1);
  const onWatchProgressRef = useRef(onWatchProgress);
  onWatchProgressRef.current = onWatchProgress;
  const onPlaybackRef = useRef(onPlayback);
  onPlaybackRef.current = onPlayback;
  const pendingSeekRef = useRef<number | null>(null);
  /** Seconds to resume to — kept until playback stays near this time. */
  const resumeTargetRef = useRef<number | null>(
    startSeconds != null && startSeconds > 0 ? startSeconds : null,
  );
  const resumeStableHitsRef = useRef(0);
  const resumeDoneRef = useRef(false);
  const startSecondsRef = useRef(startSeconds);
  startSecondsRef.current = startSeconds;
  /** Autoplay when opened via Resume Video (`?t=` / startSeconds). */
  const shouldAutoplayRef = useRef(Boolean(startSeconds && startSeconds > 0));
  useEffect(() => {
    shouldAutoplayRef.current = Boolean(startSeconds && startSeconds > 0);
  }, [startSeconds]);

  useEffect(() => {
    if (!playerControlsRef) return;
    playerControlsRef.current = {
      seek: (seconds) => {
        const next = Math.max(0, seconds);
        const video = videoRef.current;
        if (video && !embedFrameRef.current) {
          video.currentTime = next;
          setCurrentTime(next);
          return;
        }
        postBunnyPlayer(embedFrameRef.current, 'setCurrentTime', next);
        embedTimeRef.current = next;
        setCurrentTime(next);
      },
      play: () => {
        if (videoRef.current && !embedFrameRef.current) {
          void videoRef.current.play();
          return;
        }
        postBunnyPlayer(embedFrameRef.current, 'play');
      },
      pause: () => {
        if (videoRef.current && !embedFrameRef.current) {
          videoRef.current.pause();
          return;
        }
        postBunnyPlayer(embedFrameRef.current, 'pause');
      },
    };
    return () => {
      playerControlsRef.current = null;
    };
  });

  const getResumeTarget = useCallback((): number | null => {
    if (resumeDoneRef.current) return null;
    const pending = pendingSeekRef.current;
    if (pending != null && pending > 0) return pending;
    const fromUrl = resumeTargetRef.current;
    if (fromUrl != null && fromUrl > 0) return fromUrl;
    const fromProp = startSecondsRef.current;
    if (fromProp != null && fromProp > 0) return fromProp;
    return null;
  }, []);

  const markResumeDone = useCallback(() => {
    resumeDoneRef.current = true;
    resumeStableHitsRef.current = 0;
    pendingSeekRef.current = null;
    resumeTargetRef.current = null;
  }, []);

  const applyResumeSeek = useCallback(
    (video: HTMLVideoElement | null | undefined) => {
      if (!video || resumeDoneRef.current) return false;
      const target = getResumeTarget();
      if (target == null || target <= 0) return false;
      if (!video.duration || !Number.isFinite(video.duration) || video.duration < 1) return false;

      const clamped = Math.min(target, Math.max(0, video.duration - 0.25));
      const delta = Math.abs(video.currentTime - clamped);

      // Require several consecutive near-target samples before accepting (HLS often flashes then resets).
      if (delta <= 1.5) {
        resumeStableHitsRef.current += 1;
        if (resumeStableHitsRef.current >= 8) {
          markResumeDone();
        }
        return true;
      }

      resumeStableHitsRef.current = 0;
      try {
        video.currentTime = clamped;
        setCurrentTime(clamped);
      } catch {
        return false;
      }
      return true;
    },
    [getResumeTarget, markResumeDone],
  );

  const tryAutoplay = useCallback((video: HTMLVideoElement | null | undefined) => {
    if (!video || !shouldAutoplayRef.current) return;
    void video
      .play()
      .then(() => {
        setIsPlaying(true);
      })
      .catch(() => {
        // Browser blocked autoplay without a fresh gesture — user can press play.
      });
  }, []);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [showCaptionMenu, setShowCaptionMenu] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mode, setMode] = useState<PlayerMode>(() =>
    getBunnyEmbedUrl(embedUrl || playbackUrl || '', true) ? 'embed' : 'shaka',
  );
  const [streamTracks, setStreamTracks] = useState<LmsAudioTrack[]>([]);
  const [activeLanguage, setActiveLanguage] = useState<string | null>(() =>
    resolvePreferredAudioLanguage(audioTracks ?? [], defaultAudioLanguage),
  );
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [activeCaptionLanguage, setActiveCaptionLanguage] = useState<string | null>(null);

  const apiTracksKey = JSON.stringify(audioTracks ?? []);
  const captionsKey = JSON.stringify(captions ?? []);
  const captionTracks = useMemo((): LmsCaptionTrack[] => {
    try {
      return JSON.parse(captionsKey) as LmsCaptionTrack[];
    } catch {
      return captions ?? [];
    }
  }, [captionsKey, captions]);
  const apiTracks = useMemo(
    () => uniqueAudioTracks(audioTracks ?? []),
    // Serialize so a new array with the same tracks does not reset playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apiTracksKey],
  );
  const availableTracks = useMemo(
    () => mergeAudioTracks(apiTracks, streamTracks),
    [apiTracks, streamTracks],
  );
  const apiTracksRef = useRef(apiTracks);
  const captionTracksRef = useRef(captionTracks);
  const defaultAudioLanguageRef = useRef(defaultAudioLanguage);
  const activeLanguageRef = useRef(activeLanguage);
  const activeAudioKeyRef = useRef(activeAudioKey);
  apiTracksRef.current = apiTracks;
  captionTracksRef.current = captionTracks;
  defaultAudioLanguageRef.current = defaultAudioLanguage;
  activeLanguageRef.current = activeLanguage;
  activeAudioKeyRef.current = activeAudioKey;
  const activeTrack = useMemo(() => {
    if (activeAudioKey) {
      const byKey = availableTracks.find((track) => audioTrackKey(track) === activeAudioKey);
      if (byKey) return byKey;
    }
    return (
      availableTracks.find((track) => sameLang(track.language, activeLanguage)) ??
      availableTracks.find((track) => track.isDefault) ??
      availableTracks[0]
    );
  }, [availableTracks, activeLanguage, activeAudioKey]);

  const streamUrl = useMemo(() => {
    const overrideHls = audioTrackHasOwnStream(activeTrack) ? activeTrack?.hlsUrl : undefined;
    const overridePlayback = audioTrackHasOwnStream(activeTrack) ? activeTrack?.playbackUrl : undefined;
    return resolveBunnyStreamUrl(overrideHls || hlsUrl, overridePlayback || playbackUrl, hlsSigned);
  }, [activeTrack, hlsUrl, playbackUrl, hlsSigned]);

  const embedUrlResolved = useMemo(() => {
    const override =
      audioTrackHasOwnStream(activeTrack)
        ? activeTrack?.embedUrl || activeTrack?.playbackUrl
        : undefined;
    // Do NOT bake startSeconds into this URL — it would change fallBackToEmbed identity
    // and remount Shaka (wiping the resume seek). Apply t= only when rendering the iframe.
    return getBunnyEmbedUrl(override || embedUrl || playbackUrl || '', true);
  }, [activeTrack, embedUrl, playbackUrl]);

  const embedUrlWithResume = useMemo(() => {
    const resume = Boolean(startSeconds && startSeconds > 0);
    return (
      getBunnyEmbedUrl(embedUrlResolved || '', true, startSeconds, resume) || embedUrlResolved
    );
  }, [embedUrlResolved, startSeconds]);

  // Re-arm resume only when the URL start position changes.
  useEffect(() => {
    if (startSeconds != null && startSeconds > 0) {
      resumeTargetRef.current = startSeconds;
      resumeDoneRef.current = false;
      resumeStableHitsRef.current = 0;
    }
  }, [startSeconds]);

  const languageTracks = availableTracks;
  const showShakaLanguageMenu = canSelectAudioLanguage(availableTracks);

  const emitProgress = useCallback(
    (time: number, total: number, ended = false) => {
      if (!onWatchProgress || !total || total <= 0) return;
      const progressPercentage = ended ? 100 : Math.min(100, Math.round((time / total) * 100));
      const bucket = ended ? 10 : Math.floor(progressPercentage / 10);
      if (!ended && bucket <= lastReportedBucket.current) return;
      lastReportedBucket.current = bucket;
      onWatchProgress({
        currentTime: time,
        duration: total,
        progressPercentage,
        ended,
      });
    },
    [onWatchProgress],
  );

  const fallBackToEmbed = useCallback(
    (reason?: string) => {
      const cdnBlocked = /Bunny CDN blocked|HTTP 403|HTTP 404|Referrer Allow List|unsigned/i.test(
        reason || '',
      );
      // Embed iframe also 403s on this library — don't replace the player with a raw "403" page.
      if (cdnBlocked || !embedUrlResolved || embedFailedRef.current) {
        console.warn('[LmsVideoPlayer] CDN blocked — not using embed fallback:', reason);
        setMode('shaka');
        setLoadError(
          reason ||
            'Bunny CDN blocked this video (403). Unsigned URLs cannot play while Token Authentication is ON. Ask backend/Bunny admin to either (1) return signed hlsUrl + caption URLs, or (2) turn Token Auth OFF and allow http://localhost:3000 in Referrer Allow List.',
        );
        setIsLoading(false);
        return;
      }
      console.warn('[LmsVideoPlayer] Falling back to Bunny embed:', reason);
      void playerRef.current?.destroy();
      playerRef.current = null;
      setMode('embed');
      setLoadError(null);
      setIsLoading(false);
    },
    [embedUrlResolved],
  );

  const selectAudioLanguage = useCallback(
    (nextTrack: LmsAudioTrack) => {
      if (!nextTrack) return;

      storeAudioLanguage(nextTrack.language);
      setShowLanguageMenu(false);
      setShowCaptionMenu(false);

      const currentUrl = streamUrl;
      const nextUrl = audioTrackHasOwnStream(nextTrack)
        ? resolveBunnyStreamUrl(nextTrack.hlsUrl, nextTrack.playbackUrl, hlsSigned)
        : currentUrl;
      const urlChanges = Boolean(nextUrl && currentUrl && nextUrl !== currentUrl);

      if (urlChanges && videoRef.current) {
        pendingSeekRef.current = videoRef.current.currentTime;
      }

      setActiveLanguage(nextTrack.language);
      setActiveAudioKey(audioTrackKey(nextTrack));

      if (!urlChanges && playerRef.current && !audioTrackHasOwnStream(nextTrack)) {
        applyShakaAudioLanguage(playerRef.current, nextTrack);
      }
    },
    [hlsSigned, streamUrl],
  );

  const selectCaptionLanguage = useCallback((language: string | null) => {
    setShowCaptionMenu(false);
    setActiveCaptionLanguage(language);
    const player = playerRef.current;
    if (!player) return;

    if (!language) {
      player.setTextTrackVisibility?.(false);
      return;
    }

    const textTracks = player.getTextTracks?.() ?? [];
    const match = textTracks.find((track) => sameLang(track.language, language));
    if (match && typeof player.selectTextTrack === 'function') {
      player.selectTextTrack(match);
      player.setTextTrackVisibility?.(true);
    }
  }, []);

  useEffect(() => {
    setActiveLanguage(resolvePreferredAudioLanguage(apiTracks, defaultAudioLanguage));
    setActiveAudioKey(null);
    setStreamTracks([]);
    setActiveCaptionLanguage(null);
  }, [hlsUrl, playbackUrl, defaultAudioLanguage, apiTracks]);

  const fallBackToShaka = useCallback(
    (reason?: string) => {
      embedFailedRef.current = true;
      if (!streamUrl) {
        console.warn('[LmsVideoPlayer] Bunny embed failed and no HLS fallback:', reason);
        setLoadError(reason || 'Bunny player failed to load this video.');
        setIsLoading(false);
        return;
      }
      console.warn('[LmsVideoPlayer] Bunny embed failed — using Shaka:', reason);
      setMode('shaka');
      setLoadError(null);
      setIsLoading(true);
    },
    [streamUrl],
  );

  useEffect(() => {
    // Bunny iframe first. Shaka plays the m3u8 only when there is no embed URL.
    embedFailedRef.current = false;
    setMode(embedUrlResolved ? 'embed' : 'shaka');
    setLoadError(null);
    lastReportedBucket.current = -1;
  }, [streamUrl, embedUrlResolved]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement) && document.fullscreenElement === getFullscreenRoot());
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [getFullscreenRoot]);

  // Bunny's own fullscreen button fullscreens just the iframe, and the browser will not hand
  // fullscreen to our root from there. The overlay is lifted into the top layer instead.
  const [frameFullscreen, setFrameFullscreen] = useState(false);
  const frameOverlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (mode !== 'embed') {
      setFrameFullscreen(false);
      return undefined;
    }
    const onFullscreenChange = () => {
      setFrameFullscreen(
        Boolean(embedFrameRef.current) && document.fullscreenElement === embedFrameRef.current,
      );
    };
    onFullscreenChange();
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [mode]);
  useLayoutEffect(() => {
    const layer = frameOverlayRef.current;
    if (!frameFullscreen || !layer || typeof layer.showPopover !== 'function') return undefined;
    layer.setAttribute('popover', 'manual');
    layer.showPopover();
    return () => {
      if (layer.matches(':popover-open')) layer.hidePopover();
    };
  }, [frameFullscreen]);

  useEffect(() => {
    if (!showSpeedMenu && !showLanguageMenu && !showCaptionMenu && !showSettingsMenu) {
      return undefined;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current?.contains(event.target as Node)) return;
      setShowSpeedMenu(false);
      setShowLanguageMenu(false);
      setShowCaptionMenu(false);
      setShowSettingsMenu(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [showSpeedMenu, showLanguageMenu, showCaptionMenu, showSettingsMenu]);

  const toggleFullscreen = useCallback(async () => {
    const root = getFullscreenRoot();
    if (!root) return;

    try {
      if (document.fullscreenElement === root) {
        await document.exitFullscreen();
      } else {
        await root.requestFullscreen();
      }
    } catch (error) {
      console.warn('[LmsVideoPlayer] fullscreen failed:', error);
    }
  }, [getFullscreenRoot]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || mode !== 'shaka') return;
    video.volume = volume;
    video.muted = isMuted || volume === 0;
  }, [volume, isMuted, mode]);

  const shareVideo = useCallback(async () => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1600);
    } catch {
      /* user cancelled or clipboard blocked */
    }
  }, [title]);

  // Bunny iframe clock. Concept beats seek/play through player.js on this frame.
  useEffect(() => {
    if (mode !== 'embed') return undefined;

    const readClock = (payload: Record<string, unknown>) => {
      const value =
        payload.value && typeof payload.value === 'object'
          ? (payload.value as { seconds?: number; currentTime?: number; duration?: number })
          : null;
      const time = Number(value?.seconds ?? value?.currentTime ?? payload.currentTime ?? payload.seconds ?? embedTimeRef.current) || 0;
      const total = Number(value?.duration ?? payload.duration ?? 0) || 0;
      return { time, total };
    };

    const onMessage = (event: MessageEvent) => {
      const origin = event.origin || '';
      if (origin && !/mediadelivery\.net|bunnycdn\.com|bunny\.net|b-cdn\.net/i.test(origin)) return;
      const data = event.data;
      let payload: Record<string, unknown> | null = null;
      if (typeof data === 'string') {
        try {
          payload = JSON.parse(data) as Record<string, unknown>;
        } catch {
          return;
        }
      } else if (data && typeof data === 'object') {
        payload = data as Record<string, unknown>;
      }
      if (!payload) return;
      const eventName = String(payload.event ?? payload.type ?? '').toLowerCase();
      if (!eventName) return;

      if (eventName === 'ready') {
        subscribeBunnyPlayer(embedFrameRef.current);
        setIsLoading(false);
        return;
      }

      if (eventName === 'error' || eventName === 'playbackerror') {
        fallBackToShaka(
          typeof payload.message === 'string' ? payload.message : 'Bunny embed playback error',
        );
        return;
      }

      const { time, total } = readClock(payload);
      if (eventName === 'timeupdate' || eventName === 'seeked' || eventName === 'seeking') {
        embedTimeRef.current = time;
        setCurrentTime(time);
        if (total) setDuration(total);
        if (total) emitProgress(time, total);
        onPlaybackRef.current?.({
          time,
          duration: total,
          paused: false,
          seeked: eventName !== 'timeupdate',
        });
        return;
      }

      if (eventName === 'play') {
        setIsPlaying(true);
        onPlaybackRef.current?.({ time: embedTimeRef.current, duration: total, paused: false });
        return;
      }

      if (eventName === 'pause') {
        setIsPlaying(false);
        onPlaybackRef.current?.({ time: embedTimeRef.current, duration: total, paused: true });
        return;
      }

      if (eventName === 'ended' || eventName === 'finish' || eventName === 'complete') {
        const endAt = total || time || embedTimeRef.current;
        onWatchProgressRef.current?.({
          currentTime: endAt,
          duration: endAt,
          progressPercentage: 100,
          ended: true,
        });
        onPlaybackRef.current?.({ time: endAt, duration: endAt, paused: true, ended: true });
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [mode, embedUrlResolved, emitProgress, fallBackToShaka]);

  useEffect(() => {
    if (mode !== 'shaka') return;

    const video = videoRef.current;
    if (!video || !streamUrl) {
      if (!streamUrl) {
        fallBackToEmbed('No HLS URL — using Bunny embed.');
      }
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);
    lastReportedBucket.current = -1;

    (async () => {
      try {
        const shakaModule = await import('shaka-player');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const shaka: any = (shakaModule as { default?: unknown }).default ?? shakaModule;
        shaka.polyfill.installAll();

        if (cancelled) return;

        if (!shaka.Player.isBrowserSupported()) {
          fallBackToEmbed('Browser does not support Shaka Player.');
          return;
        }

        const player = new shaka.Player() as ShakaPlayerLike;
        await (player as ShakaPlayerLike & { attach: (el: HTMLVideoElement) => Promise<void> }).attach(video);
        playerRef.current = player;

        const preferredLanguage =
          activeLanguageRef.current ||
          resolvePreferredAudioLanguage(
            mergeAudioTracks(apiTracksRef.current, []),
            defaultAudioLanguageRef.current,
          );
        player.configure?.({
          streaming: {
            bufferingGoal: 30,
            rebufferingGoal: 2,
          },
          preferredAudioLanguage: preferredLanguage || undefined,
        });

        player.addEventListener?.('error', ((event: Event) => {
          const detail = (event as CustomEvent).detail as {
            code?: number;
            message?: string;
            data?: unknown[];
          } | undefined;
          console.warn('[LmsVideoPlayer] Shaka error:', detail);
          if (!cancelled) {
            const httpStatus = detail?.data?.[1];
            const blocked =
              detail?.code === 1001 && (httpStatus === 403 || httpStatus === 404);
            fallBackToEmbed(
              blocked
                ? `Bunny CDN blocked the stream (HTTP ${String(httpStatus)}). For unsigned URLs, disable Token Auth on the pull zone and add http://localhost:3000 (and UAT origin) to Bunny Referrer Allow List.`
                : detail?.message || 'Shaka playback error',
            );
          }
        }) as EventListener);

        const syncAudioTracks = () => {
          if (cancelled) return;
          const discovered = tracksFromShakaPlayer(player);
          setStreamTracks(discovered);
          const merged = mergeAudioTracks(apiTracksRef.current, discovered);
          const preferredKey = activeAudioKeyRef.current;
          const preferredByKey = preferredKey
            ? merged.find((track) => audioTrackKey(track) === preferredKey)
            : undefined;
          const preferred =
            preferredByKey?.language ||
            (activeLanguageRef.current &&
              merged.find((track) => sameLang(track.language, activeLanguageRef.current))?.language) ||
            resolvePreferredAudioLanguage(merged, defaultAudioLanguageRef.current);
          const nextTrack =
            preferredByKey ||
            merged.find((track) => sameLang(track.language, preferred)) ||
            merged[0];
          if (nextTrack && !audioTrackHasOwnStream(nextTrack)) {
            const activeVariant = (player.getVariantTracks?.() ?? []).find((track) => track.active);
            const currentLanguage = activeVariant?.audioLanguage || activeVariant?.language;
            const currentLabel = activeVariant?.label?.trim().toLowerCase();
            const nextLabel = nextTrack.label?.trim().toLowerCase();
            const needsSwitch =
              !sameLang(currentLanguage, nextTrack.language) ||
              (Boolean(nextLabel) && currentLabel !== nextLabel);
            if (needsSwitch) {
              applyShakaAudioLanguage(player, nextTrack);
            }
            if (!sameLang(activeLanguageRef.current, nextTrack.language)) {
              setActiveLanguage(nextTrack.language);
            }
            const nextKey = audioTrackKey(nextTrack);
            if (activeAudioKeyRef.current !== nextKey) {
              setActiveAudioKey(nextKey);
            }
          }
        };

        player.addEventListener?.('trackschanged', syncAudioTracks as EventListener);

        // Shaka's 2nd arg is startTime — correct way to resume HLS without a flash-then-reset.
        const resumeAt = getResumeTarget();
        await (player as ShakaPlayerLike & {
          load: (uri: string, startTime?: number) => Promise<void>;
        }).load(streamUrl, resumeAt && resumeAt > 0 ? resumeAt : undefined);

        if (!cancelled) {
          // Bunny HLS has no subtitle renditions — attach signed sidecar VTT from backend.
          for (const track of captionTracksRef.current) {
            if (!track?.src || !track?.language) continue;
            try {
              await player.addTextTrackAsync?.(
                track.src,
                track.language,
                'subtitles',
                'text/vtt',
                '',
                track.label || track.language,
              );
            } catch (captionError) {
              console.warn('[LmsVideoPlayer] Failed to attach caption track:', track.language, captionError);
            }
          }

          // Defer track sync so language discovery doesn't remount mid-seek.
          window.setTimeout(() => {
            if (!cancelled) syncAudioTracks();
          }, 0);

          setIsLoading(false);
          setDuration(video.duration || 0);

          if (pendingSeekRef.current != null && pendingSeekRef.current > 0) {
            resumeTargetRef.current = pendingSeekRef.current;
            resumeDoneRef.current = false;
            resumeStableHitsRef.current = 0;
          } else if (startSecondsRef.current != null && startSecondsRef.current > 0) {
            resumeTargetRef.current = startSecondsRef.current;
            resumeDoneRef.current = false;
            resumeStableHitsRef.current = 0;
          }

          applyResumeSeek(video);
          tryAutoplay(video);
          const retryDelays = [50, 150, 300, 600, 1000, 1600, 2500];
          for (const delay of retryDelays) {
            window.setTimeout(() => {
              if (!cancelled) {
                applyResumeSeek(video);
                tryAutoplay(video);
              }
            }, delay);
          }
        }
      } catch (error) {
        console.warn('[LmsVideoPlayer] Shaka load failed:', error);
        if (!cancelled) {
          fallBackToEmbed(
            error instanceof Error ? error.message : 'Failed to load video with Shaka Player.',
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      const player = playerRef.current;
      playerRef.current = null;
      if (player) {
        void player.destroy();
      }
    };
  }, [mode, streamUrl, fallBackToEmbed, applyResumeSeek, getResumeTarget, tryAutoplay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || mode !== 'shaka') return;
    video.playbackRate = playbackSpeed;
  }, [playbackSpeed, mode]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setShowLanguageMenu(false);
    setShowCaptionMenu(false);
    setShowSpeedMenu(false);
    setShowSettingsMenu(false);
    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  }, []);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    video.currentTime = percent * duration;
  };

  const seekBy = useCallback(
    (deltaSeconds: number) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.duration)) return;
      const next = Math.max(0, Math.min(video.duration, video.currentTime + deltaSeconds));
      video.currentTime = next;
      setCurrentTime(next);
      emitProgress(next, video.duration);
    },
    [emitProgress],
  );

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const next = (Number(e.target.value) / 100) * duration;
    video.currentTime = next;
    setCurrentTime(next);
  };

  useEffect(() => {
    if (mode !== 'shaka') return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const inPlayer = containerRef.current?.contains(document.activeElement) ||
        Boolean(document.fullscreenElement?.contains(containerRef.current));
      if (!inPlayer && !containerRef.current?.matches(':hover')) return;
      if (event.key === ' ' || event.key === 'k' || event.key === 'K') {
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        seekBy(-SKIP_SECONDS);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        seekBy(SKIP_SECONDS);
      } else if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        void toggleFullscreen();
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        const video = videoRef.current;
        if (!video) return;
        const nextMuted = !video.muted;
        video.muted = nextMuted;
        setIsMuted(nextMuted);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, seekBy, toggleFullscreen, togglePlay]);

  const menusOpen = showCaptionMenu || showSettingsMenu || shareCopied;

  const overlayLayer = overlay ? (
    <div
      className={`pointer-events-none absolute inset-x-0 top-0 z-[25] ${
        mode === 'embed' ? 'bottom-14' : 'bottom-0'
      }`}
    >
      {overlay}
    </div>
  ) : null;

  if (mode === 'embed' && embedUrlResolved) {
    return (
      <div
        ref={containerRef}
        className={`relative overflow-hidden bg-black ${
          isFullscreen && !hasFullscreenRoot ? 'h-screen w-screen' : 'aspect-video'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <iframe
          ref={embedFrameRef}
          src={embedUrlWithResume || embedUrlResolved}
          title={title}
          className="absolute inset-0 h-full w-full border-0"
          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          onLoad={() => {
            setIsLoading(false);
            subscribeBunnyPlayer(embedFrameRef.current);
          }}
          onError={() => fallBackToShaka('Bunny embed failed to load.')}
        />
        {frameFullscreen && overlay ? (
          <div
            ref={frameOverlayRef}
            style={{
              position: 'fixed',
              inset: '0 0 3.5rem 0',
              width: 'auto',
              height: 'auto',
              margin: 0,
              padding: 0,
              border: 0,
              background: 'transparent',
              color: 'inherit',
              overflow: 'visible',
              pointerEvents: 'none',
            }}
          >
            {overlay}
          </div>
        ) : (
          overlayLayer
        )}
        {hasFullscreenRoot ? (
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            className="absolute left-3 top-3 z-[30] flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white ring-1 ring-white/25 transition-colors hover:bg-black/75"
          >
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        ) : null}
      </div>
    );
  }

  if (!streamUrl && !embedUrlResolved) {
    return (
      <div className="flex aspect-video items-center justify-center bg-black px-4 text-center text-sm text-white/70">
        Video unavailable — no playable stream URL for this lesson.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-black ${
        isFullscreen && !hasFullscreenRoot ? 'h-screen w-screen' : 'aspect-video'
      }`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => {
        if (showCaptionMenu || showSettingsMenu) return;
        setShowControls(isPlaying ? false : true);
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {overlayLayer}
      <video
        ref={videoRef}
        className="h-full w-full object-contain"
        poster={posterUrl}
        playsInline
        title={title}
        onClick={togglePlay}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => {
          const videoEl = e.currentTarget;
          const time = videoEl.currentTime;
          const total = videoEl.duration;
          const target = getResumeTarget();

          // Keep correcting until resume is stable — including after a flash-then-reset to 0.
          if (target != null) {
            if (time < 1.5 && target > 2) {
              applyResumeSeek(videoEl);
            } else {
              applyResumeSeek(videoEl);
            }
          }

          setCurrentTime(videoEl.currentTime);
          if (total) setDuration(total);
          emitProgress(videoEl.currentTime, total);
          onPlaybackRef.current?.({
            time: videoEl.currentTime,
            duration: Number.isFinite(total) ? total : 0,
            paused: videoEl.paused,
          });
        }}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          applyResumeSeek(e.currentTarget);
        }}
        onLoadedData={(e) => {
          applyResumeSeek(e.currentTarget);
        }}
        onCanPlay={(e) => {
          applyResumeSeek(e.currentTarget);
        }}
        onSeeked={(e) => {
          applyResumeSeek(e.currentTarget);
          const videoEl = e.currentTarget;
          const total = videoEl.duration;
          onPlaybackRef.current?.({
            time: videoEl.currentTime,
            duration: Number.isFinite(total) ? total : 0,
            paused: videoEl.paused,
            seeked: true,
          });
        }}
        onEnded={() => {
          setIsPlaying(false);
          const total = videoRef.current?.duration || duration || 0;
          if (!total) {
            onWatchProgressRef.current?.({
              currentTime: 0,
              duration: 0,
              progressPercentage: 100,
              ended: true,
            });
            onPlaybackRef.current?.({ time: 0, duration: 0, paused: true, ended: true });
            return;
          }
          emitProgress(total, total, true);
          onPlaybackRef.current?.({ time: total, duration: total, paused: true, ended: true });
        }}
      />

      {isLoading && !loadError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
          <div
            className="h-8 w-8 animate-spin rounded-full border-2 border-white/25 border-t-white"
            aria-hidden
          />
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 px-6 text-center text-sm text-white/80">
          {loadError}
        </div>
      )}

      {!isPlaying && !isLoading && !loadError && (
        <button
          type="button"
          onClick={togglePlay}
          className="absolute left-1/2 top-1/2 z-20 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white shadow-2xl ring-1 ring-white/30 transition-transform hover:scale-110"
          aria-label="Play video"
        >
          <Play className="ml-1 h-7 w-7 fill-white" />
        </button>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-3 pb-2.5 pt-8 transition-opacity duration-300 ${
          (showControls || menusOpen) && !loadError ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="group/bar relative mb-1.5 flex items-center">
          <input
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={duration ? (currentTime / duration) * 100 : 0}
            onChange={handleProgressChange}
            aria-label="Video progress"
            className="absolute inset-0 z-10 h-4 w-full cursor-pointer opacity-0"
          />
          <div className="h-1 w-full cursor-pointer rounded-full bg-white/30" onClick={handleProgressClick}>
            <div
              className="relative h-1 rounded-full transition-[width] duration-75"
              style={{
                width: `${duration ? (currentTime / duration) * 100 : 0}%`,
                backgroundColor: PLAYER_ACCENT,
              }}
            >
              <div className="absolute right-0 top-1/2 h-3 w-3 -translate-y-1/2 translate-x-1/2 rounded-full bg-white shadow-md" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-12 shrink-0 text-xs font-medium tabular-nums text-white/90">
              {formatTime(currentTime)}
            </span>
            <PlayerIconButton
              label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
              onClick={() => {
                const video = videoRef.current;
                if (!video) return;
                const nextMuted = !video.muted;
                video.muted = nextMuted;
                setIsMuted(nextMuted);
              }}
            >
              {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </PlayerIconButton>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              aria-label="Volume"
              onChange={(event) => {
                const next = Number(event.target.value);
                setVolume(next);
                setIsMuted(next === 0);
                if (videoRef.current) {
                  videoRef.current.volume = next;
                  videoRef.current.muted = next === 0;
                }
              }}
              className="h-1 w-16 cursor-pointer appearance-none rounded-full bg-white/30 accent-[#ff6242] sm:w-20"
            />
          </div>

          <div className="flex items-center">
            <CaptionMenu
              tracks={captionTracks}
              activeLanguage={activeCaptionLanguage}
              open={showCaptionMenu}
              onToggle={() => {
                setShowCaptionMenu((open) => !open);
                setShowSettingsMenu(false);
                setShowLanguageMenu(false);
                setShowSpeedMenu(false);
              }}
              onSelect={selectCaptionLanguage}
            />
            <div className="relative">
              <PlayerIconButton
                label="Settings"
                active={showSettingsMenu}
                onClick={() => {
                  setShowSettingsMenu((open) => !open);
                  setShowCaptionMenu(false);
                  setShowLanguageMenu(false);
                  setShowSpeedMenu(false);
                }}
              >
                <Settings className="h-5 w-5" />
              </PlayerIconButton>
              {showSettingsMenu && (
                <div className="absolute bottom-full right-0 mb-2 min-w-[11rem] rounded-xl border border-white/10 bg-black/90 p-2 shadow-2xl backdrop-blur-md">
                  <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-white/45">
                    Speed
                  </p>
                  {PLAYBACK_SPEEDS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => setPlaybackSpeed(speed)}
                      className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white"
                      style={playbackSpeed === speed ? { backgroundColor: PLAYER_ACCENT, color: '#fff' } : undefined}
                    >
                      {speed}x
                    </button>
                  ))}
                  {showShakaLanguageMenu && (
                    <>
                      <p className="mt-2 px-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-white/45">
                        Audio
                      </p>
                      {languageTracks.map((track) => {
                        const selected = sameAudioTrack(track, activeTrack);
                        return (
                          <button
                            key={audioTrackKey(track)}
                            type="button"
                            onClick={() => selectAudioLanguage(track)}
                            className="block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-white/70 hover:bg-white/10 hover:text-white"
                            style={selected ? { backgroundColor: PLAYER_ACCENT, color: '#fff' } : undefined}
                          >
                            {track.label ?? track.language}
                          </button>
                        );
                      })}
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="relative">
              <PlayerIconButton label="Share" onClick={() => void shareVideo()}>
                <Share2 className="h-5 w-5" />
              </PlayerIconButton>
              {shareCopied && (
                <span className="absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-md bg-black/90 px-2 py-1 text-[10px] font-medium text-white">
                  Link copied
                </span>
              )}
            </div>
            <PlayerIconButton
              label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </PlayerIconButton>
          </div>
        </div>
      </div>
    </div>
  );
}
