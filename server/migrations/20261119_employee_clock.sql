USE med_one_lab;

ALTER TABLE employees
  ADD COLUMN pin_hash VARCHAR(120) NULL;

ALTER TABLE employee_attendance
  ADD COLUMN check_in_at DATETIME(3) NULL,
  ADD COLUMN check_out_at DATETIME(3) NULL,
  ADD COLUMN active_break_started_at DATETIME(3) NULL,
  ADD COLUMN active_break_type ENUM('lunch', 'tea', 'prayer', 'other') NULL,
  ADD COLUMN total_break_seconds INT UNSIGNED NOT NULL DEFAULT 0;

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
