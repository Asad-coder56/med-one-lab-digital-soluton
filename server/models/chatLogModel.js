import pool from '../config/db.js';

let tableReadyPromise = null;

async function ensureChatLogsTable() {
  if (!tableReadyPromise) {
    tableReadyPromise = pool.query(`
      CREATE TABLE IF NOT EXISTS chat_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        message VARCHAR(500) NOT NULL,
        lang VARCHAR(16) NOT NULL DEFAULT 'en',
        matched BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `).catch((err) => {
      tableReadyPromise = null;
      throw err;
    });
  }
  return tableReadyPromise;
}

export async function recordChatLog({ message, lang = 'en', matched = true }) {
  await ensureChatLogsTable();
  await pool.query(
    'INSERT INTO chat_logs (message, lang, matched) VALUES (?, ?, ?)',
    [String(message || '').slice(0, 500), String(lang || 'en').slice(0, 16), Boolean(matched)]
  );
}

export async function listChatLogs({ limit = 150, onlyUnmatched = false } = {}) {
  await ensureChatLogsTable();
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 300);
  const where = onlyUnmatched ? 'WHERE matched = 0' : '';
  const [rows] = await pool.query(
    `SELECT id, message, lang, matched, created_at
     FROM chat_logs
     ${where}
     ORDER BY created_at DESC, id DESC
     LIMIT ?`,
    [safeLimit]
  );
  return rows;
}
