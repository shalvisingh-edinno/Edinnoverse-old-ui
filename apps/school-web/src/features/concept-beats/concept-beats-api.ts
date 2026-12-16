import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

/** Player events accepted by POST /lms/analytics/events. */
export type ConceptBeatEventType =
  | 'VIDEO_PLAY'
  | 'VIDEO_PAUSE'
  | 'VIDEO_SEEK'
  | 'VIDEO_COMPLETE'
  | 'BEAT_ENTER'
  | 'BEAT_EXIT'
  | 'BEAT_CARD_OPENED'
  | 'BEAT_CARD_CLOSED'
  | 'BEAT_SEEK_FROM_RAIL'
  | 'BEAT_MARKER_HOVER'
  | 'XRAY_TOGGLED'
  | 'SUBJECT_FILTER_CHANGED'
  | 'EXPLORE_LINK_CLICKED'
  | 'REFLECTION_VIEWED'
  | 'PROVENANCE_OPENED'
  | 'TRANSCRIPT_LINE_CLICKED'
  | 'FULLSCREEN_ENTERED'
  | 'FULLSCREEN_EXITED'
  | 'CAROUSEL_SHOWN'
  | 'CAROUSEL_CARD_CLICKED'
  | 'CHECKPOINT_REACHED'
  | 'CHECKPOINT_STARTED'
  | 'CHECKPOINT_SKIPPED'
  | 'CHECKPOINT_COMPLETED'
  | 'CHECKPOINT_QUESTION_ANSWERED'
  | 'CHECKPOINT_REVIEW_JUMP';

export class ConceptBeatsApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ConceptBeatsApiError';
    this.status = status;
    this.code = code || message;
  }

  get ediQuestRequired(): boolean {
    return this.status === 403 && /edi_quest_required/i.test(`${this.code} ${this.message}`);
  }

  get stillProcessing(): boolean {
    return this.status === 409 && /process/i.test(`${this.code} ${this.message}`);
  }
}

export interface XraySubject {
  id: string;
  code: string;
  label: string;
  colorHex: string;
  tintHex: string;
  laneOrder: number;
  beatCount: number;
  secondsTaught: number;
}

export interface BeatSubject {
  id: string;
  code: string;
  label: string;
  colorHex: string;
  tintHex?: string;
  laneOrder?: number;
}

export interface BeatLink {
  id?: string;
  label: string;
  url: string;
  kind: string;
  sortOrder: number;
}

export interface ConceptBeat {
  id: string;
  videoId?: string;
  subjectId: string;
  conceptCode: string;
  conceptLabel: string;
  studentLabel: string;
  tIn: number;
  tOut: number;
  teachingDevice: string;
  anchorSentence: string;
  chapterRef?: string;
  scopeFlag: string;
  depthNote?: string;
  reflectionPrompt?: string;
  thumbUrl?: string;
  confidence?: number;
  isVerified?: boolean;
  sortOrder?: number;
  subject: BeatSubject;
  links: BeatLink[];
  conceptVideos: XrayVideo[];
}

export interface TranscriptLine {
  id: string;
  chapter?: string;
  topic?: string;
  tIn: number;
  tOut: number;
  text: string;
  sortOrder: number;
}

export interface BeatOverlap {
  aId: string;
  bId: string;
  seconds: number;
  label: string;
}

export interface XrayVideo {
  id: string;
  slug?: string;
  title: string;
  description?: string;
  durationSec: number | null;
  gradeBand?: string;
  surfaceSubject?: string;
  posterUrl?: string;
  playbackUrl?: string;
  hlsUrl?: string;
  embedUrl?: string;
  hlsSigned?: boolean;
  status?: string;
  chapterId?: string;
  topicId?: string;
}

export interface XrayResponse {
  video: XrayVideo;
  subjects: XraySubject[];
  beats: ConceptBeat[];
  transcript: TranscriptLine[];
  overlaps: BeatOverlap[];
  relatedVideos: {
    sameGrade: XrayVideo[];
    otherGrade: XrayVideo[];
    other: XrayVideo[];
  };
}

