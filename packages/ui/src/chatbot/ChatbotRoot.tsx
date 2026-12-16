'use client';

import dynamic from 'next/dynamic';
import { ChatbotProvider } from './ChatbotContext';
import type { ChatbotTreeResolver } from './types';

const ChatWidget = dynamic(() => import('./ChatWidget').then((m) => m.ChatWidget), {
  ssr: false,
});

export interface ChatbotRootProps {
  resolveTree?: ChatbotTreeResolver;
  /** Tailwind position utilities, e.g. `bottom-16 right-6` above LMS nav. */
  launcherClassName?: string;
}

export function ChatbotRoot({
  resolveTree,
  launcherClassName = 'bottom-6 right-6',
}: ChatbotRootProps) {
  return (
    <ChatbotProvider resolveTree={resolveTree} launcherClassName={launcherClassName}>
      <ChatWidget />
    </ChatbotProvider>
  );
}
