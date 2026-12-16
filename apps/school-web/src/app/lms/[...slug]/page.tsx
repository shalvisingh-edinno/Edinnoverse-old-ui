'use client';

import { LmsSlugScreen } from '@/components/LMS/LmsSlugScreen';

interface LmsCatchAllPageProps {
  params: { slug: string[] };
}

export default function LmsCatchAllPage({ params }: LmsCatchAllPageProps) {
  return <LmsSlugScreen slug={params.slug} />;
}
