'use client';

import { useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FullScreenLoader, ThemeProvider } from '@edinnoverse/ui';
import { mapResumePathToLmsHref } from '@/lib/map-resume-path';

interface ChaptersAliasPageProps {
  params: { slug: string[] };
}

/** Backend resumePath contract: `/chapters/...` → school-web `/lms/...` routes. */
export default function ChaptersAliasPage({ params }: ChaptersAliasPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    let cancelled = false;
    const search = searchParams.toString();
    const rawPath = search ? `${pathname}?${search}` : pathname || `/chapters/${params.slug.join('/')}`;

    void mapResumePathToLmsHref(rawPath).then((href) => {
      if (!cancelled) router.replace(href);
    });

    return () => {
      cancelled = true;
    };
  }, [params.slug, pathname, router, searchParams]);

  return (
    <ThemeProvider>
      <FullScreenLoader open message="Opening activity…" />
    </ThemeProvider>
  );
}
