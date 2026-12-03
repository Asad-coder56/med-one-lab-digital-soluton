import test from 'node:test';
import assert from 'node:assert/strict';
import denyAdminClock from '../middleware/denyAdminClock.js';
import requireOfficeNetwork from '../middleware/requireOfficeNetwork.js';
import { ADMIN_COOKIE, createAdminSession } from '../utils/adminSession.js';
import { validateClockAction, validateClockCredentials } from '../utils/employeeClockValidation.js';
import { hashEmployeePin, verifyEmployeePin } from '../utils/employeePin.js';

test('employee clock validates the code, PIN, and named break action', () => {
  assert.deepEqual(validateClockCredentials({ employee_id: '23', pin: '012345' }), {
    employee_id: 23,
    pin: '012345',
  });
  assert.deepEqual(validateClockCredentials({ employee_id: 'stf-1001', pin: '012345' }), {
    employee_id: 'STF-1001',
    pin: '012345',
  });
  assert.deepEqual(validateClockAction({
    employee_id: 23,
    pin: '012345',
    action: 'break_start',
    break_type: 'prayer',
  }), {
    employee_id: 23,
    pin: '012345',
    action: 'break_start',
    break_type: 'prayer',
  });
  assert.throws(() => validateClockCredentials({ employee_id: 23, pin: '123' }), { statusCode: 400 });
  assert.throws(() => validateClockAction({
    employee_id: 23,
    pin: '012345',
    action: 'break_start',
    break_type: 'unpaid',
  }), { statusCode: 400 });
});

test('employee clock routes load with the installed rate-limit package', async () => {
  const { default: router } = await import('../routes/employeeClock.js');
  assert.ok(router);
});

test('active admin sessions are denied employee clock access', () => {
  const saved = {
    username: process.env.ADMIN_USERNAME,
    password: process.env.ADMIN_PASSWORD,
    secret: process.env.ADMIN_SESSION_SECRET,
  };
  process.env.ADMIN_USERNAME = 'clock-test-admin';
  process.env.ADMIN_PASSWORD = 'a-secure-test-password';
  process.env.ADMIN_SESSION_SECRET = 'a'.repeat(40);
  const response = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextCalled = false;
  const token = createAdminSession(process.env.ADMIN_USERNAME, process.env.ADMIN_SESSION_SECRET);
  denyAdminClock({
    headers: { cookie: `${ADMIN_COOKIE}=${token}` },
  }, response, () => { nextCalled = true; });
  assert.equal(response.statusCode, 403);
  assert.equal(nextCalled, false);

  if (saved.username === undefined) delete process.env.ADMIN_USERNAME;
  else process.env.ADMIN_USERNAME = saved.username;
  if (saved.password === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = saved.password;
  if (saved.secret === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = saved.secret;
});

test('employee PINs are salted hashes and verify only against the original PIN', async () => {
  const hash = await hashEmployeePin('012345');
  assert.notEqual(hash, '012345');
  assert.equal(await verifyEmployeePin('012345', hash), true);
  assert.equal(await verifyEmployeePin('654321', hash), false);
  assert.equal(await verifyEmployeePin('012345', null), false);
});

test('office network gate allows only the configured private Wi-Fi range', () => {
  const original = process.env.ATTENDANCE_ALLOWED_CIDRS;
  const response = {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let nextCalled = false;
  process.env.ATTENDANCE_ALLOWED_CIDRS = '192.168.10.0/24';

  requireOfficeNetwork({
    socket: { remoteAddress: '127.0.0.1' },
    get: (name) => name === 'x-office-client-ip' ? '::ffff:192.168.10.24' : undefined,
  }, response, () => { nextCalled = true; });
  assert.equal(nextCalled, true);

  nextCalled = false;
  requireOfficeNetwork({
    socket: { remoteAddress: '192.168.11.9' },
    get: (name) => name === 'x-office-client-ip' ? '192.168.10.24' : undefined,
  }, response, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(response.statusCode, 403);

  process.env.ATTENDANCE_ALLOWED_CIDRS = '';
  requireOfficeNetwork({
    socket: { remoteAddress: '192.168.10.24' },
    get: () => undefined,
  }, response, () => { nextCalled = true; });
  assert.equal(response.statusCode, 503);

  process.env.ATTENDANCE_ALLOWED_CIDRS = '0.0.0.0/0';
  requireOfficeNetwork({
    socket: { remoteAddress: '192.168.10.24' },
    get: () => undefined,
  }, response, () => { nextCalled = true; });
  assert.equal(response.statusCode, 503);

  if (original === undefined) delete process.env.ATTENDANCE_ALLOWED_CIDRS;
  else process.env.ATTENDANCE_ALLOWED_CIDRS = original;
});
