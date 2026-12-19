import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';

export type UpgradeHandler = (request: IncomingMessage, socket: Duplex, head: Buffer) => void;

export type UpgradeRoute = {
  pathname: string;
  handle: UpgradeHandler;
};

export function attachUpgradeRoutes(server: Server, routes: UpgradeRoute[]): () => void {
  const handlers = new Map(routes.map((route) => [route.pathname, route.handle]));

  const handleUpgrade: UpgradeHandler = (request, socket, head) => {
    let pathname: string;

    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
    } catch {
      socket.destroy();
      return;
    }

    const handler = handlers.get(pathname);

    if (!handler) {
      socket.destroy();
      return;
    }

    handler(request, socket, head);
  };

  server.on('upgrade', handleUpgrade);

  return () => {
    server.off('upgrade', handleUpgrade);
  };
}
