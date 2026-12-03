CREATE DATABASE IF NOT EXISTS med_one_lab CHARACTER SET utf8mb4;
USE med_one_lab;

CREATE TABLE IF NOT EXISTS test_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS tests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(200) NOT NULL,
  short_name VARCHAR(50),
  price INT NOT NULL,
  sample_type VARCHAR(80),
  turnaround VARCHAR(80),
  preparation VARCHAR(255),
  description TEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES test_categories(id),
  INDEX idx_name (name),
  INDEX idx_active_category_name (is_active, category_id, name)
);

CREATE TABLE IF NOT EXISTS branches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  city VARCHAR(80) NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  timings VARCHAR(120)
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(120),
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS site_settings (
  id TINYINT UNSIGNED PRIMARY KEY,
  lab_name VARCHAR(120) NOT NULL,
  tagline VARCHAR(200) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  whatsapp VARCHAR(20) NOT NULL,
  email VARCHAR(120) NOT NULL,
  hours VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL
);

INSERT IGNORE INTO site_settings (id, lab_name, tagline, phone, whatsapp, email, hours, address)
VALUES (1, 'MED ONE LAB DIGITAL', 'Healthcare & Digital Solutions Under One Roof',
        '0321 4790619', '923214790619', 'info@medonelab.com', 'Call for hours',
        'Med One Lab, Ali Block, near Rizwan Park, Awan Town, Lahore');

CREATE TABLE IF NOT EXISTS lab_services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_lab_service_name (name)
);

INSERT IGNORE INTO lab_services (name, description, display_order) VALUES
  ('Complete blood tests', 'Accurate, timely reports', 1),
  ('Ultrasound', 'With a specialist', 2),
  ('Operation facilities', 'Safe and well equipped', 3),
  ('Home sample collection', 'We come to you', 4),
  ('Home injection service', 'By trained staff', 5),
  ('Home delivery', 'Reports and medicines', 6);

CREATE TABLE IF NOT EXISTS employees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30),
  job_title VARCHAR(100),
  pin_hash VARCHAR(120),
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_employee_active_name (is_active, name)
);

CREATE TABLE IF NOT EXISTS employee_attendance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  attendance_date DATE NOT NULL,
  status ENUM('present', 'absent', 'leave') NOT NULL,
  notes VARCHAR(255) NOT NULL DEFAULT '',
  check_in_at DATETIME(3),
  check_out_at DATETIME(3),
  active_break_started_at DATETIME(3),
  active_break_type ENUM('lunch', 'tea', 'prayer', 'other'),
  total_break_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_employee_attendance_date (employee_id, attendance_date),
  CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id)
    REFERENCES employees(id) ON DELETE RESTRICT,
  INDEX idx_attendance_date (attendance_date)
);

CREATE TABLE IF NOT EXISTS employee_attendance_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  employee_id INT NOT NULL,
  attendance_date DATE NOT NULL,
  event_type ENUM('check_in', 'break_start', 'break_end', 'check_out') NOT NULL,
  break_type ENUM('lunch', 'tea', 'prayer', 'other'),
  source_ip VARCHAR(45),
  occurred_at DATETIME(3) NOT NULL,
  CONSTRAINT fk_attendance_event_employee FOREIGN KEY (employee_id)
    REFERENCES employees(id) ON DELETE RESTRICT,
  INDEX idx_attendance_events_day_employee (attendance_date, employee_id, id)
);

CREATE TABLE IF NOT EXISTS doctors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  name_ur VARCHAR(150) NOT NULL DEFAULT '',
  specialty VARCHAR(120) NOT NULL,
  specialty_ur VARCHAR(120) NOT NULL DEFAULT '',
  qualification VARCHAR(255) NOT NULL DEFAULT '',
  hospital_affiliation VARCHAR(255) NOT NULL DEFAULT '',
  timings VARCHAR(160) NOT NULL DEFAULT '',
  timings_ur VARCHAR(160) NOT NULL DEFAULT '',
  phone VARCHAR(30) NOT NULL DEFAULT '0321 4790619',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS service_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_type ENUM('home_sampling', 'appointment', 'digital_quote') NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(120) NOT NULL DEFAULT '',
  area VARCHAR(160) NOT NULL DEFAULT '',
  preferred_time VARCHAR(120) NOT NULL DEFAULT '',
  subject VARCHAR(200) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  status ENUM('new', 'contacted', 'done') NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_service_requests_type_status (request_type, status, created_at)
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reviewer_name VARCHAR(120) NOT NULL,
  division ENUM('lab', 'digital') NOT NULL DEFAULT 'lab',
  rating TINYINT UNSIGNED NOT NULL DEFAULT 5,
  comment TEXT NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_reviews_published (is_published, created_at)
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_name ENUM('call_click', 'whatsapp_click', 'form_submit') NOT NULL,
  page_path VARCHAR(160) NOT NULL DEFAULT '/',
  label VARCHAR(160) NOT NULL DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_analytics_event_name (event_name, created_at)
);
