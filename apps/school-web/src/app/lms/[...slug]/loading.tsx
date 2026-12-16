'use client';

import { FullScreenLoader } from '@edinnoverse/ui';

/** Shown by Next.js while `/lms/[...slug]` is compiling / loading (esp. slow in local dev). */
export default function LmsSlugLoading() {
  return <FullScreenLoader open message="Edibot is getting things ready..." />;
}
