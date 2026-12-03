import pool from '../config/db.js';

export async function recordAnalyticsEvent({ event_name, page_path, label }) {
  await pool.query(
    'INSERT INTO analytics_events (event_name, page_path, label) VALUES (?, ?, ?)',
    [event_name, page_path || '/', label || '']
  );
}

export async function getAnalyticsSummary() {
  const [rows] = await pool.query(
    `SELECT event_name, COUNT(*) AS total
     FROM analytics_events
     GROUP BY event_name`
  );
  const summary = { call_click: 0, whatsapp_click: 0, form_submit: 0 };
  for (const row of rows) {
    summary[row.event_name] = Number(row.total || 0);
  }
  return summary;
}

export async function getDetailedAnalytics() {
  const [
    summary,
    [requestsByDay],
    [byType],
    [topSubjects],
    [totals],
    [recentEvents],
  ] = await Promise.all([
    getAnalyticsSummary(),
    pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS count
       FROM service_requests
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
       ORDER BY day ASC`
    ),
    pool.query(
      `SELECT request_type, COUNT(*) AS count
       FROM service_requests
       GROUP BY request_type
       ORDER BY count DESC`
    ),
    pool.query(
      `SELECT subject, COUNT(*) AS count
       FROM service_requests
       WHERE subject <> ''
       GROUP BY subject
       ORDER BY count DESC
       LIMIT 8`
    ),
    pool.query(
      `SELECT COUNT(*) AS total_requests,
              SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS today_requests
       FROM service_requests`
    ),
    pool.query(
      `SELECT event_name AS event_type, page_path AS page, label, created_at
       FROM analytics_events
       ORDER BY created_at DESC, id DESC
       LIMIT 12`
    ),
  ]);

  return {
    summary,
    total_call_clicks: summary.call_click,
    total_whatsapp_clicks: summary.whatsapp_click,
    total_form_submissions: summary.form_submit,
    total_requests: Number(totals[0]?.total_requests || 0),
    today_requests: Number(totals[0]?.today_requests || 0),
    requests_by_day: requestsByDay.map((r) => ({ day: r.day, count: Number(r.count || 0) })),
    by_type: byType.map((r) => ({ request_type: r.request_type, count: Number(r.count || 0) })),
    top_subjects: topSubjects.map((r) => ({ subject: r.subject, count: Number(r.count || 0) })),
    recent_events: recentEvents,
  };
}
