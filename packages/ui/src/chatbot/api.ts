import { getApiGatewayUrl } from '@edinnoverse/config';
import {
  CHATBOT_QUERY_PATH,
  CHATBOT_SESSION_PATH,
  CHATBOT_USER_ID_PATH,
  chatbotSessionMessagesPath,
  isChatbotApiEnabled,
} from './config';
import { getMockRagResponse } from './mock-responses';
import {
  getCachedConversationSessionId,
  getSessionId,
  getStoredChatbotUserId,
  setConversationSessionId,
  setStoredChatbotUserId,
  withSessionFetchLock,
} from './session';
import type { KeywordLaunchPayload } from './keyword-launch';
import type {
  ChatHistoryData,
  ChatHistoryTurn,
  ChatMessage,
  EdibotQueryInput,
  EdibotSuggestion,
  RagFetcher,
  RagQueryRequest,
  RagQueryResponse,
} from './types';

export { getSessionId };

type AuthTokenGetter = () => string | null | Promise<string | null>;

let ragFetcherOverride: RagFetcher | null = null;
let authTokenGetter: AuthTokenGetter | null = null;
let activityContextGetter: (() => string | null) | null = null;

/** Apps can plug in authenticated fetch (school-web) or keep the default public fetch (auth-web). */
export function setChatbotRagFetcher(fetcher: RagFetcher | null): void {
  ragFetcherOverride = fetcher;
}

/** Provide the current access token when the user is logged in (school-web). */
export function setChatbotAuthTokenGetter(getter: AuthTokenGetter | null): void {
  authTokenGetter = getter;
}

/** School-web registers the current DIY activity snapshot. Other apps leave this unset. */
export function setChatbotActivityContextGetter(getter: (() => string | null) | null): void {
  activityContextGetter = getter;
}

export function readChatbotActivityContext(): string | null {
  if (!activityContextGetter) return null;
  try {
    const text = activityContextGetter();
    return text?.trim() || null;
  } catch {
    return null;
  }
}

async function resolveAccessToken(): Promise<string | null> {
  if (!authTokenGetter) return null;
  try {
    const token = await authTokenGetter();
    return token?.trim() || null;
  } catch {
    return null;
  }
}

interface GatewayEnvelope<T> {
  success?: boolean;
  status?: number;
  message?: string;
  data?: T;
}

async function parseGatewayJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as GatewayEnvelope<T> & T;
  if (!response.ok) {
    const message =
      (payload as GatewayEnvelope<T>).message || `Request failed: ${response.status}`;
    throw new Error(message);
  }
  if (payload && typeof payload === 'object' && 'data' in payload && payload.data != null) {
    return payload.data;
  }
  return payload as T;
}

function authHeaders(accessToken: string | null): HeadersInit {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  return headers;
}

/** GET /api-gateway/user-id — once per visitor; reuse from localStorage when possible. */
export async function fetchChatbotUserId(accessToken?: string | null): Promise<string> {
  const cached = getStoredChatbotUserId();
  // Reuse cached anon id when still anonymous. When logged in, refresh so backend can upgrade.
  if (cached && !accessToken) return cached;

  const response = await fetch(getApiGatewayUrl(CHATBOT_USER_ID_PATH), {
    method: 'GET',
    headers: authHeaders(accessToken ?? null),
  });
  const data = await parseGatewayJson<{ user_id: string; is_loggedin_user?: boolean }>(response);
  if (!data?.user_id) throw new Error('Failed to get chatbot user id.');
  setStoredChatbotUserId(data.user_id);
  return data.user_id;
}

/** GET /api-gateway/session — call only right before the first question. */
export async function fetchChatbotSessionId(): Promise<string> {
  return withSessionFetchLock(async () => {
    const response = await fetch(getApiGatewayUrl(CHATBOT_SESSION_PATH), { method: 'GET' });
    const data = await parseGatewayJson<{ session_id: string }>(response);
    if (!data?.session_id) throw new Error('Failed to create chatbot session.');
    return data.session_id;
  });
}

/**
 * Ensure a conversation session exists. Does nothing expensive if one is already cached.
 * Intentionally NOT called when the widget merely opens.
 */
export async function ensureChatbotSession(): Promise<string> {
  const cached = getCachedConversationSessionId();
  if (cached) return cached;
  return fetchChatbotSessionId();
}

/**
 * GET /api-gateway/session/{session_id}/messages — restore prior Q&A for this session.
 */
export async function fetchChatbotSessionMessages(
  sessionId?: string | null,
): Promise<ChatHistoryData | null> {
  const id = sessionId?.trim() || getCachedConversationSessionId();
  if (!id || !isChatbotApiEnabled()) return null;

  const accessToken = await resolveAccessToken();
  const response = await fetch(getApiGatewayUrl(chatbotSessionMessagesPath(id)), {
    method: 'GET',
    headers: authHeaders(accessToken),
  });

  return parseGatewayJson<ChatHistoryData>(response);
}

