import { useEffect, useRef, useState } from 'react';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';

export type TerminalStatus = 'connecting' | 'ready' | 'closed' | 'error';

type TerminalSocketMessage =
  | { type: 'data'; data: string }
  | { type: 'ready'; shell: string }
  | { type: 'exit'; code: number };

const THEME = {
  background: '#0a0a0a',
  foreground: '#d4d4d4',
  cursor: '#f5f5f5',
  cursorAccent: '#0a0a0a',
  selectionBackground: 'rgba(255, 255, 255, 0.16)',
  black: '#1a1a1a',
  red: '#f97066',
  green: '#a3a3a3',
  yellow: '#d4d4d4',
  blue: '#b0b0b0',
  magenta: '#a3a3a3',
  cyan: '#d4d4d4',
  white: '#e5e5e5',
  brightBlack: '#737373',
  brightRed: '#ff9b92',
  brightGreen: '#d4d4d4',
  brightYellow: '#e5e5e5',
  brightBlue: '#c4c4c4',
  brightMagenta: '#c4c4c4',
  brightCyan: '#e5e5e5',
  brightWhite: '#f5f5f5',
};

export function useTerminal(
  container: HTMLDivElement | null,
  visible: boolean,
): { status: TerminalStatus; clear: () => void; restart: () => void } {
  const [status, setStatus] = useState<TerminalStatus>('connecting');
  const [generation, setGeneration] = useState(0);
  const terminalRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);

  useEffect(() => {
    if (!container) return;

    const terminal = new Terminal({
      fontFamily:
        "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      fontSize: 12,
      lineHeight: 1.45,
      cursorBlink: true,
      cursorStyle: 'bar',
      theme: THEME,
      scrollback: 2000,
      convertEol: false,
    });
    const fit = new FitAddon();

    terminal.loadAddon(fit);
    terminal.open(container);
    terminalRef.current = terminal;
    fitRef.current = fit;
    setStatus('connecting');

    try {
      fit.fit();
    } catch {
      // Container has no measurable size yet, the observer will fit it later.
    }

    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(
      `${protocol}://${window.location.host}/ws/terminal?cols=${terminal.cols}&rows=${terminal.rows}`,
    );

    const send = (payload: unknown): void => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload));
    };

    const inputSubscription = terminal.onData((data) => send({ type: 'input', data }));
    const resizeSubscription = terminal.onResize(({ cols, rows }) => send({ type: 'resize', cols, rows }));

    socket.onopen = () => {
      setStatus('ready');
      try {
        fit.fit();
        send({ type: 'resize', cols: terminal.cols, rows: terminal.rows });
      } catch {
        // Keep the default size when the container is still hidden.
      }
    };

    socket.onmessage = (event) => {
      let message: TerminalSocketMessage;

      try {
        message = JSON.parse(String(event.data)) as TerminalSocketMessage;
      } catch {
        return;
      }

      if (message.type === 'data') {
        terminal.write(message.data);
      }

      if (message.type === 'exit') {
        terminal.write(`\r\n\x1b[38;5;245m[process exited with code ${message.code}]\x1b[0m\r\n`);
      }
    };

    socket.onerror = () => setStatus('error');

    socket.onclose = () => {
      setStatus((current) => (current === 'error' ? 'error' : 'closed'));
    };

    const observer = new ResizeObserver(() => {
      try {
        fit.fit();
      } catch {
        // Ignore transient zero-size measurements.
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      inputSubscription.dispose();
      resizeSubscription.dispose();
      socket.close();
      terminal.dispose();
      terminalRef.current = null;
      fitRef.current = null;
    };
  }, [container, generation]);

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      try {
        fitRef.current?.fit();
      } catch {
        // Container might be collapsing, the next resize will retry.
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return {
    status,
    clear: () => terminalRef.current?.clear(),
    restart: () => setGeneration((current) => current + 1),
  };
}
