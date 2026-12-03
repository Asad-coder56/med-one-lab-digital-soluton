# Med One Lab API

The API uses an Express Generator-style layout with separate routers,
controllers, MySQL models, middleware, and configuration. It exposes the JSON
API consumed by the client and stores test data in local XAMPP MySQL.

## Project structure

```text
app.js                 Express app and middleware setup
bin/www.js             Startup and database connection check
config/db.js           MySQL connection pool
routes/                API route definitions
controllers/           Request handling and validation
models/                MySQL queries
middleware/            Async, 404, and error handling
utils/                 Query parsing helpers
schema.sql              Database and table definitions
```

## Run with XAMPP

1. Open the XAMPP Control Panel and start **MySQL**. If your XAMPP MySQL uses
   port `3307` instead of `3306`, use that port in `.env`.
2. From this folder, install backend dependencies:

   ```powershell
   npm install
   ```

3. Create the database and tables by importing `schema.sql` in phpMyAdmin
   (`http://localhost/phpmyadmin`, **Import** tab), or run it from a terminal
   where the MySQL CLI is on `PATH`:

   ```powershell
   cmd /c "mysql -u root -p < schema.sql"
   ```

   Enter the MySQL password when prompted. The default XAMPP `root` account
   may have an empty password; in that case, press Enter.
4. Create your local configuration:

   ```powershell
   Copy-Item .env.example .env
   notepad .env
   ```

   Set `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` to match XAMPP.
   Configure `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET`
   for dashboard login. Use a password of at least 12 characters and a random
   session secret of at least 32 characters. Generate one with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

   The database defaults are `127.0.0.1:3306`, user `root`, empty password,
   and database `med_one_lab`. Keep `.env` private.
   Set `ATTENDANCE_ALLOWED_CIDRS` to the private IPv4 subnet used by the
   office Wi-Fi (for example, `192.168.1.0/24`; replace it with the real
   network). On Windows, use `ipconfig` to find the connected Wi-Fi adapter's
   IPv4 address and subnet mask, then use the corresponding network address
   and prefix (use a private IPv4 range with a `/16` to `/32` prefix). The
   admin Attendance page shows the address the server sees for the current
   device. Clock access fails closed until this setting is configured.
   `ATTENDANCE_TIME_ZONE` defaults to `Asia/Karachi`.
5. Start the server:

   ```powershell
   npm start
   ```

The API listens on port `3001` by default. Start the Vite client separately;
its `/api` requests are proxied to this server.

## Endpoints

- `GET /api/health` checks the database connection.
- `GET /api/categories` lists test categories.
- `GET /api/tests?search=CBC&category=1&page=1&limit=12` returns
  `{ items, total, page, pages }`. Search and category filters are optional;
  page defaults to `1`, and limit defaults to `12` (maximum `50`).
- `GET /api/tests/:id` returns one active test or a `404`.
- `GET /api/branches` lists branch records.
- `POST /api/contact` saves a validated contact message.
- `GET /api/site` returns the public lab details and visible services.
- `POST /api/admin/login` signs in using the configured admin credentials and
  sets an HTTP-only session cookie. `POST /api/admin/logout` clears it.
- Admin routes require that session cookie:
  - `GET /api/admin/session`
  - `GET, PUT /api/admin/site` to view and update public lab details
  - `POST /api/admin/site/services` and `PUT /api/admin/site/services/:id`
  - `GET /api/admin/contacts` to review recent contact submissions
  - `GET, POST /api/admin/employees`, `PUT /api/admin/employees/:id`, and
    `POST /api/admin/employees/:id/pin` to manage employees and issue PINs
  - `GET /api/admin/employees/attendance?date=YYYY-MM-DD` to review
    automatically recorded punches and event history
  - `GET /api/admin/employees/attendance/network` to show the current device's
    IP as seen by the API and whether network restrictions are configured
- `POST /api/employee/clock/status` and `POST /api/employee/clock/punch` are
  available only from `ATTENDANCE_ALLOWED_CIDRS`. Employees authenticate with
  their employee code and a unique six-digit PIN. The server records check-in,
  named break start/end (lunch, tea, prayer, other), and check-out timestamps;
  it rejects duplicate check-ins, overlapping breaks, breaks outside a shift,
  and check-out while on break. PINs are salted scrypt hashes and are returned
  only once when an employee is created or the PIN is reset.

Open `/admin` in the client to sign in. There is intentionally no public
navigation link to the admin page. Contact message phone numbers are displayed
only in the protected admin area, with call and WhatsApp actions.

The admin dashboard currently supports one account supplied through `.env`;
it does not create user accounts or store the admin password in MySQL.
Employees use `/employee/clock` on the office Wi-Fi; the admin can view their
event history and reset their PIN, but cannot manually enter or edit punches.
Inactive employees are retained so historical attendance records are not
deleted.

For an existing database, apply `migrations/20261119_employee_clock.sql` once
in phpMyAdmin or with the MySQL CLI before starting the updated API. For a new
database, the updated `schema.sql` already includes the clock tables/columns.
Keep the Vite client and API reachable only on the trusted office network;
do not expose the development server or forward its ports to the public
internet.

`schema.sql` creates the database and tables but does not insert invented test
names or prices. Add only the lab's verified categories and test catalogue to
the database before showing results to customers.

Run request-validation tests with `npm test`.
