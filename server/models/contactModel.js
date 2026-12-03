import pool from '../config/db.js';

export async function createContactMessage({ name, phone, email, message }) {
  await pool.query(
    'INSERT INTO contact_messages (name, phone, email, message) VALUES (?, ?, ?, ?)',
    [name, phone, email, message]
  );
}
