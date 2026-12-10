import { vi } from 'vitest';

type Handler = (body: unknown, url: URL) => [number, unknown];

/**
 * Replaces fetch with a tiny router keyed by "METHOD /path".
 * Returns the mock so tests can assert on the requests made.
 */
export function fakeApi(routes: Record<string, Handler>) {
  const mock = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://localhost');
    const key = `${init.method ?? 'GET'} ${url.pathname}`;
    const handler = routes[key];
    if (!handler) throw new Error(`No fake route for ${key}`);
    const [status, body] = handler(init.body ? JSON.parse(init.body as string) : undefined, url);
    return new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

export function signIn(role: 'USER' | 'ADMIN' = 'USER') {
  localStorage.setItem('token', 'test-token');
  localStorage.setItem('user', JSON.stringify({ id: 'u1', name: 'Ada', email: 'ada@example.com', role }));
}
