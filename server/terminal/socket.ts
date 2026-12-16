import { existsSync } from 'node:fs';
import type { IncomingMessage, Server } from 'node:http';
import path from 'node:path';
import type { Duplex } from 'node:stream';
import { spawn } from 'node-pty';
import type { IPty } from 'node-pty';
import { WebSocket, WebSocketServer } from 'ws';
import { isSameOrigin } from '../http/origin.ts';

type ClientMessage =
  | { type: 'input'; data: string }
  | { type: 'resize'; cols: number; rows: number };

type ShellSpec = {
  file: string;
  args: string[];
  label: string;
};

function resolveShell(): ShellSpec {
  if (process.platform === 'win32') {
    const file = process.env.ComSpec?.trim() || 'powershell.exe';
    const label = path.basename(file).replace(/\.exe$/i, '');
    const args = /powershell|pwsh/i.test(file) ? ['-NoLogo'] : [];
    return { file, args, label };
  }

  const candidate = process.env.SHELL?.trim();
  const file = candidate && existsSync(candidate) ? candidate : '/bin/bash';
  return { file, args: ['-i'], label: path.basename(file) };
}

function collectEnv(): Record<string, string> {
  const env: Record<string, string> = {};

  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === 'string') env[key] = value;
  }

  return {
    ...env,
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    TERM_PROGRAM: 'typeshi',
  };
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function send(socket: WebSocket, payload: unknown): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

export function attachTerminal(
  server: Server,
  workingDirectory: string | (() => string),
): () => void {
  const resolveWorkingDirectory =
    typeof workingDirectory === 'function' ? workingDirectory : (): string => workingDirectory;
  const wss = new WebSocketServer({ noServer: true });
  const sessions = new Set<IPty>();
  const clients = new Set<WebSocket>();

  const handleUpgrade = (request: IncomingMessage, socket: Duplex, head: Buffer): void => {
    let url: URL;

    try {
      url = new URL(request.url ?? '/', 'http://localhost');
    } catch {
      socket.destroy();
      return;
    }

    if (url.pathname !== '/ws/terminal') {
      socket.destroy();
      return;
    }

    if (!isSameOrigin(request)) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(request, socket, head, (client) => {
      const cols = clamp(Number(url.searchParams.get('cols') ?? 100), 20, 400);
      const rows = clamp(Number(url.searchParams.get('rows') ?? 30), 10, 200);
      const shell = resolveShell();
      const pty = spawn(shell.file, shell.args, {
        name: 'xterm-256color',
        cwd: resolveWorkingDirectory(),
        cols,
        rows,
        env: collectEnv(),
      });

      sessions.add(pty);
      clients.add(client);

      pty.onData((data) => {
        send(client, { type: 'data', data });
      });

      pty.onExit(({ exitCode }) => {
        sessions.delete(pty);
        send(client, { type: 'exit', code: exitCode });
        client.close();
      });

      client.on('message', (raw) => {
        let message: ClientMessage;

        try {
          message = JSON.parse(raw.toString()) as ClientMessage;
        } catch {
          return;
        }

        if (message.type === 'input' && typeof message.data === 'string') {
          pty.write(message.data);
        }

        if (message.type === 'resize') {
          pty.resize(
            clamp(Number(message.cols), 20, 400),
            clamp(Number(message.rows), 10, 200),
          );
        }
      });

      client.on('close', () => {
        clients.delete(client);
        sessions.delete(pty);
        pty.kill();
      });

      send(client, { type: 'ready', shell: shell.label });
    });
  };

  server.on('upgrade', handleUpgrade);

  return () => {
    server.off('upgrade', handleUpgrade);

    for (const client of clients) {
      client.terminate();
    }

    for (const pty of sessions) {
      pty.kill();
    }

    clients.clear();
    sessions.clear();
    wss.close();
  };
}
