'use client';

import { EdiQuestIntroScreen, ThemeProvider } from '@edinnoverse/ui';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function EdiQuestIntroPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth(true);

  const handleSkip = () => {
    // User chose to skip the introduction - go directly to Dashboard
    router.push('/lms');
  };

  const handleStartQuest = () => {
    // Forward the retake flag so the quiz starts a fresh attempt.
    const isRetake = new URLSearchParams(window.location.search).get('retake') === '1';
    router.push(isRetake ? '/edi-quest/quiz?retake=1' : '/edi-quest/quiz');
  };

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-sky-50 via-cyan-50 to-orange-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-500 mx-auto mb-6"></div>
          <p className="text-xl font-semibold text-gray-700">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (!isAuthenticated) {
    return null;
  }

  return (
    <ThemeProvider>
      <EdiQuestIntroScreen 
        onSkip={handleSkip}
        onStartQuest={handleStartQuest}
      />
    </ThemeProvider>
  );
}
