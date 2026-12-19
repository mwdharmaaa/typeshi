import { useCallback, useRef, useState } from 'react';
import type { AgentCredentials, AgentMessage } from '@shared/types';
import { streamAgent } from '@/api/agent-stream';
import { errorMessage } from '@/lib/format';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  streaming: boolean;
  error: string | null;
};

export type AgentChat = {
  messages: ChatMessage[];
  busy: boolean;
  send: (prompt: string) => Promise<void>;
  stop: () => void;
  clear: () => void;
};

export function useAgentChat(
  credentials: AgentCredentials | null,
  activePath: string | null,
): AgentChat {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const updateMessage = useCallback(
    (id: string, update: (message: ChatMessage) => ChatMessage) => {
      setMessages((current) => current.map((m) => (m.id === id ? update(m) : m)));
    },
    [],
  );

  const send = useCallback(
    async (prompt: string): Promise<void> => {
      const trimmed = prompt.trim();
      if (!trimmed || controllerRef.current) return;

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: trimmed,
        streaming: false,
        error: null,
      };

      const assistantId = crypto.randomUUID();

      const history: AgentMessage[] = [
        ...messages
          .filter((message) => message.content.trim().length > 0)
          .map((message) => ({ role: message.role, content: message.content })),
        { role: 'user', content: trimmed },
      ];

      setMessages((current) => [
        ...current,
        userMessage,
        { id: assistantId, role: 'assistant', content: '', streaming: true, error: null },
      ]);
      setBusy(true);

      const controller = new AbortController();
      controllerRef.current = controller;

      try {
        await streamAgent(
          history,
          credentials,
          activePath,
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
    [activePath, credentials, messages, updateMessage],
  );

  const stop = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const clear = useCallback(() => {
    if (controllerRef.current) return;
    setMessages([]);
  }, []);

  return { messages, busy, send, stop, clear };
}
