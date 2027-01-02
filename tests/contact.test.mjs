import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import worker from '../worker/contact.js';

const origin = 'https://fnn.gnica430.workers.dev';
const verified = {success:true, hostname:'fnn.gnica430.workers.dev', action:'fnn_contact'};
const env = {FNN_TURNSTILE_SECRET:randomUUID(), FNN_CONTACT_EMAIL:'contact@example.invalid'};
const token = randomUUID();
const request = (overrides = {}) => new Request(origin + '/contact-email', {
  method:'POST', headers:{Origin:origin, 'Content-Type':'application/json'},
  body:JSON.stringify({token}), ...overrides
});
const ok = () => Response.json(verified);
test('Contact availability diagnostics and fail-closed validation', async () => {
  const savedFetch = globalThis.fetch;
  const savedTimeout = AbortSignal.timeout;
  try {
    async function check(code, envOverride, fetchMock, timeout = savedTimeout) {
      globalThis.fetch = fetchMock;
      AbortSignal.timeout = timeout;
      const response = await worker.fetch(request(), {...env, ...envOverride});
      assert.equal(response.status, 503);
      assert.match(response.headers.get('Cache-Control'), /no-store/);
      const body = await response.text();
      assert.deepEqual(JSON.parse(body), {error:'temporarily_unavailable',diagnostic:code});
      for (const value of [env.FNN_TURNSTILE_SECRET,env.FNN_CONTACT_EMAIL,token]) assert.ok(!body.includes(value));
    }
    await check('FNN-C01', {FNN_TURNSTILE_SECRET:''}, ok);
    await check('FNN-C02', {FNN_CONTACT_EMAIL:''}, ok);
    await check('FNN-C03', {}, ok, () => { throw new Error('unsupported'); });
    await check('FNN-C04', {}, () => new Response('upstream', {status:500}));
    await check('FNN-C05', {}, () => { throw new DOMException('timeout','TimeoutError'); });
    await check('FNN-C06', {}, () => { throw new TypeError('network'); });
    await check('FNN-C07', {}, () => new Response('not json'));
    await check('FNN-C07', {}, () => Response.json(null));
    await check('FNN-C08', {FNN_CONTACT_EMAIL:'invalid'}, ok);
    AbortSignal.timeout = savedTimeout;
    for (const invalid of [{...verified, success:false},{...verified, hostname:'example.invalid'},{...verified,action:'other'}]) {
      globalThis.fetch = () => Response.json(invalid);
      const response = await worker.fetch(request(),env);
      assert.equal(response.status,403);
      assert.deepEqual(await response.json(),{error:'verification_failed'});
    }
    globalThis.fetch = () => { throw new Error('must not fetch'); };
    assert.equal((await worker.fetch(request({headers:{Origin:'https://example.invalid','Content-Type':'application/json'}}),env)).status,403);
    assert.equal((await worker.fetch(request({body:JSON.stringify({token:''})}),env)).status,400);
    globalThis.fetch = ok;
    const valid = await worker.fetch(request(),env);
    assert.equal(valid.status,200);
    assert.deepEqual(await valid.json(),{email:env.FNN_CONTACT_EMAIL});
  } finally { globalThis.fetch=savedFetch; AbortSignal.timeout=savedTimeout; }
});