/** Flatten history turns into chat bubbles (question → user, answer → bot). */
export function historyTurnsToChatMessages(turns: ChatHistoryTurn[]): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const turn of turns) {
    const question = turn.question?.trim();
    if (question) {
      out.push({
        id: `${turn.id}-q`,
        role: 'user',
        text: question,
      });
    }
    const answer = turn.answer?.trim();
    if (answer) {
      out.push({
        id: `${turn.id}-a`,
        role: 'bot',
        text: answer,
      });
    }
  }
  return out;
}

/**
 * Load prior messages for the cached session (if any).
 * Returns [] when there is no session or no history — caller keeps the default greeting.
 */
export async function loadChatbotHistoryMessages(): Promise<ChatMessage[]> {
  try {
    const data = await fetchChatbotSessionMessages();
    if (!data?.messages?.length) return [];
    return historyTurnsToChatMessages(data.messages);
  } catch {
    return [];
  }
}

function parseSuggestions(raw: unknown): EdibotSuggestion[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items: EdibotSuggestion[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as { type?: unknown; label?: unknown; query?: unknown };
    const query = typeof obj.query === 'string' ? obj.query.trim() : '';
    const label =
      typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : query;
    if (!query || !label) continue;
    items.push({
      query,
      label,
      type: typeof obj.type === 'string' ? obj.type : undefined,
    });
  }
  return items.length > 0 ? items : undefined;
}

function mapQueryResponse(
  data: {
    answer?: string;
    sources?: Array<string | { title?: string }>;
    session_id?: string;
    suggestions?: unknown;
  },
  fallbackSessionId?: string,
): RagQueryResponse {
  if (data.session_id) {
    setConversationSessionId(data.session_id);
  }

  const sources = data.sources
    ?.map((s) => (typeof s === 'string' ? s : s?.title?.trim() || ''))
    .filter(Boolean);

  return {
    answer: data.answer ?? '',
    sources: sources?.length ? sources : undefined,
    sessionId: data.session_id ?? fallbackSessionId,
    suggestions: parseSuggestions(data.suggestions),
  };
}

/**
 * Single POST to `/api-gateway/edibot/query`.
 * Keyword first-hits pass `includeSessionId: false` so session_id is omitted.
 */
export async function postEdibotQuery(input: EdibotQueryInput): Promise<RagQueryResponse> {
  const query = input.query.trim();
  if (!query) {
    throw new Error('Query is required.');
  }

  if (!isChatbotApiEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, 450));
    return getMockRagResponse(query);
  }

  const accessToken = await resolveAccessToken();
  const includeSessionId = input.includeSessionId !== false;

  let userId: string | null = null;
  if (!accessToken) {
    userId = await fetchChatbotUserId(null);
  } else {
    try {
      await fetchChatbotUserId(accessToken);
    } catch {
      // Token on the query is enough for logged-in users.
    }
  }

  let sessionId: string | undefined;
  if (includeSessionId) {
    sessionId = await ensureChatbotSession();
  }

  if (ragFetcherOverride && includeSessionId && !input.keyword) {
    const request: RagQueryRequest = {
      question: query,
      sessionId: sessionId ?? '',
      context: input.context,
      accessToken,
      userId,
    };
    return ragFetcherOverride(request);
  }

  const body: Record<string, unknown> = { query };
  if (includeSessionId && sessionId) {
    body.session_id = sessionId;
  }
  if (input.keyword) {
    body.keyword = input.keyword;
  }
  if (input.grade) {
    body.grade = String(input.grade);
  }
  if (typeof input.chapterNumber === 'number' && Number.isFinite(input.chapterNumber)) {
    body.chapter_number = input.chapterNumber;
  }
  if (input.context?.trim()) {
    body.context = input.context.trim();
  }
  // Anonymous only — logged-in callers rely on the Bearer token.
  if (!accessToken && userId) {
    body.user_id = userId;
  }

  const response = await fetch(getApiGatewayUrl(CHATBOT_QUERY_PATH), {
    method: 'POST',
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });

  const data = await parseGatewayJson<{
    answer: string;
    sources?: Array<string | { title?: string }>;
    session_id?: string;
    suggestions?: unknown;
  }>(response);

  return mapQueryResponse(data, sessionId);
}

/**
 * Query Edibot via the API gateway.
 *
 * Flow: ensure session (and anonymous user_id if needed) → POST /edibot/query.
 * Opening the chat UI must not call this — only real questions / free-form RAG paths.
 */
export async function queryRag(
  question: string,
  sessionIdOrContext?: string,
  maybeContext?: string,
): Promise<RagQueryResponse> {
  // Back-compat: older callers passed (question, sessionId, context).
  const context =
    maybeContext ??
    (sessionIdOrContext && !looksLikeUuid(sessionIdOrContext) ? sessionIdOrContext : undefined);

  return postEdibotQuery({
    query: question,
    context,
    includeSessionId: true,
  });
}

/** First message after a Heyzine keyword click — no session_id. */
export async function queryKeywordDefinition(
  payload: KeywordLaunchPayload,
): Promise<RagQueryResponse> {
  return postEdibotQuery({
    query: payload.query,
    keyword: payload.keyword,
    grade: payload.grade,
    chapterNumber: payload.chapterNumber,
    includeSessionId: false,
  });
}

function looksLikeUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
