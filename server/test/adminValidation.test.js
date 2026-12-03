import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseResourceId,
  validateAttendance,
  validateAttendanceDate,
  validateEmployee,
  validateService,
  validateSiteSettings,
} from '../utils/adminValidation.js';

test('lab settings are trimmed and validated', () => {
  assert.deepEqual(validateSiteSettings({
    name: ' Med One ',
    tagline: ' Lab services ',
    phone: '0321 4790619',
    whatsapp: '923214790619',
    email: 'lab@example.com',
    hours: '9 to 5',
    address: ' Lahore ',
  }), {
    name: 'Med One',
    tagline: 'Lab services',
    phone: '0321 4790619',
    whatsapp: '923214790619',
    email: 'lab@example.com',
    hours: '9 to 5',
    address: 'Lahore',
  });
  assert.throws(() => validateSiteSettings({}), { statusCode: 400 });
});

test('service and employee fields validate required and optional values', () => {
  assert.deepEqual(validateService({ name: '  Ultrasound ' }), {
    name: 'Ultrasound',
    description: '',
  });
  assert.deepEqual(validateEmployee({ name: ' Sara ' }), {
    name: 'Sara',
    phone: '',
    job_title: '',
  });
  assert.throws(() => validateEmployee({ name: 'Staff', phone: 'bad' }), { statusCode: 400 });
});

test('daily attendance requires a valid date, employee, and status', () => {
  assert.deepEqual(validateAttendance({
    employee_id: '4',
    date: '2024-02-29',
    status: 'present',
    notes: '',
  }), {
    employee_id: 4,
    date: '2024-02-29',
    status: 'present',
    notes: '',
  });
  assert.throws(() => validateAttendanceDate('2024-02-30'), { statusCode: 400 });
  assert.throws(() => validateAttendance({
    employee_id: 4,
    date: '2024-01-01',
    status: 'late',
  }), { statusCode: 400 });
});

test('resource ids accept only positive safe integers', () => {
  assert.equal(parseResourceId('12', 'Employee id'), 12);
  assert.throws(() => parseResourceId('1x'), { statusCode: 400 });
});
