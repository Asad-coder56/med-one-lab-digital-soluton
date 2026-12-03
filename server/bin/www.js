import app from '../app.js';
import pool from '../config/db.js';

const port = Number(process.env.PORT) || 3001;

try {
  await pool.query('SELECT 1');
  const server = app.listen(port, () => {
    console.log(`API running at http://localhost:${port}`);
  });

  server.on('error', (error) => {
    console.error('Could not start the API server:', error.message);
    process.exitCode = 1;
  });

  const shutdown = () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  console.error('Could not connect to MySQL. Check that XAMPP MySQL is running and server/.env has the correct settings.');
  console.error(error.message);
  process.exitCode = 1;
}
