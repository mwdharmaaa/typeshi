import { useCallback, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { MAX_AGENT_ATTACHMENTS } from '@shared/attachments';
import type { AgentAttachment } from '@shared/attachments';
import { errorMessage } from '@/lib/format';
import { readAgentAttachment } from '../attachments';

export type AgentAttachmentState = {
  attachments: AgentAttachment[];
  inputRef: RefObject<HTMLInputElement | null>;
  addFiles: (files: FileList | File[]) => Promise<void>;
  removeAttachment: (index: number) => void;
  clear: () => void;
  openPicker: () => void;
};

export function useAgentAttachments(onError: (message: string) => void): AgentAttachmentState {
  const [attachments, setAttachments] = useState<AgentAttachment[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const addFiles = useCallback(
    async (files: FileList | File[]): Promise<void> => {
      const list = Array.from(files);
      if (list.length === 0) return;

      const room = MAX_AGENT_ATTACHMENTS - attachments.length;
      if (room <= 0) {
        onError(`At most ${MAX_AGENT_ATTACHMENTS} attachments are allowed`);
        return;
      }

      const next: AgentAttachment[] = [];
      for (const file of list.slice(0, room)) {
        try {
          next.push(await readAgentAttachment(file));
        } catch (error) {
          onError(errorMessage(error));
        }
      }

      if (list.length > room) {
        onError(`At most ${MAX_AGENT_ATTACHMENTS} attachments are allowed`);
      }

      if (next.length === 0) return;
      setAttachments((current) => [...current, ...next].slice(0, MAX_AGENT_ATTACHMENTS));
    },
    [attachments.length, onError],
  );

  const removeAttachment = useCallback((index: number) => {
    setAttachments((current) => current.filter((_, position) => position !== index));
  }, []);

  const clear = useCallback(() => setAttachments([]), []);
  const openPicker = useCallback(() => inputRef.current?.click(), []);

  return { attachments, inputRef, addFiles, removeAttachment, clear, openPicker };
}
