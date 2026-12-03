import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import app from '../app.js';

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

test('Express HTTP integration: security headers, 404, auth guards, CORS, and input validation', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => new Promise((resolve) => server.close(resolve)));

  // 1. Helmet security headers & JSON 404 on unknown route
  const unknownRes = await fetch(`${baseUrl}/api/non-existent-endpoint`);
  assert.equal(unknownRes.status, 404);
  assert.equal(unknownRes.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(unknownRes.headers.get('x-frame-options'));

  // 2. Admin routes & SSE stream reject unauthenticated requests with 401
  for (const adminPath of ['/api/admin/session', '/api/admin/analytics', '/api/admin/events']) {
    const res = await fetch(`${baseUrl}${adminPath}`);
    assert.equal(res.status, 401, `${adminPath} must require admin authentication`);
  }

  // 3. Portal protected routes reject unauthenticated requests with 401
  const portalRes = await fetch(`${baseUrl}/api/portal/overview`);
  assert.equal(portalRes.status, 401);

  // 4. Portal forgot-pin & reset-pin validate missing inputs cleanly
  const forgotRes = await fetch(`${baseUrl}/api/portal/forgot-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_code: '' }),
  });
  assert.equal(forgotRes.status, 400);

  const resetRes = await fetch(`${baseUrl}/api/portal/reset-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_code: 'PAT-1001', otp: '123456', new_pin: 'abc' }),
  });
  assert.equal(resetRes.status, 400);

  // 5. Public /api/requests rejects invalid type, bad phone, and accepts honeypot silently
  const badReqRes = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request_type: 'unknown', name: 'A', phone: '123', details: 'x' }),
  });
  assert.equal(badReqRes.status, 400);

  const badPhoneRes = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request_type: 'home_sampling', name: 'Ali', phone: 'bad', details: 'CBC' }),
  });
  assert.equal(badPhoneRes.status, 400);

  const honeypotReqRes = await fetch(`${baseUrl}/api/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ request_type: 'home_sampling', name: 'Bot', phone: '03001234567', details: 'x', website: 'spam.com' }),
  });
  assert.equal(honeypotReqRes.status, 201);

  // 6. Public /api/reviews validates fields and accepts honeypot silently
  const badReviewRes = await fetch(`${baseUrl}/api/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewer_name: '', comment: '' }),
  });
  assert.equal(badReviewRes.status, 400);

  const honeypotReviewRes = await fetch(`${baseUrl}/api/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reviewer_name: 'Bot', comment: 'Spam', website: 'http://spam.test' }),
  });
  assert.equal(honeypotReviewRes.status, 201);

  // 7. Sample status tracker validates patient code format
  const badCodeRes = await fetch(`${baseUrl}/api/status/INVALID`);
  assert.equal(badCodeRes.status, 400);

  // 8. Analytics event rejects disallowed event names
  const badEventRes = await fetch(`${baseUrl}/api/analytics/event`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event_name: 'arbitrary_event' }),
  });
  assert.equal(badEventRes.status, 400);

  // 9. CORS rejects untrusted external origins
  const corsRes = await fetch(`${baseUrl}/api/non-existent`, {
    headers: { Origin: 'https://evil-attacker.example' },
  });
  assert.equal(corsRes.status, 500);
});
