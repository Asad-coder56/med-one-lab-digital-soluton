export function getAdminCredentials() {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_SESSION_SECRET } = process.env;
  const missing = [
    !ADMIN_USERNAME && 'ADMIN_USERNAME',
    !ADMIN_PASSWORD && 'ADMIN_PASSWORD',
    !ADMIN_SESSION_SECRET && 'ADMIN_SESSION_SECRET',
  ].filter(Boolean);
  if (missing.length) {
    const error = new Error(`Admin login is not configured. Add ${missing.join(', ')} to server/.env and restart the API.`);
    error.statusCode = 503;
    throw error;
  }
  if (ADMIN_PASSWORD.length < 12 || ADMIN_SESSION_SECRET.length < 32) {
    const error = new Error('Admin credentials are not configured securely. ADMIN_PASSWORD must be at least 12 characters and ADMIN_SESSION_SECRET at least 32 characters.');
    error.statusCode = 503;
    throw error;
  }
  return {
    username: ADMIN_USERNAME,
    password: ADMIN_PASSWORD,
    sessionSecret: ADMIN_SESSION_SECRET,
  };
}
