'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, Minimize2, Send, X } from 'lucide-react';
import { loadChatbotHistoryMessages, queryRag, readChatbotActivityContext } from './api';
import { EDIBOT_FACE, isChatbotApiEnabled } from './config';
import { useChatbot } from './ChatbotContext';
import { ChatLauncher } from './ChatLauncher';
import { getCachedConversationSessionId } from './session';
import type { ChatMessage } from './types';
import { useChatbotDrag } from './useChatbotDrag';
import './chatbot.css';

function createMessageId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Suggestion chips keep icons in the UI; API query text must be plain. */
function stripIconsForQuery(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code === 0xfe0f || code === 0x200d) continue;
    if (code >= 0xd800 && code <= 0xdbff) {
      i += 1;
      continue;
    }
    if (code >= 0x2600 && code <= 0x27bf) continue;
    out += text.charAt(i);
  }
  return out.replace(/\s+/g, ' ').trim();
}

export function ChatWidget() {
  const { treeConfig, contextKey, launcherClassName } = useChatbot();
  const { tree, startNode, subtitle = 'Ask about Edinnoverse' } = treeConfig;

  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [nodeId, setNodeId] = useState(startNode);

  const scrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const startedForKey = useRef<string | null>(null);
  const historyLoadedForSession = useRef<string | null>(null);

  const { position, positionStyle, dragHandleProps, consumeDrag } = useChatbotDrag(
    rootRef,
    launcherClassName,
  );

  // Keep the saved launcher spot fixed. When the panel is open, only shift the
  // display so the chat window fits on screen (do not rewrite launcher coords).
  const floatingStyle = (() => {
    if (expanded || !positionStyle || !position) return expanded ? undefined : positionStyle;
    if (!open) return positionStyle;

    const panelWidth = Math.min(360, window.innerWidth - 48);
    const panelHeight = Math.min(540, window.innerHeight - 112);
    const x = Math.min(
      position.x,
      Math.max(12, window.innerWidth - panelWidth - 12),
    );
    const y = Math.min(
      Math.max(12, position.y + 58 - panelHeight),
      Math.max(12, window.innerHeight - panelHeight - 12),
    );
    return { left: x, top: y };
  })();

  const handleClose = () => {
    setOpen(false);
    setExpanded(false);
  };

  const resetConversation = useCallback(() => {
    const node = tree[startNode];
    if (!node) return;
    setNodeId(startNode);
    setMessages([{ id: createMessageId(), role: 'bot', text: node.bot }]);
  }, [tree, startNode]);

  useEffect(() => {
    if (startedForKey.current === contextKey) return;
    startedForKey.current = contextKey;
    historyLoadedForSession.current = null;
    resetConversation();
  }, [contextKey, resetConversation]);

  useEffect(() => {
    if (!open) return;

    if (!isChatbotApiEnabled()) {
      if (messages.length === 0) resetConversation();
      return;
    }

    const sessionId = getCachedConversationSessionId();
    if (!sessionId) {
      if (messages.length === 0) resetConversation();
      return;
    }

    if (historyLoadedForSession.current === sessionId) return;

    let cancelled = false;
    historyLoadedForSession.current = sessionId;
    setHistoryLoading(true);

    void (async () => {
      const history = await loadChatbotHistoryMessages();
      if (cancelled) return;
      if (history.length > 0) {
        setMessages(history);
      } else {
        resetConversation();
      }
      setHistoryLoading(false);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [open, resetConversation]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading, historyLoading]);

  const handleRag = async (question: string) => {
    setLoading(true);
    try {
      const activity = readChatbotActivityContext();
      const page =
        contextKey && contextKey !== 'override' ? contextKey : undefined;
      const context = activity
        ? [activity, page ? `Page: ${page}` : ''].filter(Boolean).join('\n\n')
        : page;
      const res = await queryRag(question, context);
      setMessages((m) => [
        ...m,
        {
          id: createMessageId(),
          role: 'bot',
          text: res.answer,
          sources: res.sources,
        },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: createMessageId(),
          role: 'bot',
          text: 'Sorry, I had trouble answering that. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleOption = async (label: string, next: string) => {
    setMessages((m) => [...m, { id: createMessageId(), role: 'user', text: label }]);

    const isBackToStart =
      (next === startNode || next === 'root' || next === 'dustbin_root') &&
      label.startsWith('⬅');

    if (isBackToStart) {
      resetConversation();
      return;
    }

    // Suggestions are real questions too. Their answer must come from the
    // chatbot backend, just like text submitted through the input box.
    // Keep icons in the chat bubble, but send plain text in the payload.
    await handleRag(stripIconsForQuery(label));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const q = input.trim();
    setInput('');
    setMessages((m) => [...m, { id: createMessageId(), role: 'user', text: q }]);
    await handleRag(q);
  };

  const currentOptions = tree[nodeId]?.options ?? tree[startNode]?.options ?? [];

  const handleLauncherOpen = () => {
    if (consumeDrag()) return;
    setOpen(true);
  };

  if (!positionStyle) return null;

  return (
    <div
      ref={rootRef}
      className={`edibot-floating-root${expanded ? ' edibot-floating-expanded' : ''}`}
      style={expanded ? undefined : floatingStyle}
    >
      {!open && (
        <ChatLauncher onOpen={handleLauncherOpen} dragHandleProps={dragHandleProps} />
      )}

      {open && (
        <>
          <button
            type="button"
            className={`edibot-panel-overlay${expanded ? ' edibot-panel-overlay-visible' : ''}`}
            aria-label="Close chat overlay"
            onClick={handleClose}
          />

          <div
            className={`edibot-panel edibot-panel-enter${expanded ? ' edibot-panel-expanded' : ''}`}
            role="dialog"
            aria-label="Edibot chat"
            aria-modal={expanded}
          >
            <header className="edibot-panel-header">
              <div className="edibot-panel-header-glow" aria-hidden />
              <div
                className={`edibot-panel-header-inner${expanded ? '' : ' edibot-drag-handle'}`}
                {...(expanded ? {} : dragHandleProps)}
              >
                <div className="edibot-panel-avatar-wrap">
                  <Image
                    src={EDIBOT_FACE}
                    alt=""
                    width={52}
                    height={52}
                    className="edibot-panel-avatar"
                    priority
                    draggable={false}
                  />
                  <span className="edibot-panel-online" title="Edibot is online" aria-hidden />
                </div>
                <div className="edibot-panel-title-block">
                  <div className="edibot-panel-title">Edibot</div>
                  <div className="edibot-panel-subtitle">{subtitle}</div>
                </div>
                <div className="edibot-panel-header-actions">
                  <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    className="edibot-panel-expand"
                    aria-label={expanded ? 'Exit expanded view' : 'Expand chat'}
                    aria-pressed={expanded}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    {expanded ? <Minimize2 size={18} /> : <ArrowUpRight size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="edibot-panel-close"
                    aria-label="Close chat"
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            </header>

            <div ref={scrollRef} className="edibot-scroll edibot-panel-messages">
              {historyLoading && messages.length === 0 && (
                <div className="edibot-msg-row edibot-msg-row-bot">
                  <div className="edibot-msg-avatar-slot" aria-hidden>
                    <Image
                      src={EDIBOT_FACE}
                      alt=""
                      width={30}
                      height={30}
                      className="edibot-msg-avatar"
                    />
                  </div>
                  <div className="edibot-bubble edibot-bubble-bot edibot-bubble-loading">
                    Loading chat history…
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`edibot-msg-row ${
                    msg.role === 'user' ? 'edibot-msg-row-user' : 'edibot-msg-row-bot'
                  }`}
                >
                  {msg.role === 'bot' && (
                    <div className="edibot-msg-avatar-slot" aria-hidden>
                      <Image
                        src={EDIBOT_FACE}
                        alt=""
                        width={30}
                        height={30}
                        className="edibot-msg-avatar"
                      />
                    </div>
                  )}
                  <div
                    className={`edibot-bubble ${
                      msg.role === 'user' ? 'edibot-bubble-user' : 'edibot-bubble-bot'
                    }`}
                  >
                    <div className="edibot-bubble-text">{msg.text}</div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="edibot-bubble-sources">
                        <span className="edibot-bubble-sources-label">Sources: </span>
                        {msg.sources.join(' · ')}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="edibot-msg-row edibot-msg-row-bot">
                  <div className="edibot-msg-avatar-slot" aria-hidden>
                    <Image
                      src={EDIBOT_FACE}
                      alt=""
                      width={30}
                      height={30}
                      className="edibot-msg-avatar"
                    />
                  </div>
                  <div className="edibot-bubble edibot-bubble-bot edibot-bubble-loading">
                    <span className="edibot-typing" aria-label="Edibot is typing">
                      <span className="edibot-typing-dot">•</span>
                      <span className="edibot-typing-dot">•</span>
                      <span className="edibot-typing-dot">•</span>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {currentOptions.length > 0 && (
              <div className="edibot-panel-options">
                {currentOptions.map((opt) => (
                  <button
                    key={`${opt.label}-${opt.next}`}
                    type="button"
                    onClick={() => handleOption(opt.label, opt.next)}
                    disabled={loading}
                    className="edibot-option-btn"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="edibot-panel-form">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question..."
                className="edibot-input"
                disabled={loading}
                aria-label="Chat message"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="edibot-send-btn"
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
