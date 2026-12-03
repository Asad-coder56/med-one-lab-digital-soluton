import test from 'node:test';
import assert from 'node:assert/strict';
import { getAdminCredentials } from '../config/admin.js';

const adminKeys = ['ADMIN_USERNAME', 'ADMIN_PASSWORD', 'ADMIN_SESSION_SECRET'];

test('admin configuration reports the missing environment variable names', () => {
  const previous = Object.fromEntries(adminKeys.map((key) => [key, process.env[key]]));
  try {
    adminKeys.forEach((key) => { delete process.env[key]; });
    assert.throws(
      () => getAdminCredentials(),
      { statusCode: 503, message: /ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET/ }
    );
  } finally {
    adminKeys.forEach((key) => {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    });
  }
});

test('admin configuration rejects weak password and session secret values', () => {
  const previous = Object.fromEntries(adminKeys.map((key) => [key, process.env[key]]));
  try {
    process.env.ADMIN_USERNAME = 'admin';
    process.env.ADMIN_PASSWORD = 'short';
    process.env.ADMIN_SESSION_SECRET = 'short';
    assert.throws(() => getAdminCredentials(), { statusCode: 503, message: /at least 12 characters/ });
  } finally {
    adminKeys.forEach((key) => {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    });
  }
});
