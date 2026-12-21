import { useCallback, useRef, useState } from 'react';
import type { AgentAttachment } from '@shared/attachments';
import type { AgentChatMode, AgentCredentials, AgentMessage } from '@shared/types';
import { streamAgent } from '@/api/agent-stream';
import { errorMessage } from '@/lib/format';

const CHAT_MODE_STORAGE_KEY = 'typeshi:agent-chat-mode:v1';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streaming: boolean;
  error: string | null;
  chatMode?: AgentChatMode;
  attachments?: AgentAttachment[];
};

export type AgentChat = {
  messages: ChatMessage[];
  busy: boolean;
  chatMode: AgentChatMode;
  setChatMode: (mode: AgentChatMode) => void;
  send: (prompt: string, attachments?: AgentAttachment[]) => Promise<void>;
  editAndResend: (id: string, content: string) => Promise<void>;
  retry: () => Promise<void>;
  stop: () => void;
  clear: () => void;
};

function readChatMode(): AgentChatMode {
  try {
    return window.localStorage.getItem(CHAT_MODE_STORAGE_KEY) === 'discuss' ? 'discuss' : 'code';
  } catch {
    return 'code';
  }
}

function persistChatMode(mode: AgentChatMode): void {
  try {
    window.localStorage.setItem(CHAT_MODE_STORAGE_KEY, mode);
  } catch {
    // The composer still switches in memory when local storage is unavailable.
  }
}

function toHistory(messages: ChatMessage[]): AgentMessage[] {
  return messages
    .filter((message) => message.content.trim().length > 0)
    .map((message) => ({ role: message.role, content: message.content }));
}

export function useAgentChat(
  credentials: AgentCredentials | null,
  activePath: string | null,
): AgentChat {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [chatMode, setChatModeState] = useState<AgentChatMode>(readChatMode);
  const controllerRef = useRef<AbortController | null>(null);

  const setChatMode = useCallback((mode: AgentChatMode) => {
    if (controllerRef.current) return;
    setChatModeState(mode);
    persistChatMode(mode);
  }, []);

  const updateMessage = useCallback(
    (id: string, update: (message: ChatMessage) => ChatMessage) => {
      setMessages((current) => current.map((m) => (m.id === id ? update(m) : m)));
    },
    [],
  );

  const runCompletion = useCallback(
    async (
      history: AgentMessage[],
      attachments: AgentAttachment[],
      mode: AgentChatMode,
      assistantId: string,
      controller: AbortController,
    ): Promise<void> => {
      try {
        await streamAgent(
          history,
          credentials,
          activePath,
          attachments,
          mode,
          (event) => {
            if (event.type === 'delta') {
              updateMessage(assistantId, (message) => ({
                ...message,
                content: message.content + event.text,
              }));
            }

            if (event.type === 'error') {
              updateMessage(assistantId, (message) => ({
                ...message,
                error: event.message,
                streaming: false,
              }));
            }

            if (event.type === 'done') {
              updateMessage(assistantId, (message) => ({ ...message, streaming: false }));
            }
          },
          controller.signal,
        );
      } catch (error) {
        if (!controller.signal.aborted) {
          updateMessage(assistantId, (message) => ({
            ...message,
            error: errorMessage(error),
            streaming: false,
          }));
        }
      } finally {
        updateMessage(assistantId, (message) =>
          message.streaming ? { ...message, streaming: false } : message,
        );
        controllerRef.current = null;
        setBusy(false);
      }
    },
    [activePath, credentials, updateMessage],
  );

  const send = useCallback(
    async (prompt: string, attachments: AgentAttachment[] = []): Promise<void> => {
      const trimmed = prompt.trim();
      if ((!trimmed && attachments.length === 0) || controllerRef.current) return;

      const promptText = trimmed || 'Please review the attached files.';
      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: promptText,
        streaming: false,
        error: null,
        chatMode,
        attachments,
      };
      const assistantId = crypto.randomUUID();
      const history: AgentMessage[] = [
        ...toHistory(messages),
        { role: 'user', content: promptText },
      ];

      setMessages((current) => [
        ...current,
        userMessage,
        { id: assistantId, role: 'assistant', content: '', streaming: true, error: null },
      ]);
      setBusy(true);

      const controller = new AbortController();
      controllerRef.current = controller;
      await runCompletion(history, attachments, chatMode, assistantId, controller);
    },
    [chatMode, messages, runCompletion],
  );

  const editAndResend = useCallback(
    async (id: string, content: string): Promise<void> => {
      const trimmed = content.trim();
      if (!trimmed || controllerRef.current) return;

      const index = messages.findIndex((message) => message.id === id && message.role === 'user');
      if (index === -1) return;

      const target = messages[index];
      const attachments = target.attachments ?? [];
      const mode = target.chatMode ?? 'code';
      const base = messages.slice(0, index);
      const edited: ChatMessage = {
        ...target,
        content: trimmed,
        attachments,
        chatMode: mode,
        error: null,
      };
      const assistantId = crypto.randomUUID();
      const history: AgentMessage[] = [...toHistory(base), { role: 'user', content: trimmed }];

      setMessages([
        ...base,
        edited,
        { id: assistantId, role: 'assistant', content: '', streaming: true, error: null },
      ]);
      setBusy(true);

      const controller = new AbortController();
      controllerRef.current = controller;
      await runCompletion(history, attachments, mode, assistantId, controller);
    },
    [messages, runCompletion],
  );

  const retry = useCallback(async (): Promise<void> => {
    if (controllerRef.current) return;

    const last = messages.at(-1);
    if (!last || last.role !== 'assistant') return;

    let userIndex = -1;
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      if (messages[index].role === 'user') {
        userIndex = index;
        break;
      }
    }
    if (userIndex === -1) return;

    const userMessage = messages[userIndex];
    const base = messages.slice(0, userIndex + 1);
    const attachments = userMessage.attachments ?? [];
    const mode = userMessage.chatMode ?? 'code';
    const assistantId = crypto.randomUUID();
    const history: AgentMessage[] = [
      ...toHistory(base.slice(0, userIndex)),
      { role: 'user', content: userMessage.content },
    ];

    setMessages([
      ...base,
      { id: assistantId, role: 'assistant', content: '', streaming: true, error: null },
    ]);
    setBusy(true);

    const controller = new AbortController();
    controllerRef.current = controller;
    await runCompletion(history, attachments, mode, assistantId, controller);
  }, [messages, runCompletion]);

  const stop = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    if (controllerRef.current) return;
    setMessages([]);
  }, []);

  return { messages, busy, chatMode, setChatMode, send, editAndResend, retry, stop, clear };
}
