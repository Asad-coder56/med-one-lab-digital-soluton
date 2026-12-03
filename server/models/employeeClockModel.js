import pool from '../config/db.js';
import { hashEmployeePin, verifyEmployeePin } from '../utils/employeePin.js';

const timeZone = process.env.ATTENDANCE_TIME_ZONE || 'Asia/Karachi';
let dummyPinHash;

function officeDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

async function authenticate(executor, employee_id, pin, activeOnly = true) {
  if (!dummyPinHash) dummyPinHash = await hashEmployeePin('000000');

  if (typeof employee_id === 'string') {
    const [users] = await executor.query(
      `SELECT id, user_code, full_name, role, phone, pin_hash, employee_id, is_active
       FROM users WHERE UPPER(user_code) = UPPER(?) LIMIT 1`,
      [employee_id]
    );
    const user = users[0];
    const validPin = await verifyEmployeePin(pin, user?.pin_hash || dummyPinHash);
    if (!user || !validPin || (activeOnly && !Number(user.is_active))) {
      throw httpError(401, 'User ID or PIN is incorrect, or the account is inactive.');
    }

    let linkedEmpId = user.employee_id;
    if (!linkedEmpId) {
      const [inserted] = await executor.query(
        'INSERT INTO employees (name, phone, job_title, pin_hash) VALUES (?, ?, ?, ?)',
        [user.full_name, user.phone || null, user.role.replace('_', ' '), user.pin_hash]
      );
      linkedEmpId = inserted.insertId;
      await executor.query('UPDATE users SET employee_id = ? WHERE id = ?', [linkedEmpId, user.id]);
    }

    const [employees] = await executor.query(
      'SELECT id, name, job_title, is_active FROM employees WHERE id = ?',
      [linkedEmpId]
    );
    const employee = employees[0];
    if (!employee || (activeOnly && !Number(employee.is_active))) {
      throw httpError(401, 'Linked employee account is inactive.');
    }
    return { ...employee, user_code: user.user_code };
  }

  const [employees] = await executor.query(
    `SELECT id, name, job_title, is_active, pin_hash
     FROM employees WHERE id = ?`,
    [employee_id]
  );
  const employee = employees[0];
  const validPin = await verifyEmployeePin(pin, employee?.pin_hash || dummyPinHash);
  if (!employee || !validPin || (activeOnly && !Number(employee.is_active))) {
    throw httpError(401, 'Employee code or PIN is incorrect, or the account is inactive.');
  }
  return employee;
}

async function getClockState(executor, employee, date) {
  const [[attendance]] = await executor.query(
    `SELECT status, check_in_at, check_out_at, active_break_started_at, active_break_type,
            total_break_seconds
              + IF(active_break_started_at IS NULL, 0,
                   GREATEST(0, TIMESTAMPDIFF(SECOND, active_break_started_at, UTC_TIMESTAMP(3))))
              AS total_break_seconds
     FROM employee_attendance
     WHERE employee_id = ? AND attendance_date = ?`,
    [employee.id, date]
  );
  const [events] = await executor.query(
    `SELECT event_type, break_type, occurred_at
     FROM employee_attendance_events
     WHERE employee_id = ? AND attendance_date = ?
     ORDER BY id`,
    [employee.id, date]
  );
  return {
    employee: {
      id: employee.id,
      user_code: employee.user_code || null,
      name: employee.name,
      job_title: employee.job_title,
    },
    date,
    attendance: attendance || null,
    events,
  };
}

export async function getEmployeeAttendanceDetails(employeeId, days = 14) {
  const today = officeDate();
  const [employees] = await pool.query(
    'SELECT id, name, job_title FROM employees WHERE id = ?',
    [employeeId]
  );
  const employee = employees[0];
  if (!employee) return { linked: false, date: today, attendance: null, events: [], history: [] };

  const current = await getClockState(pool, employee, today);
  const [history] = await pool.query(
    `SELECT DATE_FORMAT(attendance_date, '%Y-%m-%d') AS attendance_date,
            status, check_in_at, check_out_at, active_break_started_at,
            total_break_seconds
              + IF(active_break_started_at IS NULL, 0,
                   GREATEST(0, TIMESTAMPDIFF(SECOND, active_break_started_at, UTC_TIMESTAMP(3))))
              AS total_break_seconds
     FROM employee_attendance
     WHERE employee_id = ?
     ORDER BY attendance_date DESC
     LIMIT ?`,
    [employeeId, Number(days)]
  );

  return {
    linked: true,
    ...current,
    history,
  };
}

export async function getClockStatus({ employee_id, pin }) {
  const employee = await authenticate(pool, employee_id, pin);
  return getClockState(pool, employee, officeDate());
}

export async function punchClock({ employee_id, pin, action, break_type, ip }) {
  const connection = await pool.getConnection();
  const date = officeDate();
  let transactionStarted = false;
  try {
    await connection.beginTransaction();
    transactionStarted = true;
    const employee = await authenticate(connection, employee_id, pin);
    const [[attendance]] = await connection.query(
      `SELECT check_in_at, check_out_at, active_break_started_at, active_break_type
       FROM employee_attendance
       WHERE employee_id = ? AND attendance_date = ?
       FOR UPDATE`,
      [employee.id, date]
    );

    if (action === 'check_in') {
      if (attendance?.check_in_at) throw httpError(409, 'You have already checked in today.');
      await connection.query(
        `INSERT INTO employee_attendance
           (employee_id, attendance_date, status, check_in_at)
         VALUES (?, ?, 'present', UTC_TIMESTAMP(3))
         ON DUPLICATE KEY UPDATE status = 'present', check_in_at = UTC_TIMESTAMP(3),
           check_out_at = NULL, active_break_started_at = NULL, active_break_type = NULL,
           total_break_seconds = 0`,
        [employee.id, date]
      );
    } else {
      if (!attendance?.check_in_at) throw httpError(409, 'Check in before recording this action.');
      if (attendance.check_out_at) throw httpError(409, 'Your shift is already checked out.');

      if (action === 'break_start') {
        if (attendance.active_break_started_at) throw httpError(409, 'End your current break before starting another.');
        await connection.query(
          `UPDATE employee_attendance
           SET active_break_started_at = UTC_TIMESTAMP(3), active_break_type = ?
           WHERE employee_id = ? AND attendance_date = ?`,
          [break_type, employee.id, date]
        );
      } else if (action === 'break_end') {
        if (!attendance.active_break_started_at) throw httpError(409, 'You are not currently on a break.');
        await connection.query(
          `UPDATE employee_attendance
           SET total_break_seconds = total_break_seconds
                 + GREATEST(0, TIMESTAMPDIFF(SECOND, active_break_started_at, UTC_TIMESTAMP(3))),
               active_break_started_at = NULL, active_break_type = NULL
           WHERE employee_id = ? AND attendance_date = ?`,
          [employee.id, date]
        );
      } else if (action === 'check_out') {
        if (attendance.active_break_started_at) throw httpError(409, 'End your break before checking out.');
        await connection.query(
          `UPDATE employee_attendance
           SET check_out_at = UTC_TIMESTAMP(3)
           WHERE employee_id = ? AND attendance_date = ?`,
          [employee.id, date]
        );
      }
    }

    await connection.query(
      `INSERT INTO employee_attendance_events
         (employee_id, attendance_date, event_type, break_type, source_ip, occurred_at)
       VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
      [employee.id, date, action, action.startsWith('break_') ? break_type || attendance?.active_break_type : null, ip]
    );
    const state = await getClockState(connection, employee, date);
    await connection.commit();
    transactionStarted = false;
    return state;
  } catch (error) {
    if (transactionStarted) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

