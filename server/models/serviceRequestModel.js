import pool from '../config/db.js';

export const REQUEST_STATUSES = [
  'new',
  'contacted',
  'assigned',
  'sample_collected',
  'in_progress',
  'review',
  'done',
  'cancelled',
];

export async function createServiceRequest(data) {
  const [result] = await pool.query(
    `INSERT INTO service_requests (request_type, name, phone, email, area, preferred_time, subject, details, patient_user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.request_type,
      data.name,
      data.phone,
      data.email || '',
      data.area || '',
      data.preferred_time || '',
      data.subject || '',
      data.details,
      data.patient_user_id || null,
    ]
  );
  return result.insertId;
}

export async function listServiceRequests({ type, status, assignedToUserId, patientUserId, patientPhone } = {}) {
  const clauses = [];
  const params = [];
  if (type) {
    clauses.push('sr.request_type = ?');
    params.push(type);
  }
  if (status) {
    clauses.push('sr.status = ?');
    params.push(status);
  }
  if (assignedToUserId) {
    clauses.push('sr.assigned_to_user_id = ?');
    params.push(assignedToUserId);
  }
  if (patientUserId) {
    const digits = String(patientPhone || '').replace(/\D/g, '');
    if (digits.length >= 7) {
      clauses.push(`(sr.patient_user_id = ? OR REPLACE(REPLACE(REPLACE(sr.phone, '-', ''), ' ', ''), '+', '') LIKE ?)`);
      params.push(patientUserId, `%${digits.slice(-10)}`);
    } else {
      clauses.push('sr.patient_user_id = ?');
      params.push(patientUserId);
    }
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT sr.id, sr.request_type, sr.name, sr.phone, sr.email, sr.area, sr.preferred_time,
            sr.subject, sr.details, sr.status, sr.assigned_to_user_id, sr.patient_user_id,
            sr.staff_notes, sr.created_at, sr.updated_at,
            au.full_name AS assigned_to_name, au.user_code AS assigned_to_code
     FROM service_requests sr
     LEFT JOIN users au ON au.id = sr.assigned_to_user_id
     ${where}
     ORDER BY sr.created_at DESC, sr.id DESC
     LIMIT 200`,
    params
  );
  return rows;
}

export async function updateServiceRequestStatus(id, status, { assignedToUserId, staffNotes } = {}) {
  const fields = ['status = ?'];
  const params = [status];
  if (assignedToUserId !== undefined) {
    fields.push('assigned_to_user_id = ?');
    params.push(assignedToUserId || null);
  }
  if (staffNotes !== undefined) {
    fields.push('staff_notes = ?');
    params.push(staffNotes);
  }
  params.push(id);
  const [result] = await pool.query(
    `UPDATE service_requests SET ${fields.join(', ')} WHERE id = ?`,
    params
  );
  return result.affectedRows > 0;
}
