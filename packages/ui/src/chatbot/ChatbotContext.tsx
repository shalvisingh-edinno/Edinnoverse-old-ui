'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { resolvePlatformTree } from './tree';
import type { ChatbotTreeConfig, ChatbotTreeResolver } from './types';

interface ChatbotContextValue {
  treeConfig: ChatbotTreeConfig;
  contextKey: string;
  launcherClassName: string;
  setTreeOverride: (config: ChatbotTreeConfig | null) => void;
}

const ChatbotContext = createContext<ChatbotContextValue | null>(null);

interface ChatbotProviderProps {
  children: ReactNode;
  resolveTree?: ChatbotTreeResolver;
  launcherClassName?: string;
}

export function ChatbotProvider({
  children,
  resolveTree = resolvePlatformTree,
  launcherClassName = 'bottom-6 right-6',
}: ChatbotProviderProps) {
  const pathname = usePathname();
  const [override, setOverride] = useState<ChatbotTreeConfig | null>(null);

  const routeConfig = useMemo(() => resolveTree(pathname), [pathname, resolveTree]);
  const treeConfig = override ?? routeConfig;
  const contextKey = override ? 'override' : pathname;

  const setTreeOverride = useCallback((config: ChatbotTreeConfig | null) => {
    setOverride(config);
  }, []);

  const value = useMemo(
    () => ({ treeConfig, contextKey, launcherClassName, setTreeOverride }),
    [treeConfig, contextKey, launcherClassName, setTreeOverride],
  );

  return <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>;
}

export function useChatbot() {
  const ctx = useContext(ChatbotContext);
  if (!ctx) {
    throw new Error('useChatbot must be used within ChatbotProvider');
  }
  return ctx;
}
