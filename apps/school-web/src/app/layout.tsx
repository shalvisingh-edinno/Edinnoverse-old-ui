import type { Metadata } from 'next';
// @ts-ignore: no type declarations for CSS side-effect import
import './globals.css';
import { cn } from '@/lib/utils';
import { ToastProvider } from '@edinnoverse/ui';
import { ActiveUsageTracker } from '@/components/usage/ActiveUsageTracker';
import { ChatbotRoot } from '@/features/chatbot';

export const metadata: Metadata = {
  title: 'Edinnoverse',
  description: 'STEM Learning Platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn('font-sans')}>
      <body className="font-sans">
        <ToastProvider>
          {children}
          <ActiveUsageTracker />
          <ChatbotRoot />
        </ToastProvider>
      </body>
    </html>
  );
}
