import { NextResponse } from 'next/server';
import { CHECKPOINTS } from '@/features/concept-beats/data/assessment.data';
import { BEATS, SUBJECTS } from '@/features/concept-beats/data/beats.data';
import { INTRUSION_SLUG } from '@/features/concept-beats/catalog';

type GradeBody = {
  slug?: string;
  ordinal?: number;
  answers?: number[];
};

export async function POST(request: Request) {
  const body = (await request.json()) as GradeBody;
  if (body.slug !== INTRUSION_SLUG) {
    return NextResponse.json({ message: 'This lesson has no checkpoints.' }, { status: 404 });
  }

  const checkpoint = CHECKPOINTS.find((item) => item.ordinal === body.ordinal);
  if (!checkpoint) {
    return NextResponse.json({ message: 'Unknown checkpoint.' }, { status: 404 });
  }

  const results = checkpoint.questions.map((question, index) => {
    const chosenIndex = body.answers?.[index];
    const beat = BEATS.find((item) => item.conceptCode === question.beatCode) ?? null;
    const subject = beat ? SUBJECTS.find((item) => item.code === beat.subjectCode) ?? null : null;
    return {
      stem: question.stem,
      options: question.options,
      chosenIndex: typeof chosenIndex === 'number' ? chosenIndex : null,
      correctIndex: question.correctIndex,
      isCorrect: chosenIndex === question.correctIndex,
      explanation: question.explanation,
      subject: subject
        ? { code: subject.code, label: subject.label, colorHex: subject.colorHex }
        : null,
      beat: beat
        ? {
            studentLabel: beat.studentLabel,
            tIn: beat.tIn,
            tOut: beat.tOut,
            conceptCode: beat.conceptCode,
          }
        : null,
    };
  });

  const bySubject = SUBJECTS.map((subject) => {
    const rows = results.filter((row) => row.subject?.code === subject.code);
    if (!rows.length) return null;
    return {
      code: subject.code,
      label: subject.label,
      colorHex: subject.colorHex,
      correct: rows.filter((row) => row.isCorrect).length,
      total: rows.length,
    };
  }).filter(Boolean);

  return NextResponse.json({
    ordinal: checkpoint.ordinal,
    results,
    bySubject,
  });
}
