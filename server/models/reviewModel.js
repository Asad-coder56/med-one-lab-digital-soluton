import pool from '../config/db.js';

export async function listPublishedReviews() {
  const [rows] = await pool.query(
    `SELECT id, reviewer_name, division, rating, comment, created_at
     FROM reviews
     WHERE is_published = 1
     ORDER BY created_at DESC, id DESC
     LIMIT 50`
  );
  return rows;
}

export async function listAllReviews() {
  const [rows] = await pool.query(
    `SELECT id, reviewer_name, division, rating, comment, is_published, created_at
     FROM reviews
     ORDER BY created_at DESC, id DESC`
  );
  return rows;
}

export async function createReview({ reviewer_name, division, rating, comment, is_published = 1 }) {
  const [result] = await pool.query(
    `INSERT INTO reviews (reviewer_name, division, rating, comment, is_published)
     VALUES (?, ?, ?, ?, ?)`,
    [reviewer_name, division, rating, comment, is_published ? 1 : 0]
  );
  return result.insertId;
}

export async function updateReviewPublished(id, is_published) {
  const [result] = await pool.query(
    'UPDATE reviews SET is_published = ? WHERE id = ?',
    [is_published ? 1 : 0, id]
  );
  return result.affectedRows > 0;
}

export async function deleteReview(id) {
  const [result] = await pool.query('DELETE FROM reviews WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
