import { Socket } from 'node:net';
import { z } from 'zod';

let ports = new Set<number>();
export function allowOwnedPort(port: number): void {
  ports.add(z.int().min(1).max(65535).parse(port));
}
export function clearOwnedPorts(): void {
  ports.clear();
}
export function installEgressGuard(initial: readonly number[] = []): () => void {
  ports = new Set(initial.map((port) => z.int().min(1).max(65535).parse(port)));
  const connect = Socket.prototype.connect;
  Socket.prototype.connect = new Proxy(connect, {
    apply(target, self, args: unknown[]) {
      const values = Array.isArray(args[0]) ? args[0] : args;
      const first = values[0];
      let host: unknown, port: unknown;
      if (typeof first === 'object' && first !== null) {
        const result = z
          .object({ host: z.unknown().optional(), port: z.unknown().optional() })
          .passthrough()
          .parse(first);
        host = result.host;
        port = result.port;
      } else {
        port = first;
        host = values[1];
      }
      if (host !== '127.0.0.1' || !ports.has(Number(port)))
        throw new Error('Unexpected test network denied');
      return Reflect.apply(target, self, args);
    },
  });
  return () => {
    Socket.prototype.connect = connect;
    ports.clear();
  };
}
