import pool from '../config/db.js';

export async function checkDatabaseConnection() {
  await pool.query('SELECT 1');
}