export interface CheckpointQuestion {
  id: string;
  stem: string;
  options: string[];
  sortOrder: number;
  beat: {
    id: string;
    conceptCode: string;
    studentLabel: string;
    tIn?: number;
    subject: { id?: string; code: string; label: string; colorHex: string } | null;
  } | null;
}

export interface VideoCheckpoint {
  id: string;
  ordinal: number;
  title: string;
  tAt: number;
  blurb: string;
  completed: boolean;
  questionCount: number;
  questions: CheckpointQuestion[];
}

export interface CheckpointsResponse {
  videoId: string;
  checkpoints: VideoCheckpoint[];
}

export interface AttemptStarted {
  id: string;
  checkpointId: string;
  sessionId: string;
  startedAt?: string;
  total: number;
}

export interface GradedResult {
  questionId: string;
  answered: boolean;
  chosenIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation?: string;
  ms?: number;
  beat: {
    id?: string;
    conceptCode?: string;
    studentLabel: string;
    tIn?: number;
    tOut?: number;
    subject?: { id?: string; code?: string; label?: string; colorHex?: string } | null;
  } | null;
}

export interface GradeBySubjectLane {
  subject: { id?: string; code?: string; label: string; colorHex?: string };
  total: number;
  correct: number;
  answered: number;
}

export interface SubmitAttemptResult {
  attemptId: string;
  checkpointId: string;
  score: number;
  total: number;
  completedAt?: string;
  results: GradedResult[];
  bySubject: {
    lanes: GradeBySubjectLane[];
    withoutSubject?: { total: number; correct: number; answered: number };
  };
}

export interface CaptionTrack {
  language: string;
  label: string;
  src: string;
}

export interface VocabLists {
  teachingDevices: { value: string; label: string }[];
  scopeFlags: { value: string; label: string }[];
  linkKinds: string[];
}

export interface SharedConcept {
  beatId?: string;
  conceptCode: string;
  studentLabel?: string;
  tIn: number;
  thumbUrl?: string;
  subject?: { code?: string; label?: string; colorHex?: string };
}

export interface ConceptRelatedCard {
  videoId: string;
  title: string;
  durationSec: number | null;
  gradeBand?: string;
  surfaceSubject?: string;
  posterUrl?: string;
  sharedConceptCount: number;
  sharedConcepts: SharedConcept[];
  chapterId?: string;
  topicId?: string;
}

export interface ConceptRelatedResponse {
  videoId: string;
  focus: string | null;
  sharedCodeCount: number;
  related: ConceptRelatedCard[];
  teachingThisConcept?: ConceptRelatedCard[];
}

export interface AnalyticsEvent {
  videoId: string;
  beatId?: string;
  sessionId: string;
  type: ConceptBeatEventType;
  tPlayhead?: number;
  dwellMs?: number;
  meta?: Record<string, unknown>;
}

const SESSION_KEY = 'concept-beats-session';

export function conceptBeatsSessionId(): string {
  if (typeof window === 'undefined') return 'sess';
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing.slice(0, 64);
    const id = (crypto.randomUUID?.() || `sess-${Date.now()}`).slice(0, 64);
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return `sess-${Date.now()}`.slice(0, 64);
  }
}

