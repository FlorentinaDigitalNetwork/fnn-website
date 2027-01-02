import { handleComments } from './comments.js';
const HOST = 'fnn.gnica430.workers.dev';
const ORIGIN = 'https://' + HOST;
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
function json(data, status, extra = {}) {
  return new Response(JSON.stringify(data), {status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
    'X-Content-Type-Options': 'nosniff',
    ...extra
  }});
}
// Opaque diagnostic references for availability failures; no credentials, token,
// email, remote response body, stack trace or request metadata are returned.
function unavailable(diagnostic) {
  return json({error:'temporarily_unavailable', diagnostic}, 503);
}
async function boundedJSON(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('missing body');
  const decoder = new TextDecoder();
  let length = 0, body = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 4096) { await reader.cancel(); throw new Error('too large'); }
      body += decoder.decode(value, {stream:true});
    }
    body += decoder.decode();
    return JSON.parse(body);
  } finally { reader.releaseLock(); }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/comments-api' || url.pathname.startsWith('/comments-api/')) return handleComments(request, env);
    if (url.pathname !== '/contact-email' && url.pathname !== '/contact-email/') return env.ASSETS.fetch(request);
    if (url.origin !== ORIGIN) return json({error:'not_found'}, 404);
    if (request.method !== 'POST') return json({error:'method_not_allowed'}, 405, {'Allow':'POST'});
    if (request.headers.get('Origin') !== ORIGIN) return json({error:'forbidden'}, 403);
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) return json({error:'unsupported_media_type'}, 415);
    if (typeof env.FNN_TURNSTILE_SECRET !== 'string' || !env.FNN_TURNSTILE_SECRET.trim()) return unavailable('FNN-C01');
    if (typeof env.FNN_CONTACT_EMAIL !== 'string' || !env.FNN_CONTACT_EMAIL.trim()) return unavailable('FNN-C02');
    let token;
    try {
      const data = await boundedJSON(request);
      token = data?.token;
    } catch { return json({error:'invalid_request'}, 400); }
    if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return json({error:'invalid_token'}, 400);
    let signal;
    try {
      signal = AbortSignal.timeout(10000);
    } catch { return unavailable('FNN-C03'); }
    let result;
    try {
      result = await fetch(VERIFY_URL, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify({secret:env.FNN_TURNSTILE_SECRET, response:token}),
        signal
      });
    } catch (error) {
      return unavailable(signal.aborted || error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'FNN-C05' : 'FNN-C06');
    }
    if (!result.ok) return unavailable('FNN-C04');
    let verified;
    try { verified = await result.json(); }
    catch { return unavailable('FNN-C07'); }
    if (!verified || typeof verified !== 'object' || Array.isArray(verified)) return unavailable('FNN-C07');
    if (verified.success !== true || verified.hostname !== HOST || verified.action !== 'fnn_contact') {
      return json({error:'verification_failed'}, 403);
    }
    const email = env.FNN_CONTACT_EMAIL.trim();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return unavailable('FNN-C08');
    return json({email}, 200);
  }
};
