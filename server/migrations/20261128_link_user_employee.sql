-- Link Portal Users to Employees for Unified Attendance Credentials
USE med_one_lab;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS employee_id INT NULL;
