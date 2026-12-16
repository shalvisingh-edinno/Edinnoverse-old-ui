const STORAGE_KEY = 'edinnoverse.lms.preferredAudioLanguage';

const LANGUAGE_LABELS: Record<string, string> = {
  ar: 'Arabic',
  bn: 'Bengali',
  en: 'English',
  es: 'Spanish',
  fr: 'French',
  gu: 'Gujarati',
  hi: 'Hindi',
  kn: 'Kannada',
  ml: 'Malayalam',
  mr: 'Marathi',
  pa: 'Punjabi',
  ta: 'Tamil',
  te: 'Telugu',
  ur: 'Urdu',
  zh: 'Chinese',
};

export interface LmsAudioTrack {
  language: string;
  label?: string;
  role?: string;
  isDefault?: boolean;
  hlsUrl?: string;
  playbackUrl?: string;
  embedUrl?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readString(source: Record<string, unknown> | null, ...keys: string[]): string | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function readBoolean(source: Record<string, unknown> | null, ...keys: string[]): boolean | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (value === true || value === 1) return true;
    if (value === false || value === 0) return false;
    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === 'true') return true;
      if (normalized === 'false') return false;
    }
  }
  return undefined;
}

export function normalizeLang(code: string): string {
  return code.trim().toLowerCase();
}

export function sameLang(a?: string | null, b?: string | null): boolean {
  if (!a || !b) return false;
  const left = normalizeLang(a);
  const right = normalizeLang(b);
  if (left === right) return true;
  return left.split('-')[0] === right.split('-')[0];
}

export function audioLanguageLabel(language: string, fallback?: string): string {
  if (fallback?.trim()) return fallback.trim();
  const primary = normalizeLang(language).split('-')[0];
  if (LANGUAGE_LABELS[primary]) return LANGUAGE_LABELS[primary];
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'language' }).of(primary);
    if (name) return name;
  } catch {
    // Intl.DisplayNames may be unavailable for some runtimes.
  }
  return language.trim() || 'Audio';
}

/** Stable id — keeps same-language tracks distinct when labels differ (e.g. English Female/Male). */
export function audioTrackKey(track: LmsAudioTrack): string {
  const language = normalizeLang(track.language);
  const label = (track.label ?? '').trim().toLowerCase();
  const role = (track.role ?? '').trim().toLowerCase();
  if (label) return `${language}|${label}|${role}`;
  if (!language || language === 'und') {
    return `${language}|${role}`;
  }
  return language;
}

function trackKey(track: LmsAudioTrack): string {
  return audioTrackKey(track);
}

export function sameAudioTrack(a?: LmsAudioTrack | null, b?: LmsAudioTrack | null): boolean {
  if (!a || !b) return false;
  return audioTrackKey(a) === audioTrackKey(b);
}

export function uniqueAudioTracks(tracks: LmsAudioTrack[]): LmsAudioTrack[] {
  const seen = new Set<string>();
  const result: LmsAudioTrack[] = [];
  for (const track of tracks) {
    const language = track.language?.trim();
    if (!language) continue;
    const normalized: LmsAudioTrack = {
      ...track,
      language: normalizeLang(language),
      label: audioLanguageLabel(language, track.label),
    };
    const key = trackKey(normalized);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(normalized);
  }
  return result;
}

function normalizeAudioTrack(value: unknown): LmsAudioTrack | null {
  if (typeof value === 'string') {
    const language = value.trim();
    if (!language) return null;
    return { language: normalizeLang(language), label: audioLanguageLabel(language) };
  }

  const source = asRecord(value);
  const language = readString(
    source,
    'language',
    'lang',
    'code',
    'iso',
    'audioLanguage',
    'audio_language',
  );
  if (!language) return null;

  return {
    language: normalizeLang(language),
    label: audioLanguageLabel(
      language,
      readString(source, 'label', 'name', 'title', 'displayName', 'display_name'),
    ),
    role: readString(source, 'role'),
    isDefault: readBoolean(source, 'isDefault', 'is_default', 'default'),
    hlsUrl: readString(source, 'hlsUrl', 'hls_url'),
    playbackUrl: readString(source, 'playbackUrl', 'playback_url'),
    embedUrl: readString(source, 'embedUrl', 'embed_url'),
  };
}

function readTrackList(source: Record<string, unknown> | null): unknown[] | null {
  if (!source) return null;
  for (const key of [
    'audioTracks',
    'audio_tracks',
    'availableAudioLanguages',
    'available_audio_languages',
    'languages',
  ]) {
    const value = source[key];
    if (Array.isArray(value)) return value;
  }
  return null;
}

