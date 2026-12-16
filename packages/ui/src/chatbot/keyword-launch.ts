/** Phase 1 Grade 6 / Chapter 8 project keyword slugs → human query text. */
export const KEYWORD_QUERY_BY_SLUG: Record<string, string> = {
  'soil-moisture-sensor': 'soil moisture sensor',
  'pir-sensor': 'PIR (Passive Infrared) sensor',
  ldr: 'LDR (Light Dependent Resistor)',
  buzzer: 'buzzer',
  'ultrasonic-sensor': 'ultrasonic sensor',
  'ir-sensor': 'IR sensor',
  '16x2-lcd': '16x2 LCD',
  'dht11-sensor': 'DHT11 sensor',
};

export interface KeywordLaunchPayload {
  keyword: string;
  query: string;
  grade: string;
  chapterNumber: number;
  section?: string;
}

export const KEYWORD_LAUNCH_EVENT = 'edibot:keyword-launch';
const PENDING_STORAGE_KEY = 'edibot-pending-keyword-launch';
const SENT_STORAGE_PREFIX = 'edibot-kw-sent:';
const FORCE_OPEN_STORAGE_KEY = 'edibot-force-open';

export function resolveKeywordQuery(slug: string): string {
  const normalized = slug.trim().toLowerCase();
  return KEYWORD_QUERY_BY_SLUG[normalized] ?? normalized.replace(/-/g, ' ');
}

export function parseChatLaunchParams(
  searchParams: Pick<URLSearchParams, 'get'>,
): KeywordLaunchPayload | null {
  const keyword = searchParams.get('kw')?.trim().toLowerCase();
  const grade = searchParams.get('grade')?.trim();
  const chapterRaw = searchParams.get('chapter')?.trim();
  const chapterNumber = chapterRaw ? Number(chapterRaw) : Number.NaN;
  if (!keyword || !grade || !Number.isFinite(chapterNumber)) {
    return null;
  }

  const section = searchParams.get('section')?.trim();
  return {
    keyword,
    query: resolveKeywordQuery(keyword),
    grade,
    chapterNumber,
    section: section || undefined,
  };
}

export function keywordLaunchSentKey(payload: KeywordLaunchPayload): string {
  return `${SENT_STORAGE_PREFIX}${payload.keyword}:${payload.grade}:${payload.chapterNumber}`;
}

function readSessionStorage(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSessionStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Ignore private-mode / quota errors.
  }
}

function removeSessionStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function parsePayload(raw: string | null): KeywordLaunchPayload | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<KeywordLaunchPayload>;
    if (
      typeof parsed.keyword !== 'string' ||
      typeof parsed.query !== 'string' ||
      typeof parsed.grade !== 'string' ||
      typeof parsed.chapterNumber !== 'number' ||
      !Number.isFinite(parsed.chapterNumber)
    ) {
      return null;
    }
    return {
      keyword: parsed.keyword,
      query: parsed.query,
      grade: parsed.grade,
      chapterNumber: parsed.chapterNumber,
      section: typeof parsed.section === 'string' ? parsed.section : undefined,
    };
  } catch {
    return null;
  }
}

export function peekPendingKeywordLaunch(): KeywordLaunchPayload | null {
  return parsePayload(readSessionStorage(PENDING_STORAGE_KEY));
}

export function consumePendingKeywordLaunch(): void {
  removeSessionStorage(PENDING_STORAGE_KEY);
}

export function hasAlreadySentKeywordLaunch(payload: KeywordLaunchPayload): boolean {
  return readSessionStorage(keywordLaunchSentKey(payload)) === '1';
}

export function markKeywordLaunchSent(payload: KeywordLaunchPayload): void {
  writeSessionStorage(keywordLaunchSentKey(payload), '1');
}

export function consumeForceOpenChat(): boolean {
  const shouldOpen = readSessionStorage(FORCE_OPEN_STORAGE_KEY) === '1';
  if (shouldOpen) removeSessionStorage(FORCE_OPEN_STORAGE_KEY);
  return shouldOpen;
}

/** Persist the Heyzine click and notify a mounted ChatWidget in the same tab. */
export function stashKeywordLaunch(payload: KeywordLaunchPayload): void {
  writeSessionStorage(PENDING_STORAGE_KEY, JSON.stringify(payload));
  writeSessionStorage(FORCE_OPEN_STORAGE_KEY, '1');
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(KEYWORD_LAUNCH_EVENT, { detail: payload }));
}
