export interface TreeOption {
  label: string;
  next: string;
}

export interface TreeNode {
  bot: string;
  options: TreeOption[];
}

export type ChatbotTree = Record<string, TreeNode>;

export interface EdibotSuggestion {
  type?: string;
  label: string;
  query: string;
}

export interface ChatMessage {
  id: string;
  role: 'bot' | 'user';
  text: string;
  sources?: string[];
  suggestions?: EdibotSuggestion[];
}

export interface RagQueryRequest {
  question: string;
  sessionId: string;
  context?: string;
  /** Logged-in access token (school-web). When set, omit userId on the gateway body. */
  accessToken?: string | null;
  /** Anonymous user id from GET /user-id. */
  userId?: string | null;
}

export interface RagQueryResponse {
  answer: string;
  sources?: string[];
  sessionId?: string;
  suggestions?: EdibotSuggestion[];
}

/** Single POST /edibot/query body. Keyword first-hits omit session_id. */
export interface EdibotQueryInput {
  query: string;
  keyword?: string;
  grade?: string;
  chapterNumber?: number;
  context?: string;
  /**
   * When false, omit session_id (PDF keyword first message).
   * Defaults to true for typed follow-ups.
   */
  includeSessionId?: boolean;
}

/** One turn from GET /session/{id}/messages. */
export interface ChatHistoryTurn {
  id: string;
  question: string;
  answer: string | null;
  created_at: string;
}

export interface ChatHistoryData {
  session_id: string;
  user_id: string;
  is_loggedin_user: boolean;
  messages: ChatHistoryTurn[];
}

export interface ChatbotTreeConfig {
  tree: ChatbotTree;
  startNode: string;
  subtitle?: string;
}

export type ChatbotTreeResolver = (pathname: string) => ChatbotTreeConfig;

export type RagFetcher = (request: RagQueryRequest) => Promise<RagQueryResponse>;
