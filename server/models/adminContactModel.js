import pool from '../config/db.js';

export async function getRecentContactMessages() {
  const [rows] = await pool.query(
    `SELECT id, name, phone, email, message, created_at
     FROM contact_messages ORDER BY created_at DESC, id DESC LIMIT 200`
  );
  return rows;
}
