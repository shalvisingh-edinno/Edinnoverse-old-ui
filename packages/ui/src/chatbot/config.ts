import edibotIcon from '../assets/chatbot/edibot-icon.png';
import edibotFace from '../assets/chatbot/edibot-face.png';
import chatbotImage from '../assets/chatbot/chatbot image.png';
import edibotLauncherImage from '../assets/chatbot/chatbot-launcher.png';

/** Enabled unless explicitly set to `false` — backend gateway is wired. */
export function isChatbotApiEnabled(): boolean {
  return process.env.NEXT_PUBLIC_CHATBOT_API_ENABLED !== 'false';
}

/** API Gateway paths (resolved via `getApiGatewayUrl`). */
export const CHATBOT_USER_ID_PATH = '/user-id';
export const CHATBOT_SESSION_PATH = '/session';
export const CHATBOT_QUERY_PATH = '/edibot/query';

/** GET /session/{sessionId}/messages */
export function chatbotSessionMessagesPath(sessionId: string): string {
  return `/session/${encodeURIComponent(sessionId)}/messages`;
}

/** @deprecated Prefer CHATBOT_QUERY_PATH — kept for older imports. */
export const CHATBOT_RAG_PATH = CHATBOT_QUERY_PATH;

/** Full robot icon (legacy). */
export const EDIBOT_ICON = edibotIcon;

/** Face-only avatar derived from `chatbot image.png` — transparent background. */
export const EDIBOT_FACE = edibotFace;

/** Original launcher art (`chatbot image.png`). */
export const CHATBOT_IMAGE = chatbotImage;

/** Floating launcher button art (full mascot). */
export const EDIBOT_LAUNCHER_IMAGE = edibotLauncherImage;
