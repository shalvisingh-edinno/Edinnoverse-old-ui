'use client';

import { RegisterScreen, ThemeProvider, ToastProvider } from '@edinnoverse/ui';
import { useRouter } from 'next/navigation';

export default function AdminRegisterPage() {
  const router = useRouter();
  return (
    <ThemeProvider>
      <ToastProvider>
        <RegisterScreen
          onSuccess={() => router.push('/school-admin')}
          onLogin={() => router.push('/login')}
        />
      </ToastProvider>
    </ThemeProvider>
  );
}
