import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearPinResetStore,
  issuePinResetOtp,
  verifyAndConsumePinResetOtp,
} from '../utils/pinResetStore.js';
import {
  escapeHtml,
  isMailerConfigured,
  isValidEmail,
  sendConfirmationEmail,
  sendPinResetEmail,
} from '../utils/mailer.js';
import { notifyAdminClients } from '../routes/events.js';

const TEST_SECRET = 'unit_test_secret_value_for_otp_hashing_12345';

test('pinResetStore issues 6-digit OTP and consumes it only once', () => {
  clearPinResetStore();
  const now = 1_700_000_000_000;
  const otp = issuePinResetOtp('pat-1001', TEST_SECRET, now);
  assert.match(otp, /^\d{6}$/);

  const first = verifyAndConsumePinResetOtp('PAT-1001', otp, TEST_SECRET, now + 60_000);
  assert.equal(first.ok, true);

  const replay = verifyAndConsumePinResetOtp('PAT-1001', otp, TEST_SECRET, now + 61_000);
  assert.equal(replay.ok, false);
});

test('pinResetStore rejects expired OTP codes', () => {
  clearPinResetStore();
  const now = 1_700_000_000_000;
  const otp = issuePinResetOtp('STF-2001', TEST_SECRET, now);

  const expired = verifyAndConsumePinResetOtp('STF-2001', otp, TEST_SECRET, now + 11 * 60 * 1000);
  assert.equal(expired.ok, false);
  assert.match(expired.error, /expired/i);
});

test('pinResetStore locks out after 5 wrong attempts', () => {
  clearPinResetStore();
  const now = 1_700_000_000_000;
  const otp = issuePinResetOtp('DOC-3001', TEST_SECRET, now);

  for (let i = 0; i < 4; i += 1) {
    const attempt = verifyAndConsumePinResetOtp('DOC-3001', '000000', TEST_SECRET, now + 1000);
    assert.equal(attempt.ok, false);
  }
  const fifth = verifyAndConsumePinResetOtp('DOC-3001', '000000', TEST_SECRET, now + 2000);
  assert.equal(fifth.ok, false);
  assert.match(fifth.error, /too many/i);

  const afterLockout = verifyAndConsumePinResetOtp('DOC-3001', otp, TEST_SECRET, now + 3000);
  assert.equal(afterLockout.ok, false);
});

test('mailer escapes HTML and validates emails safely', async () => {
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(isValidEmail('patient@example.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);

  if (!isMailerConfigured()) {
    const sent1 = await sendConfirmationEmail({ to: 'patient@example.com', name: 'Ali', patientCode: 'PAT-1001' });
    const sent2 = await sendPinResetEmail({ to: 'patient@example.com', name: 'Ali', userCode: 'PAT-1001', otp: '123456' });
    assert.equal(sent1, false);
    assert.equal(sent2, false);
  }
});

test('notifyAdminClients handles empty subscriber set safely', () => {
  assert.doesNotThrow(() => notifyAdminClients({ type: 'new_request', name: 'Test', ts: Date.now() }));
});
