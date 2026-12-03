import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortalSession, verifyPortalSession } from '../utils/portalSession.js';

const SECRET = 'super-secret-session-key-for-testing-123456';

test('portal session signs and verifies user role payload until expiration', () => {
  const now = 1_700_000_000_000;
  const token = createPortalSession(
    { id: 7, user_code: 'STF-1001', role: 'staff', full_name: 'Sara Khan', doctor_id: null },
    SECRET,
    now
  );

  const verified = verifyPortalSession(token, SECRET, now + 60_000);
  assert.equal(verified.id, 7);
  assert.equal(verified.user_code, 'STF-1001');
  assert.equal(verified.role, 'staff');

  const expired = verifyPortalSession(token, SECRET, now + 13 * 60 * 60 * 1000);
  assert.equal(expired, null);
});

test('portal session rejects tampered tokens', () => {
  const token = createPortalSession(
    { id: 3, user_code: 'PAT-202', role: 'patient', full_name: 'Ali Raza' },
    SECRET
  );
  const tampered = `${token.slice(0, -4)}xxxx`;
  assert.equal(verifyPortalSession(tampered, SECRET), null);
});
