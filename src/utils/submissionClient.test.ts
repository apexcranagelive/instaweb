import assert from 'node:assert/strict';
import test from 'node:test';
import { submitUidWithFallback, type StorageLike } from './submissionClient.ts';

function createMemoryStorage(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

test('submitUidWithFallback rejects invalid UID before calling fetch', async () => {
  let called = false;
  await assert.rejects(
    () =>
      submitUidWithFallback('abc123', {
        fetchImpl: (async () => {
          called = true;
          return new Response('{}');
        }) as typeof fetch,
      }),
    /numeric digits only/i,
  );
  assert.equal(called, false);
});

test('submitUidWithFallback returns server record when Express API succeeds', async () => {
  const result = await submitUidWithFallback('847291038', {
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({
          request: {
            requestId: 'FFU-2026-ABC123',
            uid: '847291038',
            createdAt: '2026-12-10T00:00:00.000Z',
          },
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      )) as typeof fetch,
    storage: createMemoryStorage(),
  });

  assert.equal(result.source, 'server');
  assert.equal(result.requestId, 'FFU-2026-ABC123');
  assert.equal(result.uid, '847291038');
});

test('submitUidWithFallback falls back cleanly on GitHub Pages 405/404 HTML response', async () => {
  const storage = createMemoryStorage();
  const result = await submitUidWithFallback('847291038', {
    fetchImpl: (async () =>
      new Response('<html><body>405 Not Allowed</body></html>', {
        status: 405,
        headers: { 'content-type': 'text/html' },
      })) as typeof fetch,
    storage,
  });

  assert.equal(result.source, 'static-fallback');
  assert.equal(result.uid, '847291038');
  assert.match(result.requestId, /^FFU-\d{4}-[A-Z0-9]{6}$/);
  assert.ok(storage.data.ff_unban_static_submissions_v1);
});

test('submitUidWithFallback surfaces real API 400 validation errors', async () => {
  await assert.rejects(
    () =>
      submitUidWithFallback('847291038', {
        fetchImpl: (async () =>
          new Response(JSON.stringify({ error: 'UID already blocked by server.' }), {
            status: 400,
            headers: { 'content-type': 'application/json' },
          })) as typeof fetch,
        storage: createMemoryStorage(),
      }),
    /UID already blocked by server/,
  );
});
