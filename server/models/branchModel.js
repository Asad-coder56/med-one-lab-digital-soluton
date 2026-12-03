import pool from '../config/db.js';

export async function getBranches(city) {
  const [rows] = city
    ? await pool.query('SELECT * FROM branches WHERE city = ? ORDER BY name', [city])
    : await pool.query('SELECT * FROM branches ORDER BY city, name');
  return rows;
}
