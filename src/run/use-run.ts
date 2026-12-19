import { useCallback, useEffect, useRef, useState } from 'react';
import { isHtmlPreviewPath } from '@shared/run';
import type { ProjectRunPlan, RunClientMessage, RunServerEvent } from '@shared/run';
import { openPreview, reloadPreview as bumpPreview } from './preview-state';
import type { PreviewState } from './preview-state';
import { applyRunEvent, EMPTY_RUN, errorRunState, startRunState } from './run-state';
import type { RunState } from './run-state';

export type RunApi = {
  state: RunState;
  preview: PreviewState | null;
  run: (path: string) => void;
  runProject: (plan: ProjectRunPlan) => void;
  stop: () => void;
  clear: () => void;
  reset: () => void;
  reloadPreview: () => void;
  closePreview: () => void;
};

function closeSocket(socket: WebSocket | null): void {
  if (!socket) return;
  socket.onmessage = null;
  socket.onerror = null;
  socket.onclose = null;
  socket.onopen = null;
  if (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN) {
    socket.close();
  }
}

export function useRun(onOpen: () => void): RunApi {
  const [state, setState] = useState<RunState>(EMPTY_RUN);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const runIdRef = useRef(0);

  const showPreview = useCallback((path: string) => {
    runIdRef.current += 1;
    closeSocket(socketRef.current);
    socketRef.current = null;
    setState(EMPTY_RUN);
    setPreview((current) => openPreview(current, path));
  }, []);

  const connect = useCallback(
    (query: string, path: string) => {
      const id = runIdRef.current + 1;
      runIdRef.current = id;
      closeSocket(socketRef.current);
      socketRef.current = null;

      setPreview(null);
      setState(startRunState(path));
      onOpen();

      const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
      const socket = new WebSocket(
        `${protocol}://${window.location.host}/ws/run?${query}`,
      );
      socketRef.current = socket;
      let finished = false;

      socket.onmessage = (event) => {
        if (runIdRef.current !== id) return;

        let message: RunServerEvent;

        try {
          message = JSON.parse(String(event.data)) as RunServerEvent;
        } catch {
          return;
        }

        if (message.type === 'preview') {
          finished = true;
          setState(EMPTY_RUN);
          setPreview((current) => openPreview(current, message.path));
          return;
        }

        if (message.type === 'exit' || message.type === 'error') finished = true;
        setState((current) => applyRunEvent(current, message));
      };

      socket.onerror = () => {
        if (runIdRef.current !== id || finished) return;
        finished = true;
        setState((current) => errorRunState(current, 'Could not reach the run server'));
      };

      socket.onclose = () => {
        if (runIdRef.current !== id || finished) return;
        finished = true;
        setState((current) =>
          errorRunState(current, 'Run connection closed before the process exited'),
        );
      };
    },
    [onOpen],
  );

  const run = useCallback(
    (path: string) => {
      if (isHtmlPreviewPath(path)) {
        showPreview(path);
        return;
      }
      connect(`path=${encodeURIComponent(path)}`, path);
    },
    [connect, showPreview],
  );

  const runProject = useCallback(
    (plan: ProjectRunPlan) => {
      if (plan.kind === 'preview') {
        showPreview(plan.path);
        return;
      }
      connect('project=1', plan.display);
    },
    [connect, showPreview],
  );

  const stop = useCallback(() => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return;
    const message: RunClientMessage = { type: 'stop' };
    socket.send(JSON.stringify(message));
  }, []);

  const clear = useCallback(() => {
    setState((current) =>
      current.status === 'running' ? { ...current, chunks: [] } : { ...EMPTY_RUN },
    );
  }, []);

  const reloadPreview = useCallback(() => {
    setPreview((current) => bumpPreview(current));
  }, []);

  const closePreview = useCallback(() => setPreview(null), []);

  const reset = useCallback(() => {
    runIdRef.current += 1;
    closeSocket(socketRef.current);
    socketRef.current = null;
    setState(EMPTY_RUN);
    setPreview(null);
  }, []);

  useEffect(
    () => () => {
      runIdRef.current += 1;
      closeSocket(socketRef.current);
      socketRef.current = null;
    },
    [],
  );

  return { state, preview, run, runProject, stop, clear, reset, reloadPreview, closePreview };
}