export function audioTracksFromVideo(video: unknown): LmsAudioTrack[] {
  if (Array.isArray(video)) {
    return uniqueAudioTracks(video.map(normalizeAudioTrack).filter((track): track is LmsAudioTrack => Boolean(track)));
  }

  const source = asRecord(video);
  const list = readTrackList(source);
  if (!list) return [];
  return uniqueAudioTracks(list.map(normalizeAudioTrack).filter((track): track is LmsAudioTrack => Boolean(track)));
}

export function defaultAudioLanguageFromVideo(video: unknown): string | undefined {
  const source = asRecord(video);
  const explicit = readString(
    source,
    'defaultAudioLanguage',
    'default_audio_language',
    'defaultLanguage',
    'default_language',
  );
  if (explicit) return normalizeLang(explicit);
  return audioTracksFromVideo(video).find((track) => track.isDefault)?.language;
}

export function getStoredAudioLanguage(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value?.trim() ? normalizeLang(value) : null;
  } catch {
    return null;
  }
}

export function storeAudioLanguage(language: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, normalizeLang(language));
  } catch {
    // Ignore private-mode / quota errors.
  }
}

export function resolvePreferredAudioLanguage(
  tracks: LmsAudioTrack[],
  defaultAudioLanguage?: string,
): string | null {
  const unique = uniqueAudioTracks(tracks);
  if (!unique.length) return null;

  const stored = getStoredAudioLanguage();
  const storedMatch = stored ? unique.find((track) => sameLang(track.language, stored)) : undefined;
  if (storedMatch) return storedMatch.language;

  if (defaultAudioLanguage) {
    const apiDefault = unique.find((track) => sameLang(track.language, defaultAudioLanguage));
    if (apiDefault) return apiDefault.language;
  }

  const markedDefault = unique.find((track) => track.isDefault);
  if (markedDefault) return markedDefault.language;

  if (typeof navigator !== 'undefined') {
    const browserLang = navigator.language?.split('-')[0];
    const browserMatch = unique.find((track) => sameLang(track.language, browserLang));
    if (browserMatch) return browserMatch.language;
  }

  return unique[0]?.language ?? null;
}

export function audioTrackHasOwnStream(track?: LmsAudioTrack | null): boolean {
  return Boolean(track?.hlsUrl?.trim() || track?.playbackUrl?.trim() || track?.embedUrl?.trim());
}

export function mergeAudioTracks(
  apiTracks: LmsAudioTrack[],
  streamTracks: LmsAudioTrack[],
): LmsAudioTrack[] {
  const api = uniqueAudioTracks(apiTracks);
  const stream = uniqueAudioTracks(streamTracks);

  if (stream.length > 1) {
    return stream.map((item) => {
      const fromApi = api.find(
        (track) =>
          sameAudioTrack(track, item) ||
          (sameLang(track.language, item.language) &&
            (!item.label || !track.label || track.label === item.label)),
      );
      return {
        ...item,
        // Manifest labels are source of truth (e.g. English Female vs Male).
        label: audioLanguageLabel(item.language, item.label || fromApi?.label),
        isDefault: fromApi?.isDefault ?? item.isDefault,
        role: item.role ?? fromApi?.role,
      };
    });
  }

  if (api.length > 1) return api;
  if (api.length) return api;
  return stream;
}

export function canSelectAudioLanguage(tracks: LmsAudioTrack[]): boolean {
  return uniqueAudioTracks(tracks).length > 1;
}

export function canSwitchLanguageInEmbed(tracks: LmsAudioTrack[]): boolean {
  const urls = uniqueAudioTracks(tracks)
    .map((track) => (track.embedUrl || track.playbackUrl || track.hlsUrl || '').trim())
    .filter(Boolean);
  return new Set(urls).size > 1;
}

export function tracksFromShakaPlayer(player: {
  getAudioLanguagesAndRoles?: () => Array<{ language?: string; role?: string; label?: string }>;
  getVariantTracks?: () => Array<{
    language?: string;
    audioLanguage?: string;
    originalLanguage?: string;
    label?: string;
  }>;
}): LmsAudioTrack[] {
  // Prefer variant tracks — labels distinguish same-language muxes (Female/Male English).
  const fromVariants = uniqueAudioTracks(
    (player.getVariantTracks?.() ?? []).flatMap((track) => {
      const language = (track.audioLanguage || track.language || track.originalLanguage || '').trim();
      if (!language) return [];
      const next: LmsAudioTrack = {
        language: normalizeLang(language),
        label: audioLanguageLabel(language, track.label),
      };
      return [next];
    }),
  );
  if (fromVariants.length > 1) return fromVariants;

  const fromRoles = uniqueAudioTracks(
    (player.getAudioLanguagesAndRoles?.() ?? []).flatMap((item) => {
      const language = item.language?.trim();
      if (!language) return [];
      const track: LmsAudioTrack = {
        language: normalizeLang(language),
        role: item.role,
        label: audioLanguageLabel(language, item.label),
      };
      return [track];
    }),
  );

  return fromRoles.length ? fromRoles : fromVariants;
}
