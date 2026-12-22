// AEGIS D4 2026-12-22: seminar anti-abuse regression (dedup only after accepted write; IP 3/10min; KV keys never hold email).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inquiry } from './thinkbig.js';

function kv() {
  const m = new Map();
  return { m, get: async k => (m.has(k) ? m.get(k) : null), put: async (k, v) => { m.set(k, v); } };
}
function body(email, scale = 'source=seminar-20261230') {
  return { id: crypto.randomUUID(), consent: true, contactMethod: 'email', name: 'T', organization: '', need: 'consent_version: seminar-v1-20261223', scale, contact: email };
}
function env(kvs, rpcResult) {
  return { LINE_KV: kvs, INQUIRY_SUPABASE_URL: 'https://example.supabase.co', INQUIRY_SUPABASE_SERVICE_ROLE_KEY: 'x' , _rpc: rpcResult };
}
let rpc = 'accepted'; let calls = 0;
globalThis.fetch = async () => { calls++; if (rpc === 'down') return new Response('err', { status: 500 }); return new Response(JSON.stringify(rpc), { status: 200 }); };

test('503 write does not leave dedup marker; retry reaches RPC again', async () => {
  const k = kv(); rpc = 'down'; calls = 0;
  const b = body('a@example.com');
  const r1 = await inquiry(b, env(k), '1.1.1.1');
  assert.equal(r1.status, 503);
  assert.equal([...k.m.keys()].filter(x => x.startsWith('smed_v1:')).length, 0);
  rpc = 'accepted';
  const r2 = await inquiry({ ...b }, env(k), '1.1.1.1');
  assert.equal(r2.status, 200);
  assert.equal(calls, 2);
  assert.equal([...k.m.keys()].filter(x => x.startsWith('smed_v1:')).length, 1);
});
test('same email+session after accepted is silently deduped without RPC', async () => {
  const k = kv(); rpc = 'accepted'; calls = 0;
  await inquiry(body('b@example.com'), env(k), '2.2.2.2');
  const r = await inquiry(body('b@example.com'), env(k), '2.2.2.2');
  assert.equal(r.status, 200); assert.equal(calls, 1);
});
test('4th new seminar sign-up from one IP in 10 min is 429; non-seminar scale untouched', async () => {
  const k = kv(); rpc = 'accepted';
  for (const e of ['c1', 'c2', 'c3']) assert.equal((await inquiry(body(e + '@example.com'), env(k), '3.3.3.3')).status, 200);
  assert.equal((await inquiry(body('c4@example.com'), env(k), '3.3.3.3')).status, 429);
  assert.equal((await inquiry(body('c5@example.com', 'source=book-contact'), env(k), '3.3.3.3')).status, 200);
});
test('KV keys never contain the email or IP in clear', async () => {
  const k = kv(); rpc = 'accepted';
  await inquiry(body('secret.person@example.com'), env(k), '9.9.9.9');
  for (const key of k.m.keys()) { assert.ok(!key.includes('secret.person') && !key.includes('9.9.9.9'), key); assert.match(key, /^(smed|smrl)_v1:[0-9a-f]{32}$/); }
});
