-- Med One Expansion Migration: Doctors, Service Requests, Reviews, Analytics
USE med_one_lab;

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

INSERT INTO doctors (name, name_ur, specialty, specialty_ur, qualification, hospital_affiliation, timings, timings_ur, phone, is_featured, display_order)
SELECT 'Dr. M. Usman Sharif', 'ڈاکٹر ایم عثمان شریف', 'Child Specialist', 'ماہر امراض اطفال', 'MBBS, FCPS (Pediatric Medicine)', 'Head of Department at Mansoorah Hospital, Consultant Pediatrician at Children Hospital', '7 PM – 9 PM, Monday to Saturday', 'شام 7 سے رات 9 بجے، پیر تا ہفتہ', '0321 4790619', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM doctors WHERE name = 'Dr. M. Usman Sharif');

INSERT INTO doctors (name, name_ur, specialty, specialty_ur, qualification, hospital_affiliation, timings, timings_ur, phone, is_featured, display_order)
SELECT 'Medical Specialist', 'میڈیکل اسپیشلسٹ', 'General & Internal Medicine', 'جنرل اور اندرونی امراض', 'MBBS, FCPS (Medicine)', 'Med One Lab Consultation Clinic', 'Call for timings', 'اوقاتِ کار کے لیے کال کریں', '0321 4790619', 0, 2
WHERE NOT EXISTS (SELECT 1 FROM doctors WHERE specialty = 'General & Internal Medicine');

INSERT INTO doctors (name, name_ur, specialty, specialty_ur, qualification, hospital_affiliation, timings, timings_ur, phone, is_featured, display_order)
SELECT 'Liver & Stomach Specialist', 'ماہر امراض جگر و معدہ', 'Gastroenterology & Hepatology', 'امراضِ جگر و معدہ', 'MBBS, FCPS', 'Med One Lab Consultation Clinic', 'Call for timings', 'اوقاتِ کار کے لیے کال کریں', '0321 4790619', 0, 3
WHERE NOT EXISTS (SELECT 1 FROM doctors WHERE specialty = 'Gastroenterology & Hepatology');

INSERT INTO doctors (name, name_ur, specialty, specialty_ur, qualification, hospital_affiliation, timings, timings_ur, phone, is_featured, display_order)
SELECT 'Skin Specialist', 'ماہر امراض جلد', 'Dermatology, Hair & Allergy', 'جلد، بال اور الرجی', 'MBBS, FCPS (Dermatology)', 'Med One Lab Consultation Clinic', 'Call for timings', 'اوقاتِ کار کے لیے کال کریں', '0321 4790619', 0, 4
WHERE NOT EXISTS (SELECT 1 FROM doctors WHERE specialty = 'Dermatology, Hair & Allergy');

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
