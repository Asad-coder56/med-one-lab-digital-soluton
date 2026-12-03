import pool from '../config/db.js';

export async function getEmployees() {
  const [rows] = await pool.query(
    `SELECT id, name, phone, job_title, is_active, (pin_hash IS NOT NULL) AS has_pin, created_at
     FROM employees ORDER BY is_active DESC, name`
  );
  return rows;
}

export async function addEmployee({ name, phone, job_title, pin_hash }) {
  const [result] = await pool.query(
    'INSERT INTO employees (name, phone, job_title, pin_hash) VALUES (?, ?, ?, ?)',
    [name, phone || null, job_title || null, pin_hash]
  );
  return result.insertId;
}

export async function updateEmployeePin(id, pinHash) {
  const [result] = await pool.query(
    'UPDATE employees SET pin_hash = ? WHERE id = ?',
    [pinHash, id]
  );
  return result.affectedRows > 0;
}

export async function updateEmployee(id, { name, phone, job_title, is_active }) {
  const [result] = await pool.query(
    'UPDATE employees SET name = ?, phone = ?, job_title = ?, is_active = ? WHERE id = ?',
    [name, phone || null, job_title || null, is_active ? 1 : 0, id]
  );
  if (result.affectedRows > 0) return true;
  const [rows] = await pool.query('SELECT id FROM employees WHERE id = ?', [id]);
  return rows.length > 0;
}

export async function getAttendanceForDate(date) {
  const [rows] = await pool.query(
    `SELECT e.id AS employee_id, e.name, e.job_title, e.phone,
            (e.pin_hash IS NOT NULL) AS has_pin, a.status, a.notes,
            a.check_in_at, a.check_out_at, a.active_break_started_at,
            a.active_break_type,
            a.total_break_seconds
              + IF(a.active_break_started_at IS NULL, 0,
                   GREATEST(0, TIMESTAMPDIFF(SECOND, a.active_break_started_at, UTC_TIMESTAMP(3))))
              AS total_break_seconds
     FROM employees e
     LEFT JOIN employee_attendance a
       ON a.employee_id = e.id AND a.attendance_date = ?
     WHERE e.is_active = 1
     ORDER BY e.name`,
    [date]
  );
  const employeeIds = rows.map((row) => row.employee_id);
  if (!employeeIds.length) return rows;
  const placeholders = employeeIds.map(() => '?').join(', ');
  const [events] = await pool.query(
    `SELECT id, employee_id, event_type, break_type, source_ip, occurred_at
     FROM employee_attendance_events
     WHERE attendance_date = ? AND employee_id IN (${placeholders})
     ORDER BY id`,
    [date, ...employeeIds]
  );
  const eventsByEmployee = new Map(employeeIds.map((id) => [id, []]));
  for (const event of events) eventsByEmployee.get(event.employee_id)?.push(event);
  return rows.map((row) => ({ ...row, events: eventsByEmployee.get(row.employee_id) || [] }));
}
