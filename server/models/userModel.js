import pool from '../config/db.js';

export const USER_ROLES = ['admin', 'staff', 'field_staff', 'doctor', 'patient', 'digital'];

export async function listUsers({ role } = {}) {
  const clauses = [];
  const params = [];
  if (role) {
    clauses.push('u.role = ?');
    params.push(role);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT u.id, u.user_code, u.full_name, u.role, u.phone, u.email, u.doctor_id, u.employee_id, u.is_active, u.created_at
     FROM users u
     ${where}
     ORDER BY u.created_at DESC, u.id DESC`,
    params
  );
  return rows;
}

export async function findUserByCode(userCode) {
  const [rows] = await pool.query(
    `SELECT id, user_code, full_name, role, phone, email, pin_hash, doctor_id, employee_id, is_active
     FROM users
     WHERE UPPER(user_code) = UPPER(?)
     LIMIT 1`,
    [userCode]
  );
  return rows[0] || null;
}

export async function findUserById(id) {
  const [rows] = await pool.query(
    `SELECT id, user_code, full_name, role, phone, email, doctor_id, employee_id, is_active, created_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function findPatientByPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  if (digits.length < 7) return null;
  const [rows] = await pool.query(
    `SELECT id, user_code, full_name, role, phone, is_active
     FROM users
     WHERE role = 'patient'
       AND REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') LIKE ?
     LIMIT 1`,
    [`%${digits}`]
  );
  return rows[0] || null;
}

export async function createUser(data) {
  const [result] = await pool.query(
    `INSERT INTO users (user_code, full_name, role, phone, email, pin_hash, doctor_id, employee_id, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.user_code.toUpperCase(),
      data.full_name,
      data.role,
      data.phone || '',
      data.email || '',
      data.pin_hash,
      data.doctor_id || null,
      data.employee_id || null,
      data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1,
    ]
  );
  return result.insertId;
}

export async function updateUser(id, data) {
  const [result] = await pool.query(
    `UPDATE users
     SET full_name = ?, role = ?, phone = ?, email = ?, doctor_id = ?, employee_id = ?, is_active = ?
     WHERE id = ?`,
    [
      data.full_name,
      data.role,
      data.phone || '',
      data.email || '',
      data.doctor_id || null,
      data.employee_id !== undefined ? data.employee_id : null,
      data.is_active ? 1 : 0,
      id,
    ]
  );
  return result.affectedRows > 0;
}

export async function updateUserPin(id, pinHash) {
  const [result] = await pool.query(
    'UPDATE users SET pin_hash = ? WHERE id = ?',
    [pinHash, id]
  );
  return result.affectedRows > 0;
}
