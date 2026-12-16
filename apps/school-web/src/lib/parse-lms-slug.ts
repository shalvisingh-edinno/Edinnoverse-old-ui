export type LmsParsedRoute =
  | { kind: 'not-found' }
  | { kind: 'my-space' }
  | { kind: 'video-library' }
  | { kind: 'ebook-library' }
  | { kind: 'assessment-library' }
  | { kind: 'project-library' }
  | { kind: 'blockycode' }
  | { kind: 'diy'; labRoute: string }
  | { kind: 'chapter'; chapterId: string }
  | { kind: 'video'; chapterId: string; topicId: string }
  | { kind: 'ebook'; chapterId: string; topicId: string }
  | { kind: 'quiz'; chapterId: string }
  | { kind: 'master-assessment' };

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** Map `/lms/*` catch-all segments to a single screen descriptor. */
export function parseLmsSlug(slug: string[] | undefined): LmsParsedRoute {
  if (!slug?.length) return { kind: 'not-found' };

  if (slug[0] === 'my-space' && slug.length === 1) {
    return { kind: 'my-space' };
  }

  if (slug[0] === 'videos' && slug.length === 1) {
    return { kind: 'video-library' };
  }

  if (slug[0] === 'ebooks' && slug.length === 1) {
    return { kind: 'ebook-library' };
  }

  if (slug[0] === 'assessments' && slug.length === 1) {
    return { kind: 'assessment-library' };
  }

  if (slug[0] === 'projects' && slug.length === 1) {
    return { kind: 'project-library' };
  }

  if (slug[0] === 'blockycode' && slug.length === 1) {
    return { kind: 'blockycode' };
  }

  if (slug[0] === 'master-assessment' && slug.length === 1) {
    return { kind: 'master-assessment' };
  }

  if (slug[0] === 'diy' && slug.length === 2) {
    return { kind: 'diy', labRoute: decode(slug[1]) };
  }

  if (slug[0] === 'chapter' && slug.length >= 2) {
    const chapterId = decode(slug[1]);

    if (slug.length === 2) {
      return { kind: 'chapter', chapterId };
    }

    if (slug.length === 3 && slug[2] === 'quiz') {
      return { kind: 'quiz', chapterId };
    }

    if (slug.length === 3 && slug[2] === 'assessment') {
      return { kind: 'quiz', chapterId };
    }

    if (slug.length === 4) {
      const topicId = decode(slug[3]);
      if (slug[2] === 'video') return { kind: 'video', chapterId, topicId };
      if (slug[2] === 'ebook') return { kind: 'ebook', chapterId, topicId };
    }
  }

  return { kind: 'not-found' };
}
