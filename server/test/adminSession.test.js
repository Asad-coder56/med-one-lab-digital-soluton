import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_SESSION_SECONDS,
  createAdminSession,
  secureStringEqual,
  verifyAdminSession,
} from '../utils/adminSession.js';

test('admin session accepts valid signed sessions only until expiration', () => {
  const now = Date.UTC(2026, 0, 1);
  const token = createAdminSession('admin', 'test-secret', now);
  assert.equal(verifyAdminSession(token, 'test-secret', 'admin', now), true);
  assert.equal(verifyAdminSession(token, 'wrong-secret', 'admin', now), false);
  assert.equal(verifyAdminSession(token, 'test-secret', 'other', now), false);
  assert.equal(
    verifyAdminSession(token, 'test-secret', 'admin', now + ADMIN_SESSION_SECONDS * 1000),
    false
  );
  assert.equal(verifyAdminSession(`${token}x`, 'test-secret', 'admin', now), false);
});

test('credential comparison handles equal and different strings', () => {
  assert.equal(secureStringEqual('secret', 'secret'), true);
  assert.equal(secureStringEqual('secret', 'different'), false);
});
