// Stand-in for the Workers runtime module under vitest; tests replace connect with a fake server.
export let connect: (...a: unknown[]) => unknown = () => { throw new Error('no sockets in tests'); };
export function __setConnect(f: typeof connect) { connect = f; }
