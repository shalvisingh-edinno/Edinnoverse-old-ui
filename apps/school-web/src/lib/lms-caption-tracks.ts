/** Sidecar WebVTT captions from Bunny CDN (signed URLs from backend). */
export interface LmsCaptionTrack {
  language: string;
  label: string;
  src: string;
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

function normalizeCaption(value: unknown): LmsCaptionTrack | null {
  const source = asRecord(value);
  if (!source) return null;

  const src = readString(source, 'src', 'url', 'vttUrl', 'vtt_url', 'captionUrl', 'caption_url');
  if (!src) return null;

  const language =
    readString(source, 'language', 'lang', 'code', 'srclang', 'iso') || 'und';
  const label =
    readString(source, 'label', 'name', 'title', 'displayName', 'display_name') || language;

  return { language, label, src };
}

/** Parse DB/API form "en-English" / "hi-Hindi" into language + label (no src). */
export function parseSubtitleLanguageTag(raw: string): { language: string; label: string } | null {
  const value = raw.trim();
  if (!value) return null;
  const dash = value.indexOf('-');
  if (dash <= 0) {
    return { language: value.toLowerCase(), label: value };
  }
  const language = value.slice(0, dash).trim().toLowerCase();
  const label = value.slice(dash + 1).trim() || language;
  if (!language) return null;
  return { language, label };
}

/**
 * Read caption tracks from a video payload.
 * Prefers `captions[]` with src (from GET /videos/by-chapter).
 */
export function captionsFromVideo(video: unknown): LmsCaptionTrack[] {
  const source = asRecord(video);
  if (!source) return [];

  for (const key of ['captions', 'captionTracks', 'caption_tracks', 'subtitles', 'subtitleTracks']) {
    const list = source[key];
    if (!Array.isArray(list)) continue;
    const seen = new Set<string>();
    const tracks: LmsCaptionTrack[] = [];
    for (const item of list) {
      const track = normalizeCaption(item);
      if (!track) continue;
      const keyId = `${track.language}|${track.src}`;
      if (seen.has(keyId)) continue;
      seen.add(keyId);
      tracks.push(track);
    }
    if (tracks.length) return tracks;
  }

  return [];
}

/** Labels only — from availableSubtitleLanguages ("en-English"). Not playable without src. */
export function subtitleLanguageLabelsFromVideo(
  video: unknown,
): Array<{ language: string; label: string }> {
  const source = asRecord(video);
  if (!source) return [];

  const list = source.availableSubtitleLanguages ?? source.available_subtitle_languages;
  if (!Array.isArray(list)) return [];

  const seen = new Set<string>();
  const result: Array<{ language: string; label: string }> = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const parsed = parseSubtitleLanguageTag(item);
    if (!parsed || seen.has(parsed.language)) continue;
    seen.add(parsed.language);
    result.push(parsed);
  }
  return result;
}
