import pool from '../config/db.js';

export async function listLabReports({ patientUserId, patientPhone, doctorUserId, search } = {}) {
  const clauses = [];
  const params = [];

  if (patientUserId) {
    const digits = String(patientPhone || '').replace(/\D/g, '');
    if (digits.length >= 7) {
      clauses.push(`(r.patient_user_id = ? OR REPLACE(REPLACE(REPLACE(r.patient_phone, '-', ''), ' ', ''), '+', '') LIKE ?)`);
      params.push(patientUserId, `%${digits.slice(-10)}`);
    } else {
      clauses.push('r.patient_user_id = ?');
      params.push(patientUserId);
    }
  }
  if (doctorUserId) {
    clauses.push('r.doctor_user_id = ?');
    params.push(doctorUserId);
  }
  if (search) {
    const like = `%${search}%`;
    clauses.push('(r.report_code LIKE ? OR r.patient_name LIKE ? OR r.patient_phone LIKE ? OR r.test_name LIKE ?)');
    params.push(like, like, like, like);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT r.id, r.report_code, r.patient_user_id, r.patient_name, r.patient_phone,
            r.test_name, r.doctor_user_id, r.uploaded_by_user_id,
            r.file_name, r.mime_type, r.notes, r.status, r.created_at,
            pu.user_code AS patient_code,
            du.full_name AS doctor_name
     FROM lab_reports r
     LEFT JOIN users pu ON pu.id = r.patient_user_id
     LEFT JOIN users du ON du.id = r.doctor_user_id
     ${where}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT 200`,
    params
  );
  return rows;
}

export async function findLabReportById(id) {
  const [rows] = await pool.query(
    `SELECT id, report_code, patient_user_id, patient_name, patient_phone,
            test_name, doctor_user_id, uploaded_by_user_id,
            file_name, mime_type, file_path, notes, status, created_at
     FROM lab_reports
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function createLabReport(data) {
  const [result] = await pool.query(
    `INSERT INTO lab_reports
       (report_code, patient_user_id, patient_name, patient_phone, test_name, doctor_user_id, uploaded_by_user_id, file_name, mime_type, file_path, notes, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.report_code,
      data.patient_user_id || null,
      data.patient_name,
      data.patient_phone || '',
      data.test_name,
      data.doctor_user_id || null,
      data.uploaded_by_user_id || null,
      data.file_name,
      data.mime_type,
      data.file_path,
      data.notes || '',
      data.status || 'ready',
    ]
  );
  return result.insertId;
}

export async function updateLabReportStatus(id, status) {
  const [result] = await pool.query(
    'UPDATE lab_reports SET status = ? WHERE id = ?',
    [status, id]
  );
  return result.affectedRows > 0;
}
