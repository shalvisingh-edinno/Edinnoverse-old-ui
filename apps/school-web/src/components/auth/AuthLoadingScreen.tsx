'use client';

/** Shared sign-in / bootstrap loading — same look as auth-web redirect page. */
export function AuthLoadingScreen({ message = 'Signing you in...' }: { message?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
        <p className="text-lg text-gray-600">{message}</p>
      </div>
    </div>
  );
}
