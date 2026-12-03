-- Med One Role-Based System (RBAC) & Portals Migration
USE med_one_lab;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_code VARCHAR(40) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('admin', 'staff', 'field_staff', 'doctor', 'patient', 'digital') NOT NULL,
  phone VARCHAR(30) NOT NULL DEFAULT '',
  email VARCHAR(120) NOT NULL DEFAULT '',
  pin_hash VARCHAR(255) NOT NULL,
  doctor_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role_active (role, is_active),
  INDEX idx_users_phone (phone)
);

CREATE TABLE IF NOT EXISTS lab_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_code VARCHAR(40) NOT NULL UNIQUE,
  patient_user_id INT NULL,
  patient_name VARCHAR(120) NOT NULL,
  patient_phone VARCHAR(30) NOT NULL DEFAULT '',
  test_name VARCHAR(180) NOT NULL,
  doctor_user_id INT NULL,
  uploaded_by_user_id INT NULL,
  file_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  notes VARCHAR(500) NOT NULL DEFAULT '',
  status ENUM('pending', 'ready', 'delivered') NOT NULL DEFAULT 'ready',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_lab_reports_patient (patient_user_id, created_at),
  INDEX idx_lab_reports_doctor (doctor_user_id, created_at)
);

ALTER TABLE service_requests
  MODIFY COLUMN status ENUM('new', 'contacted', 'assigned', 'sample_collected', 'in_progress', 'review', 'done', 'cancelled') NOT NULL DEFAULT 'new';

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS assigned_to_user_id INT NULL,
  ADD COLUMN IF NOT EXISTS patient_user_id INT NULL,
  ADD COLUMN IF NOT EXISTS staff_notes VARCHAR(500) NOT NULL DEFAULT '';
