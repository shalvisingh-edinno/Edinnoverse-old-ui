export { ChatbotRoot } from './ChatbotRoot';
export { resolveChatbotTree } from './tree-resolver';
export { DUSTBIN_TREE, DUSTBIN_START_NODE } from './trees/dustbin-tree';

// Re-export shared chatbot utilities for convenience
export {
  ChatbotProvider,
  useChatbot,
  queryRag,
  postEdibotQuery,
  queryKeywordDefinition,
  getSessionId,
  setChatbotRagFetcher,
  setChatbotAuthTokenGetter,
  setChatbotActivityContextGetter,
  readChatbotActivityContext,
  PLATFORM_TREE,
  PLATFORM_START_NODE,
  isChatbotApiEnabled,
  CHATBOT_RAG_PATH,
  CHATBOT_QUERY_PATH,
} from '@edinnoverse/ui/chatbot';

export type {
  ChatMessage,
  ChatbotTree,
  ChatbotTreeConfig,
  RagQueryRequest,
  RagQueryResponse,
} from '@edinnoverse/ui/chatbot';
