import pool from '../config/db.js';

const serviceFields = 'id, name, description, display_order, is_active';

export async function getPublicSiteContent() {
  const [[settings]] = await pool.query(
    `SELECT lab_name AS name, tagline, phone, whatsapp, email, hours, address
     FROM site_settings WHERE id = 1`
  );
  const [services] = await pool.query(
    `SELECT ${serviceFields} FROM lab_services
     WHERE is_active = 1 ORDER BY display_order, id`
  );
  return { settings: settings || null, services };
}

export async function getAdminSiteContent() {
  const [[settings]] = await pool.query('SELECT * FROM site_settings WHERE id = 1');
  const [services] = await pool.query(
    `SELECT ${serviceFields} FROM lab_services ORDER BY display_order, id`
  );
  return { settings: settings || null, services };
}

export async function updateSiteSettings(settings) {
  await pool.query(
    `UPDATE site_settings
     SET lab_name = ?, tagline = ?, phone = ?, whatsapp = ?, email = ?, hours = ?, address = ?
     WHERE id = 1`,
    [
      settings.name, settings.tagline, settings.phone, settings.whatsapp,
      settings.email, settings.hours, settings.address,
    ]
  );
}

export async function createService({ name, description }) {
  const [result] = await pool.query(
    'INSERT INTO lab_services (name, description, display_order) SELECT ?, ?, COALESCE(MAX(display_order), 0) + 1 FROM lab_services',
    [name, description]
  );
  return result.insertId;
}

export async function updateService(id, { name, description, is_active }) {
  const [result] = await pool.query(
    'UPDATE lab_services SET name = ?, description = ?, is_active = ? WHERE id = ?',
    [name, description, is_active ? 1 : 0, id]
  );
  if (result.affectedRows > 0) return true;
  const [rows] = await pool.query('SELECT id FROM lab_services WHERE id = ?', [id]);
  return rows.length > 0;
}
