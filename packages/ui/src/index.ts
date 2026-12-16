// Shared UI components - shadcn/ui wrapped for @edinnoverse/ui
// Used by school-web and admin-web

// Utils
export { cn } from "./lib/utils";
export { getApiErrorMessage, showApiErrorToast } from "./lib/api-error";

// UI Components
export { Button } from "./components/ui/button";
export type { ButtonProps, ButtonSize, ButtonVariant } from "./components/ui/button";

export { Badge } from "./components/ui/badge";
export type { BadgeProps, BadgeVariant } from "./components/ui/badge";

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "./components/ui/card";

export { Input } from "./components/ui/input";
export type { InputProps } from "./components/ui/input";
export { FullScreenLoader } from "./components/ui/full-screen-loader";
export type { FullScreenLoaderProps } from "./components/ui/full-screen-loader";

export {
  PhoneNumberInput,
  isValidE164Phone,
  getMobilePhoneError,
  clampNationalPhoneDigits,
  parsePhoneInputValue,
  toE164Phone,
} from "./components/ui/phone-number-input";
export type { PhoneNumberInputProps } from "./components/ui/phone-number-input";

export {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./components/ui/dialog";

export { Skeleton } from "./components/ui/skeleton";
export type { SkeletonProps } from "./components/ui/skeleton";

// Toast Notifications
export { ToastProvider, useToast, toast } from "./components/ui/toast";
export type { Toast, ToastType } from "./components/ui/toast";

// Layout Components
export { AppShell } from "./components/layout/AppShell";
export { Breadcrumb } from "./components/layout/Breadcrumb";
export type { BreadcrumbItem } from "./components/layout/Breadcrumb";
export { Col, Grid } from "./components/layout/Grid";
export { PageContainer } from "./components/layout/PageContainer";
export { Sidebar } from "./components/layout/Sidebar";
export type { UserRole } from "./components/layout/Sidebar";
export { TopNav } from "./components/layout/TopNav";

// Auth Pages
export { default as ForgotPasswordPage } from "./components/auth/forgot-password/forgotPassword";

// Shared Login Screen (animated, with theme support)
export { LoginScreen } from "./components/auth/login-screen/LoginScreen";
export type { DomainSelectorOption, LoginScreenProps } from "./components/auth/login-screen/LoginScreen";


// Shared Register Screen (animated, role-aware, 4-step)
export { RegisterScreen } from "./components/auth/register-screen/RegisterScreen";
export type { RegisterScreenProps, ClassCodeLookupResult } from "./components/auth/register-screen/RegisterScreen";

// OTP Verification Screen (animated, with theme support)
export { default as OtpVerificationScreen } from "./components/auth/otp-verification/OtpVerificationScreen";

// Confirm Password Screen (animated, with theme support)
export { default as ConfirmPasswordScreen } from "./components/auth/confirm-password/ConfirmPasswordScreen";

// Edi-Quest Introduction Screen (post-registration domain exploration)
export { default as EdiQuestIntroScreen } from "./components/auth/edi-quest-intro/EdiQuestIntroScreen";
export type { EdiQuestIntroScreenProps } from "./components/auth/edi-quest-intro/EdiQuestIntroScreen";

// Edi-Quest Quiz Screen (RIASEC interest assessment)
export { default as EdiQuestQuizScreen } from "./components/auth/edi-quest-quiz/EdiQuestQuizScreen";
export type { EdiQuestQuizScreenProps, EdiQuestQuestion } from "./components/auth/edi-quest-quiz/EdiQuestQuizScreen";

// Theme
export { ThemeProvider, useTheme } from "./components/theme/ThemeProvider";

// Edibot chatbot
export {
  ChatbotRoot,
  ChatbotProvider,
  ChatWidget,
  useChatbot,
  queryRag,
  postEdibotQuery,
  queryKeywordDefinition,
  parseChatLaunchParams,
  stashKeywordLaunch,
  getSessionId,
  setChatbotRagFetcher,
  setChatbotAuthTokenGetter,
  setChatbotActivityContextGetter,
  readChatbotActivityContext,
  fetchChatbotSessionMessages,
  loadChatbotHistoryMessages,
  historyTurnsToChatMessages,
  getCachedConversationSessionId,
  setConversationSessionId,
  getStoredChatbotUserId,
  setStoredChatbotUserId,
  adoptChatbotSessionFromAuth,
  clearConversationSessionId,
  PLATFORM_TREE,
  PLATFORM_START_NODE,
  DEFAULT_TREE_CONFIG,
  resolvePlatformTree,
  isChatbotApiEnabled,
  CHATBOT_RAG_PATH,
  CHATBOT_QUERY_PATH,
  CHATBOT_USER_ID_PATH,
  CHATBOT_SESSION_PATH,
  chatbotSessionMessagesPath,
  EDIBOT_ICON,
  EDIBOT_FACE,
  EDIBOT_LAUNCHER_IMAGE,
} from "./chatbot";
export type {
  ChatbotRootProps,
  ChatMessage,
  ChatHistoryTurn,
  ChatHistoryData,
  ChatbotTree,
  ChatbotTreeConfig,
  ChatbotTreeResolver,
  EdibotQueryInput,
  EdibotSuggestion,
  KeywordLaunchPayload,
  RagFetcher,
  RagQueryRequest,
  RagQueryResponse,
  TreeNode,
  TreeOption,
} from "./chatbot";