function lmsPath(path: string): string {
  return `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}

function isPresent<T>(item: T): item is NonNullable<T> {
  return item != null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function str(source: Record<string, unknown> | null, ...keys: string[]): string | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

function num(source: Record<string, unknown> | null, ...keys: string[]): number | undefined {
  if (!source) return undefined;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) return Number(value);
  }
  return undefined;
}

function bool(source: Record<string, unknown> | null, key: string): boolean | undefined {
  const value = source?.[key];
  if (value === true || value === false) return value;
  return undefined;
}

async function readEnvelope(response: Response): Promise<{ message: string; code: string; data: unknown }> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  const data = body.data;
  const nested = asRecord(data);
  const message =
    str(body, 'message') ||
    str(nested, 'message', 'error') ||
    `Request failed (${response.status})`;
  const code = str(body, 'code') || str(nested, 'code') || message;
  return { message, code, data };
}

async function lmsRequest<T>(path: string, init: RequestInit, map: (data: unknown) => T): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetchWithAuth(lmsPath(path), { ...init, headers });
  const envelope = await readEnvelope(response);
  if (!response.ok) {
    throw new ConceptBeatsApiError(response.status, envelope.message, envelope.code);
  }
  return map(envelope.data);
}

function parseSubject(raw: unknown, totals = false): XraySubject | null {
  const source = asRecord(raw);
  const id = str(source, 'id');
  const label = str(source, 'label');
  if (!id || !label) return null;
  return {
    id,
    code: str(source, 'code') || id,
    label,
    colorHex: str(source, 'colorHex', 'color_hex') || '#5B5D85',
    tintHex: str(source, 'tintHex', 'tint_hex') || 'transparent',
    laneOrder: num(source, 'laneOrder', 'lane_order') ?? 0,
    beatCount: totals ? num(source, 'beatCount', 'beat_count') ?? 0 : 0,
    secondsTaught: totals ? num(source, 'secondsTaught', 'seconds_taught') ?? 0 : 0,
  };
}

function parseBeatSubject(raw: unknown): BeatSubject | null {
  const subject = parseSubject(raw);
  if (!subject) return null;
  return {
    id: subject.id,
    code: subject.code,
    label: subject.label,
    colorHex: subject.colorHex,
    tintHex: subject.tintHex,
    laneOrder: subject.laneOrder,
  };
}

function parseLinks(raw: unknown): BeatLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const source = asRecord(item);
      const label = str(source, 'label');
      const url = str(source, 'url');
      const kind = str(source, 'kind');
      if (!label || !url || !kind) return null;
      return {
        id: str(source, 'id'),
        label,
        url,
        kind,
        sortOrder: num(source, 'sortOrder', 'sort_order') ?? 0,
      };
    })
    .filter(isPresent)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

function parseBeat(raw: unknown): ConceptBeat | null {
  const source = asRecord(raw);
  const id = str(source, 'id');
  const subjectId = str(source, 'subjectId', 'subject_id');
  const subject = parseBeatSubject(source?.subject);
  const studentLabel = str(source, 'studentLabel', 'student_label');
  const tIn = num(source, 'tIn', 't_in');
  const tOut = num(source, 'tOut', 't_out');
  if (!id || !subjectId || !subject || !studentLabel || tIn == null || tOut == null) return null;
  return {
    id,
    videoId: str(source, 'videoId', 'video_id'),
    subjectId,
    conceptCode: str(source, 'conceptCode', 'concept_code') || '',
    conceptLabel: str(source, 'conceptLabel', 'concept_label') || studentLabel,
    studentLabel,
    tIn,
    tOut,
    teachingDevice: str(source, 'teachingDevice', 'teaching_device') || '',
    anchorSentence: str(source, 'anchorSentence', 'anchor_sentence') || '',
    chapterRef: str(source, 'chapterRef', 'chapter_ref'),
    scopeFlag: str(source, 'scopeFlag', 'scope_flag') || '',
    depthNote: str(source, 'depthNote', 'depth_note'),
    reflectionPrompt: str(source, 'reflectionPrompt', 'reflection_prompt'),
    thumbUrl: str(source, 'thumbUrl', 'thumb_url'),
    confidence: num(source, 'confidence'),
    isVerified: bool(source, 'isVerified') ?? bool(source, 'is_verified'),
    sortOrder: num(source, 'sortOrder', 'sort_order'),
    subject,
    links: parseLinks(source?.links),
    conceptVideos: (Array.isArray(source?.conceptVideos)
      ? source.conceptVideos
      : Array.isArray(source?.concept_videos)
        ? source.concept_videos
        : []
    )
      .map(parseVideo)
      .filter(isPresent),
  };
}

function bunnyPosterFromHls(hlsUrl?: string) {
  if (!hlsUrl) return undefined;
  const match = hlsUrl.match(/^(https?:\/\/[^/]+\/[0-9a-f-]{36})\//i);
  return match ? `${match[1]}/thumbnail.jpg` : undefined;
}

function parseVideo(raw: unknown): XrayVideo | null {
  const source = asRecord(raw);
  const id = str(source, 'id', 'videoId', 'video_id');
  const title = str(source, 'title');
  if (!id || !title) return null;
  const reportedDuration = num(source, 'durationSec', 'duration_sec', 'duration');
  const hlsUrl = str(source, 'hlsUrl', 'hls_url');
  return {
    id,
    slug: str(source, 'slug'),
    title,
    description: str(source, 'description'),
    durationSec: reportedDuration && reportedDuration > 0 ? reportedDuration : null,
    gradeBand: str(source, 'gradeBand', 'grade_band'),
    surfaceSubject: str(source, 'surfaceSubject', 'surface_subject'),
    posterUrl:
      str(source, 'posterUrl', 'poster_url', 'thumbnailUrl', 'thumbnail_url') || bunnyPosterFromHls(hlsUrl),
    playbackUrl: str(source, 'playbackUrl', 'playback_url'),
    hlsUrl,
    embedUrl: str(source, 'embedUrl', 'embed_url'),
    hlsSigned: bool(source, 'hlsSigned') ?? bool(source, 'hls_signed'),
    status: str(source, 'status'),
    chapterId: str(source, 'chapterId', 'chapter_id'),
    topicId: str(source, 'topicId', 'topic_id'),
  };
}

function parseXray(data: unknown): XrayResponse {
  const source = asRecord(data);
  const video = parseVideo(source?.video);
  if (!video) throw new ConceptBeatsApiError(200, 'Concept beats response did not include a video.');
  const subjects = (Array.isArray(source?.subjects) ? source.subjects : [])
    .map((item) => parseSubject(item, true))
    .filter(isPresent)
    .sort((a, b) => a.laneOrder - b.laneOrder);
  const beats = (Array.isArray(source?.beats) ? source.beats : [])
    .map(parseBeat)
    .filter(isPresent)
    .sort((a, b) => a.tIn - b.tIn || (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const transcript = (Array.isArray(source?.transcript) ? source.transcript : [])
    .map((item) => {
      const row = asRecord(item);
      const id = str(row, 'id');
      const text = str(row, 'text');
      const tIn = num(row, 'tIn', 't_in');
      const tOut = num(row, 'tOut', 't_out');
      if (!id || !text || tIn == null || tOut == null) return null;
      return {
        id,
        chapter: str(row, 'chapter'),
        topic: str(row, 'topic'),
        tIn,
        tOut,
        text,
        sortOrder: num(row, 'sortOrder', 'sort_order') ?? tIn,
      } satisfies TranscriptLine;
    })
    .filter(isPresent)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.tIn - b.tIn);
  const overlaps = (Array.isArray(source?.overlaps) ? source.overlaps : [])
    .map((item) => {
      const row = asRecord(item);
      const aId = str(row, 'aId', 'a_id');
      const bId = str(row, 'bId', 'b_id');
      const label = str(row, 'label');
      const seconds = num(row, 'seconds');
      if (!aId || !bId || !label || seconds == null) return null;
      return { aId, bId, label, seconds };
    })
    .filter(isPresent);
  const related = asRecord(source?.relatedVideos) || asRecord(source?.related_videos);
  const list = (key: string, alt: string) =>
    (Array.isArray(related?.[key]) ? related[key] : Array.isArray(related?.[alt]) ? related[alt] : [])
      .map(parseVideo)
      .filter(isPresent);
  return {
    video,
    subjects,
    beats,
    transcript,
    overlaps,
    relatedVideos: {
      sameGrade: list('sameGrade', 'same_grade'),
      otherGrade: list('otherGrade', 'other_grade'),
      other: list('other', 'other'),
    },
  };
}

function parseCheckpoints(data: unknown): CheckpointsResponse {
  const source = asRecord(data);
  const checkpoints = (Array.isArray(source?.checkpoints) ? source.checkpoints : [])
    .map((item) => {
      const row = asRecord(item);
      const id = str(row, 'id');
      const title = str(row, 'title');
      const tAt = num(row, 'tAt', 't_at');
      if (!id || !title || tAt == null) return null;
      const questions = (Array.isArray(row?.questions) ? row.questions : [])
        .map((question) => {
          const q = asRecord(question);
          const qid = str(q, 'id');
          const stem = str(q, 'stem');
          const options = Array.isArray(q?.options)
            ? q.options.filter((option): option is string => typeof option === 'string')
            : [];
          if (!qid || !stem) return null;
          const beatRaw = asRecord(q?.beat);
          const beatId = str(beatRaw, 'id');
          const beat = beatId
            ? {
                id: beatId,
                conceptCode: str(beatRaw, 'conceptCode', 'concept_code') || '',
                studentLabel: str(beatRaw, 'studentLabel', 'student_label') || '',
                tIn: num(beatRaw, 'tIn', 't_in'),
                subject: (() => {
                  const subject = parseBeatSubject(beatRaw?.subject);
                  return subject
                    ? { id: subject.id, code: subject.code, label: subject.label, colorHex: subject.colorHex }
                    : null;
                })(),
              }
            : null;
          return {
            id: qid,
            stem,
            options,
            sortOrder: num(q, 'sortOrder', 'sort_order') ?? 0,
            beat,
          } satisfies CheckpointQuestion;
        })
        .filter(isPresent)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      return {
        id,
        ordinal: num(row, 'ordinal') ?? 0,
        title,
        tAt,
        blurb: str(row, 'blurb') || '',
        completed: bool(row, 'completed') === true,
        questionCount: num(row, 'questionCount', 'question_count') ?? questions.length,
        questions,
      } satisfies VideoCheckpoint;
    })
    .filter(isPresent)
    .sort((a, b) => a.ordinal - b.ordinal || a.tAt - b.tAt);
  return { videoId: str(source, 'videoId', 'video_id') || '', checkpoints };
}

function parseGrade(data: unknown): SubmitAttemptResult {
  const source = asRecord(data);
  const attemptId = str(source, 'attemptId', 'attempt_id');
  const checkpointId = str(source, 'checkpointId', 'checkpoint_id');
  if (!attemptId || !checkpointId) {
    throw new ConceptBeatsApiError(200, 'Checkpoint result did not include an attempt.');
  }
  const results = (Array.isArray(source?.results) ? source.results : [])
    .map((item) => {
      const row = asRecord(item);
      const questionId = str(row, 'questionId', 'question_id');
      if (!questionId) return null;
      const beatRaw = asRecord(row?.beat);
      return {
        questionId,
        answered: bool(row, 'answered') === true,
        chosenIndex: num(row, 'chosenIndex', 'chosen_index') ?? null,
        correctIndex: num(row, 'correctIndex', 'correct_index') ?? 0,
        isCorrect: bool(row, 'isCorrect') === true || bool(row, 'is_correct') === true,
        explanation: str(row, 'explanation'),
        ms: num(row, 'ms'),
        beat: beatRaw
          ? {
              id: str(beatRaw, 'id'),
              conceptCode: str(beatRaw, 'conceptCode', 'concept_code'),
              studentLabel: str(beatRaw, 'studentLabel', 'student_label') || '',
              tIn: num(beatRaw, 'tIn', 't_in'),
              tOut: num(beatRaw, 'tOut', 't_out'),
              subject: parseBeatSubject(beatRaw.subject),
            }
          : null,
      } satisfies GradedResult;
    })
    .filter(isPresent);
  const by = asRecord(source?.bySubject) || asRecord(source?.by_subject);
  const lanes = (Array.isArray(by?.lanes) ? by.lanes : [])
    .map((item) => {
      const row = asRecord(item);
      const subject = parseBeatSubject(row?.subject);
      if (!subject) return null;
      return {
        subject,
        total: num(row, 'total') ?? 0,
        correct: num(row, 'correct') ?? 0,
        answered: num(row, 'answered') ?? 0,
      } satisfies GradeBySubjectLane;
    })
    .filter(isPresent);
  const without = asRecord(by?.withoutSubject) || asRecord(by?.without_subject);
  return {
    attemptId,
    checkpointId,
    score: num(source, 'score') ?? 0,
    total: num(source, 'total') ?? results.length,
    completedAt: str(source, 'completedAt', 'completed_at'),
    results,
    bySubject: {
      lanes,
      withoutSubject: without
        ? {
            total: num(without, 'total') ?? 0,
            correct: num(without, 'correct') ?? 0,
            answered: num(without, 'answered') ?? 0,
          }
        : undefined,
    },
  };
}

function parseRelatedCard(raw: unknown): ConceptRelatedCard | null {
  const source = asRecord(raw);
  const videoId = str(source, 'videoId', 'video_id', 'id');
  const title = str(source, 'title');
  if (!videoId || !title) return null;
  const sharedConcepts = (Array.isArray(source?.sharedConcepts) ? source.sharedConcepts : Array.isArray(source?.shared_concepts) ? source.shared_concepts : [])
    .map((item) => {
      const row = asRecord(item);
      const conceptCode = str(row, 'conceptCode', 'concept_code');
      const tIn = num(row, 'tIn', 't_in');
      if (!conceptCode || tIn == null) return null;
      const subject = parseBeatSubject(row?.subject);
      return {
        beatId: str(row, 'beatId', 'beat_id'),
        conceptCode,
        studentLabel: str(row, 'studentLabel', 'student_label'),
        tIn,
        thumbUrl: str(row, 'thumbUrl', 'thumb_url'),
        subject: subject ? { code: subject.code, label: subject.label, colorHex: subject.colorHex } : undefined,
      } satisfies SharedConcept;
    })
    .filter(isPresent);
  return {
    videoId,
    title,
    durationSec: num(source, 'durationSec', 'duration_sec', 'duration') ?? null,
    gradeBand: str(source, 'gradeBand', 'grade_band'),
    surfaceSubject: str(source, 'surfaceSubject', 'surface_subject'),
    posterUrl: str(source, 'posterUrl', 'poster_url'),
    sharedConceptCount: num(source, 'sharedConceptCount', 'shared_concept_count') ?? sharedConcepts.length,
    sharedConcepts,
    chapterId: str(source, 'chapterId', 'chapter_id'),
    topicId: str(source, 'topicId', 'topic_id'),
  };
}

let vocabCache: VocabLists | null = null;

export function labelFromVocab(
  list: { value: string; label: string }[] | undefined,
  value: string | undefined,
): string {
  if (!value) return '';
  return list?.find((item) => item.value === value)?.label || value;
}

export const conceptBeatsApi = {
  xray(videoId: string) {
    return lmsRequest(`/lms/videos/${encodeURIComponent(videoId)}/xray`, { method: 'GET' }, parseXray);
  },

  checkpoints(videoId: string, sessionId: string) {
    const query = new URLSearchParams({ sessionId });
    return lmsRequest(
      `/lms/videos/${encodeURIComponent(videoId)}/checkpoints?${query}`,
      { method: 'GET' },
      parseCheckpoints,
    );
  },

  captions(videoId: string) {
    return lmsRequest(`/lms/videos/${encodeURIComponent(videoId)}/captions`, { method: 'GET' }, (data) => {
      const source = asRecord(data);
      const tracks = (Array.isArray(source?.tracks) ? source.tracks : [])
        .map((item) => {
          const row = asRecord(item);
          const src = str(row, 'src', 'url');
          if (!src) return null;
          const language = str(row, 'language', 'lang') || 'und';
          return { language, label: str(row, 'label') || language, src } satisfies CaptionTrack;
        })
        .filter(isPresent);
      return tracks;
    });
  },

  async vocab(): Promise<VocabLists> {
    if (vocabCache) return vocabCache;
    const lists = await lmsRequest(`/lms/beats/vocab`, { method: 'GET' }, (data) => {
      const source = asRecord(data);
      const pairs = (key: string) =>
        (Array.isArray(source?.[key]) ? source[key] : [])
          .map((item) => {
            const row = asRecord(item);
            const value = str(row, 'value');
            const label = str(row, 'label');
            if (!value || !label) return null;
            return { value, label };
          })
          .filter(isPresent);
      const linkKinds = (Array.isArray(source?.linkKinds) ? source.linkKinds : Array.isArray(source?.link_kinds) ? source.link_kinds : [])
        .filter((item): item is string => typeof item === 'string');
      return {
        teachingDevices: pairs('teachingDevices').length ? pairs('teachingDevices') : pairs('teaching_devices'),
        scopeFlags: pairs('scopeFlags').length ? pairs('scopeFlags') : pairs('scope_flags'),
        linkKinds,
      };
    });
    vocabCache = lists;
    return lists;
  },

  startAttempt(videoId: string, checkpointId: string, sessionId: string) {
    return lmsRequest(
      `/lms/videos/${encodeURIComponent(videoId)}/attempts`,
      { method: 'POST', body: JSON.stringify({ checkpointId, sessionId }) },
      (data) => {
        const source = asRecord(data);
        const id = str(source, 'id');
        if (!id) throw new ConceptBeatsApiError(201, 'Checkpoint attempt did not return an id.');
        return {
          id,
          checkpointId: str(source, 'checkpointId', 'checkpoint_id') || checkpointId,
          sessionId: str(source, 'sessionId', 'session_id') || sessionId,
          startedAt: str(source, 'startedAt', 'started_at'),
          total: num(source, 'total') ?? 0,
        } satisfies AttemptStarted;
      },
    );
  },

  submitAttempt(
    attemptId: string,
    answers: { questionId: string; chosenIndex: number; ms?: number }[],
  ) {
    return lmsRequest(
      `/lms/attempts/${encodeURIComponent(attemptId)}/submit`,
      { method: 'POST', body: JSON.stringify({ answers }) },
      parseGrade,
    );
  },

  related(videoId: string, focus?: string) {
    const query = new URLSearchParams();
    if (focus) query.set('focus', focus);
    const suffix = query.toString() ? `?${query}` : '';
    return lmsRequest(
      `/lms/concepts/videos/${encodeURIComponent(videoId)}/related${suffix}`,
      { method: 'GET' },
      (data) => {
        const source = asRecord(data);
        const related = (Array.isArray(source?.related) ? source.related : [])
          .map(parseRelatedCard)
          .filter(isPresent);
        const teachingRaw = source?.teachingThisConcept ?? source?.teaching_this_concept;
        const teaching = Array.isArray(teachingRaw)
          ? teachingRaw.map(parseRelatedCard).filter(isPresent)
          : undefined;
        return {
          videoId: str(source, 'videoId', 'video_id') || videoId,
          focus: str(source, 'focus') ?? null,
          sharedCodeCount: num(source, 'sharedCodeCount', 'shared_code_count') ?? 0,
          related,
          teachingThisConcept: teaching,
        } satisfies ConceptRelatedResponse;
      },
    );
  },

  async postEvents(events: AnalyticsEvent[]) {
    if (!events.length) return { accepted: 0, skipped: 0 };
    return lmsRequest(
      `/lms/analytics/events`,
      { method: 'POST', body: JSON.stringify({ events }) },
      (data) => {
        const source = asRecord(data);
        return {
          accepted: num(source, 'accepted') ?? 0,
          skipped: num(source, 'skipped') ?? 0,
        };
      },
    );
  },
};

export function beaconConceptEvents(events: AnalyticsEvent[]) {
  if (!events.length || typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') return false;
  const blob = new Blob([JSON.stringify({ events })], { type: 'application/json' });
  return navigator.sendBeacon(lmsPath('/lms/analytics/events'), blob);
}

/** Stack beats that share time on one lane so chips stay visible. */
export function stackBeatsOnLane(beats: ConceptBeat[]): { beat: ConceptBeat; row: number; rows: number }[] {
  const sorted = [...beats].sort((a, b) => a.tIn - b.tIn || a.tOut - b.tOut);
  const rowEnds: number[] = [];
  const placed = sorted.map((beat) => {
    let row = rowEnds.findIndex((end) => end <= beat.tIn);
    if (row < 0) {
      row = rowEnds.length;
      rowEnds.push(beat.tOut);
    } else {
      rowEnds[row] = beat.tOut;
    }
    return { beat, row };
  });
  const rows = Math.max(1, rowEnds.length);
  return placed.map((item) => ({ ...item, rows }));
}
