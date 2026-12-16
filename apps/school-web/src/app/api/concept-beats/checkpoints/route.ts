import { NextResponse } from 'next/server';
import { CHECKPOINTS } from '@/features/concept-beats/data/assessment.data';
import { BEATS, SUBJECTS } from '@/features/concept-beats/data/beats.data';
import { INTRUSION_SLUG } from '@/features/concept-beats/catalog';

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug');
  if (slug !== INTRUSION_SLUG) {
    return NextResponse.json({ checkpoints: [] });
  }

  const checkpoints = CHECKPOINTS.map((checkpoint) => {
    const subjectCodes = new Set<string>();
    for (const question of checkpoint.questions) {
      const code = BEATS.find((beat) => beat.conceptCode === question.beatCode)?.subjectCode;
      if (code) subjectCodes.add(code);
    }
    return {
      ordinal: checkpoint.ordinal,
      title: checkpoint.title,
      tAt: checkpoint.tAt,
      blurb: checkpoint.blurb,
      questionCount: checkpoint.questions.length,
      subjects: SUBJECTS.filter((subject) => subjectCodes.has(subject.code)).map((subject) => ({
        code: subject.code,
        label: subject.label,
        colorHex: subject.colorHex,
      })),
      questions: checkpoint.questions.map((question) => ({
        stem: question.stem,
        options: question.options,
      })),
    };
  });

  return NextResponse.json({ checkpoints });
}
