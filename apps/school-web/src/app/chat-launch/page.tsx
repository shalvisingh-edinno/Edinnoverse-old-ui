'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { parseChatLaunchParams, stashKeywordLaunch } from '@edinnoverse/ui/chatbot';
import { AuthLoadingScreen } from '@/components/auth/AuthLoadingScreen';

function ChatLaunchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const payload = parseChatLaunchParams(searchParams);
    if (payload) {
      stashKeywordLaunch(payload);
    }
    router.replace('/lms');
  }, [router, searchParams]);

  return <AuthLoadingScreen message="Opening EdiBot..." />;
}

export default function ChatLaunchPage() {
  return (
    <Suspense fallback={<AuthLoadingScreen message="Opening EdiBot..." />}>
      <ChatLaunchContent />
    </Suspense>
  );
}
