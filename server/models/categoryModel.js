import pool from '../config/db.js';

export async function getCategories() {
  const [rows] = await pool.query('SELECT id, name FROM test_categories ORDER BY name');
  return rows;
}

export async function findOrCreateCategory(rawName) {
  const name = String(rawName || '').trim().slice(0, 100);
  if (!name) return null;
  const [existing] = await pool.query(
    'SELECT id FROM test_categories WHERE LOWER(name) = LOWER(?) LIMIT 1',
    [name]
  );
  if (existing.length > 0) return existing[0].id;
  const [result] = await pool.query(
    'INSERT INTO test_categories (name) VALUES (?)',
    [name]
  );
  return result.insertId;
}
