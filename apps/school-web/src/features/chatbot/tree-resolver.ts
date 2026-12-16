import { PLATFORM_TREE, PLATFORM_START_NODE } from '@edinnoverse/ui/chatbot';
import { DUSTBIN_START_NODE, DUSTBIN_TREE } from './trees/dustbin-tree';
import type { ChatbotTreeConfig } from '@edinnoverse/ui/chatbot';

const ROUTE_TREE_MATCHERS: Array<{
  test: (pathname: string) => boolean;
  config: ChatbotTreeConfig;
}> = [
  {
    test: (pathname) => pathname.includes('/lms/diy/class7smartinfra'),
    config: {
      tree: DUSTBIN_TREE,
      startNode: DUSTBIN_START_NODE,
      subtitle: 'Automatic Dustbin lab',
    },
  },
];

export function resolveChatbotTree(pathname: string): ChatbotTreeConfig {
  const match = ROUTE_TREE_MATCHERS.find((entry) => entry.test(pathname));
  if (match) return match.config;

  return {
    tree: PLATFORM_TREE,
    startNode: PLATFORM_START_NODE,
    subtitle: 'Ask about Edinnoverse',
  };
}
