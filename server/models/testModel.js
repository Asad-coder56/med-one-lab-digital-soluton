import pool from '../config/db.js';

export async function getTests({ search, category, limit, page }) {
  const offset = (page - 1) * limit;
  const where = ['t.is_active = 1'];
  const params = [];

  if (search) {
    where.push('(t.name LIKE ? OR t.short_name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category !== null) {
    where.push('t.category_id = ?');
    params.push(category);
  }

  const whereSql = `WHERE ${where.join(' AND ')}`;
  const [items] = await pool.query(
    `SELECT t.id, t.name, t.short_name, t.price, t.sample_type, t.turnaround, c.name AS category
     FROM tests t
     JOIN test_categories c ON c.id = t.category_id
     ${whereSql}
     ORDER BY t.name
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM tests t ${whereSql}`,
    params
  );

  return {
    items,
    total,
    page,
    pages: Math.ceil(total / limit),
  };
}

export async function getActiveTestById(id) {
  const [rows] = await pool.query(
    `SELECT t.*, c.name AS category
     FROM tests t
     JOIN test_categories c ON c.id = t.category_id
     WHERE t.id = ? AND t.is_active = 1`,
    [id]
  );
  return rows[0] || null;
}

export async function listAllTests() {
  const [rows] = await pool.query(
    `SELECT t.id, t.category_id, t.name, t.short_name, t.price, t.sample_type,
            t.turnaround, t.preparation, t.description, t.is_active, c.name AS category
     FROM tests t
     JOIN test_categories c ON c.id = t.category_id
     ORDER BY c.name, t.name`
  );
  return rows;
}

export async function createTest(data) {
  const [result] = await pool.query(
    `INSERT INTO tests (category_id, name, short_name, price, sample_type, turnaround, preparation, description, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      Number(data.category_id),
      data.name,
      data.short_name || '',
      Number(data.price || 0),
      data.sample_type || '',
      data.turnaround || '',
      data.preparation || '',
      data.description || '',
      data.is_active === false || data.is_active === 0 ? 0 : 1,
    ]
  );
  return result.insertId;
}

export async function updateTest(id, data) {
  const [result] = await pool.query(
    `UPDATE tests
     SET category_id = ?, name = ?, short_name = ?, price = ?, sample_type = ?,
         turnaround = ?, preparation = ?, description = ?, is_active = ?
     WHERE id = ?`,
    [
      Number(data.category_id),
      data.name,
      data.short_name || '',
      Number(data.price || 0),
      data.sample_type || '',
      data.turnaround || '',
      data.preparation || '',
      data.description || '',
      data.is_active === false || data.is_active === 0 ? 0 : 1,
      id,
    ]
  );
  return result.affectedRows > 0;
}

export async function deleteTest(id) {
  const [result] = await pool.query('DELETE FROM tests WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
