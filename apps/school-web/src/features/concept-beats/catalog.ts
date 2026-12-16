import { BEATS, SUBJECTS, type SeedBeat } from './data/beats.data';
import { TRANSCRIPT } from './data/transcript.data';

export const INTRUSION_SLUG = 'intrusion-alert-system';

export const SCOPE_LABELS: Record<string, string> = {
  AT_GRADE: 'On the Class 6 syllabus',
  ABOVE_GRADE_ANALOGY: 'Above Class 6 — analogy only',
  BELOW_GRADE_REVIEW: 'Revision from an earlier class',
  ADJACENT_ENRICHMENT: 'Beyond the syllabus — enrichment',
};

export const DEVICE_LABELS: Record<string, string> = {
  HISTORICAL_ANALOGY: 'Historical analogy',
  NARRATIVE: 'Story framing',
  COMPONENT_EXPLANATION: 'Component explanation',
  STEP_BY_STEP_BUILD: 'Step-by-step build',
  FAULT_INJECTION: 'Fault injection',
  FAULT_RECOVERY: 'Fault recovery',
  MECHANISM_EXPLANATION: 'Mechanism explanation',
  CODE_WALKTHROUGH: 'Code walkthrough',
  RULE_TABLE: 'Input-output rule',
  LIVE_DEMO: 'Live demonstration',
  DIRECT_INSTRUCTION: 'Direct instruction',
  SYSTEM_SUMMARY: 'System summary',
};

export type ConceptBeat = SeedBeat & {
  id: string;
  subject: (typeof SUBJECTS)[number];
};

export type ConceptCatalog = {
  slug: string;
  title: string;
  beats: ConceptBeat[];
  subjects: typeof SUBJECTS;
  transcript: Array<{ chapter: string; topic: string; tIn: number; tOut: number; text: string }>;
};

const intrusion: ConceptCatalog = {
  slug: INTRUSION_SLUG,
  title: 'Intrusion Alert System',
  subjects: SUBJECTS,
  transcript: TRANSCRIPT,
  beats: BEATS.map((beat, index) => ({
    ...beat,
    id: `${beat.conceptCode}-${index}`,
    subject: SUBJECTS.find((subject) => subject.code === beat.subjectCode) ?? SUBJECTS[0],
  })),
};

/** Lessons that have a verified concept-beat file. Titles are matched loosely so LMS naming still hits. */
const CATALOG: { test: (title: string) => boolean; entry: ConceptCatalog }[] = [
  {
    test: (title) => title.toLowerCase().includes('intrusion'),
    entry: intrusion,
  },
];

export function conceptCatalogForLesson(...parts: Array<string | undefined>): ConceptCatalog | null {
  const blob = parts.filter(Boolean).join(' ').trim();
  if (!blob) return null;
  return CATALOG.find((item) => item.test(blob))?.entry ?? null;
}

export function catalogOrEmpty(title: string, ...parts: Array<string | undefined>): ConceptCatalog {
  return conceptCatalogForLesson(title, ...parts) ?? {
    slug: 'untagged',
    title: title.trim() || 'Lesson',
    subjects: SUBJECTS,
    transcript: [],
    beats: [],
  };
}

export function fmtClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
