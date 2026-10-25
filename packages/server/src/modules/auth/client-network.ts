import { isIP } from 'node:net';

export class ClientAddressError extends Error {
  constructor() {
    super('Client address unavailable');
  }
}
interface Address {
  identity: string;
  network: string;
}
function address(input: unknown): Address {
  if (typeof input !== 'string' || input.length > 64 || input.includes('%'))
    throw new ClientAddressError();
  const version = isIP(input);
  if (version === 4) return { identity: 'v4:' + input, network: 'v4:' + input + '/32' };
  if (version !== 6) throw new ClientAddressError();
  let expanded = input.toLowerCase();
  if (expanded.includes('.')) {
    const boundary = expanded.lastIndexOf(':'),
      tail = expanded.slice(boundary + 1);
    if (isIP(tail) !== 4) throw new ClientAddressError();
    const octets = tail.split('.').map(Number),
      first = octets[0],
      second = octets[1],
      third = octets[2],
      fourth = octets[3];
    if (first === undefined || second === undefined || third === undefined || fourth === undefined)
      throw new ClientAddressError();
    expanded =
      expanded.slice(0, boundary + 1) +
      ((first << 8) | second).toString(16) +
      ':' +
      ((third << 8) | fourth).toString(16);
  }
  const sides = expanded.split('::'),
    left = sides[0] ? sides[0].split(':') : [],
    right = sides[1] ? sides[1].split(':') : [];
  const words =
    sides.length === 1
      ? left
      : [...left, ...Array<string>(8 - left.length - right.length).fill('0'), ...right];
  if (words.length !== 8) throw new ClientAddressError();
  const bytes = Buffer.alloc(16);
  for (const [index, word] of words.entries())
    bytes.writeUInt16BE(Number.parseInt(word, 16), index * 2);
  if (
    bytes.subarray(0, 10).every((value) => value === 0) &&
    bytes[10] === 255 &&
    bytes[11] === 255
  ) {
    const ipv4 = [...bytes.subarray(12)].join('.');
    return { identity: 'v4:' + ipv4, network: 'v4:' + ipv4 + '/32' };
  }
  return {
    identity: 'v6:' + bytes.toString('hex'),
    network: 'v6:' + bytes.subarray(0, 8).toString('hex') + '/64',
  };
}
export class ClientNetwork {
  #network: string;
  private constructor(network: string) {
    this.#network = network;
  }
  static fromSocketAddress(input: unknown): ClientNetwork {
    return new ClientNetwork(address(input).network);
  }
  fingerprintInput(): string {
    return this.#network;
  }
  toJSON(): never {
    throw new ClientAddressError();
  }
}
// Exactly one explicitly configured proxy hop. Deployment ingress/firewall and
// header rebuilding need target verification; no wildcard or implicit CIDR trust.
export class TrustedProxyPolicy {
  #peers: Set<string>;
  constructor(peers: readonly string[]) {
    if (!Array.isArray(peers) || peers.length > 16) throw new ClientAddressError();
    this.#peers = new Set(peers.map((peer) => address(peer).identity));
    if (this.#peers.size !== peers.length) throw new ClientAddressError();
  }
  resolve(socketPeer: unknown, forwardedFor: unknown): ClientNetwork {
    const peer = address(socketPeer);
    if (!this.#peers.has(peer.identity)) return ClientNetwork.fromSocketAddress(socketPeer);
    if (
      typeof forwardedFor !== 'string' ||
      forwardedFor.length > 128 ||
      forwardedFor.includes(',') ||
      [...forwardedFor].some((char) => {
        const code = char.charCodeAt(0);
        return code > 127 || (code < 32 && code !== 9) || code === 127;
      })
    )
      throw new ClientAddressError();
    return ClientNetwork.fromSocketAddress(forwardedFor.replace(/^[ \t]+|[ \t]+$/g, ''));
  }
}
