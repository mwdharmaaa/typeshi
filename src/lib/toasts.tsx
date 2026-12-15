import { useCallback, useState } from 'react';
import type { ReactElement } from 'react';

export type Toast = {
  id: string;
  message: string;
  tone: 'ink' | 'danger';
};

export type ToastApi = {
  toasts: Toast[];
  notify: (message: string) => void;
  notifyError: (message: string) => void;
};

const TTL_MS = 2800;
const MAX_VISIBLE = 3;

export function useToasts(): ToastApi {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tone: Toast['tone']) => {
    const id = crypto.randomUUID();
    setToasts((current) => [...current, { id, message, tone }].slice(-MAX_VISIBLE));
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, TTL_MS);
  }, []);

  const notify = useCallback((message: string) => push(message, 'ink'), [push]);
  const notifyError = useCallback((message: string) => push(message, 'danger'), [push]);

  return { toasts, notify, notifyError };
}

export function ToastStack({ toasts }: { toasts: Toast[] }): ReactElement | null {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`rounded-lg px-3 py-2 text-[12px] font-medium shadow-[0_8px_24px_rgba(0,0,0,0.55)] ${
            toast.tone === 'danger' ? 'bg-danger text-[#1d0d0b]' : 'bg-ink text-canvas'
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
