'use client';

import { useEffect } from 'react';
import {
  ChatbotRoot as SharedChatbotRoot,
  setChatbotActivityContextGetter,
  setChatbotAuthTokenGetter,
} from '@edinnoverse/ui/chatbot';
import { tokenManager } from '@/lib/auth';
import { getDiyActivityContextText } from './activityContext';
import { resolveChatbotTree } from './tree-resolver';

/**
 * School-web chatbot — route-aware trees + Bearer token for logged-in queries
 * so the gateway can upgrade an anonymous session to the real user.
 */
export function ChatbotRoot() {
  useEffect(() => {
    setChatbotAuthTokenGetter(() => tokenManager.getTokens().access_token || null);
    setChatbotActivityContextGetter(() => getDiyActivityContextText() || null);
    return () => {
      setChatbotAuthTokenGetter(null);
      setChatbotActivityContextGetter(null);
    };
  }, []);

  return (
    <SharedChatbotRoot
      resolveTree={resolveChatbotTree}
      launcherClassName="bottom-16 right-6"
    />
  );
}
