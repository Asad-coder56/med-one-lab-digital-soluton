import pool from '../config/db.js';

export async function listActiveDoctors() {
  const [rows] = await pool.query(
    `SELECT id, name, name_ur, specialty, specialty_ur, qualification,
            hospital_affiliation, timings, timings_ur, phone, is_featured, display_order
     FROM doctors
     WHERE is_active = 1
     ORDER BY is_featured DESC, display_order ASC, id ASC`
  );
  return rows;
}

export async function listAllDoctors() {
  const [rows] = await pool.query(
    `SELECT id, name, name_ur, specialty, specialty_ur, qualification,
            hospital_affiliation, timings, timings_ur, phone, is_featured, is_active, display_order
     FROM doctors
     ORDER BY is_featured DESC, display_order ASC, id ASC`
  );
  return rows;
}

export async function createDoctor(data) {
  const [result] = await pool.query(
    `INSERT INTO doctors (name, name_ur, specialty, specialty_ur, qualification, hospital_affiliation, timings, timings_ur, phone, is_featured, display_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.name,
      data.name_ur || '',
      data.specialty,
      data.specialty_ur || '',
      data.qualification || '',
      data.hospital_affiliation || '',
      data.timings || '',
      data.timings_ur || '',
      data.phone || '0321 4790619',
      data.is_featured ? 1 : 0,
      Number(data.display_order || 0),
    ]
  );
  return result.insertId;
}

export async function updateDoctor(id, data) {
  const [result] = await pool.query(
    `UPDATE doctors
     SET name = ?, name_ur = ?, specialty = ?, specialty_ur = ?, qualification = ?,
         hospital_affiliation = ?, timings = ?, timings_ur = ?, phone = ?,
         is_featured = ?, is_active = ?, display_order = ?
     WHERE id = ?`,
    [
      data.name,
      data.name_ur || '',
      data.specialty,
      data.specialty_ur || '',
      data.qualification || '',
      data.hospital_affiliation || '',
      data.timings || '',
      data.timings_ur || '',
      data.phone || '0321 4790619',
      data.is_featured ? 1 : 0,
      data.is_active === false || data.is_active === 0 ? 0 : 1,
      Number(data.display_order || 0),
      id,
    ]
  );
  return result.affectedRows > 0;
}

export async function deleteDoctor(id) {
  const [result] = await pool.query('DELETE FROM doctors WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
