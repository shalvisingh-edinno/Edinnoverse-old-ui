import { Suspense } from 'react';
import { HomePage } from '@/components/homepage/HomePage';

function HomeFallback() {
  return (
    <div
      className="flex min-h-screen items-center justify-center"
      style={{ background: '#E8F4FD', color: '#1A2B8C' }}
    >
      <div className="h-10 w-10 animate-pulse rounded-full bg-[#F5A623]/70" />
    </div>
  );
}

export default function AuthHomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomePage />
    </Suspense>
  );
}
